
import { DeviceSignal, Helper, EmergencyContact, UserProfile, ConferenceParticipant } from '../types';
import { supabase } from '../supabaseClient';

const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371e3; 
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ1) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return Math.round(R * c); 
};

const cleanPhoneNumber = (phone: string): string => {
  let p = phone.replace(/\D/g, '');
  p = p.replace(/^0+/, '');
  if (p.length === 10) {
      p = '91' + p;
  }
  return p;
};

export const startRealSpeechRecognition = (language: string, onResult: (text: string) => void) => {
  // @ts-ignore
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  
  if (!SpeechRecognition) {
    onResult("");
    return () => {};
  }

  const recognition = new SpeechRecognition();
  recognition.continuous = false; 
  recognition.interimResults = true;
  recognition.lang = language;

  let isStopped = false;
  
  recognition.onresult = (event: any) => {
    let interimTranscript = '';
    let finalTranscript = '';
    for (let i = event.resultIndex; i < event.results.length; ++i) {
      if (event.results[i].isFinal) {
        finalTranscript += event.results[i][0].transcript + ' ';
      } else {
        interimTranscript += event.results[i][0].transcript;
      }
    }
    onResult((finalTranscript + interimTranscript).trim());
  };

  recognition.onerror = (event: any) => {
    if (event.error !== 'no-speech') console.warn("Speech Error:", event.error);
  };

  recognition.onend = () => {
    if (!isStopped) {
        setTimeout(() => {
            if (isStopped) return;
            try { recognition.start(); } catch(e) {}
        }, 300);
    }
  };

  try { recognition.start(); } catch(e) { console.error(e); }

  return () => {
    isStopped = true;
    try { recognition.stop(); } catch(e) {}
  };
};

export const startAudioRecording = async (onDataAvailable: (blob: Blob) => void) => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mediaRecorder = new MediaRecorder(stream);
    const chunks: BlobPart[] = [];

    mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'audio/webm; codecs=opus' });
      onDataAvailable(blob);
      stream.getTracks().forEach(track => track.stop());
    };

    mediaRecorder.start();
    return () => mediaRecorder.stop();
  } catch (err) {
    console.warn("Audio Recording busy:", err);
    return () => {};
  }
};

export const triggerImmediateCall = (contacts: EmergencyContact[]) => {
    if (contacts.length === 0) return "112";
    const rawTarget = contacts[0].phone;
    const target = cleanPhoneNumber(rawTarget);
    
    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    iframe.src = `tel:${target}`;
    document.body.appendChild(iframe);
    
    setTimeout(() => { document.body.removeChild(iframe); }, 5000);
    return target;
};

export const triggerEmergencyServerProtocol = async (
    userPhone: string,
    contacts: EmergencyContact[], 
    helpers: Helper[],
    devices: DeviceSignal[], 
    currentLocation?: { lat: number; lng: number },
    currentTranscript?: string,
    onParticipantUpdate?: (p: ConferenceParticipant) => void
): Promise<void> => {
    
    const isValidLoc = currentLocation && (Math.abs(currentLocation.lat) > 0.0001 || Math.abs(currentLocation.lng) > 0.0001);
    const lat = isValidLoc ? currentLocation!.lat.toFixed(6) : "0";
    const lng = isValidLoc ? currentLocation!.lng.toFixed(6) : "0";
    const locationStr = isValidLoc ? `https://maps.google.com/?q=${lat},${lng}` : "GPS Waiting";
    
    const voiceText = currentTranscript ? ` Said: "${currentTranscript.substring(0, 50)}"` : "";
    const smsBody = `SOS! I need help. Location: ${locationStr}.${voiceText}`;
    const encodedBody = encodeURIComponent(smsBody);

    const allNumbers = new Set<string>();
    contacts.forEach(c => allNumbers.add(cleanPhoneNumber(c.phone)));
    helpers.forEach(h => allNumbers.add(cleanPhoneNumber(h.phone)));
    devices.forEach(d => { if (d.phone) allNumbers.add(cleanPhoneNumber(d.phone)); });

    const smsRecipients = Array.from(allNumbers).join(','); 

    if (smsRecipients.length > 0) {
        setTimeout(() => {
             const link = document.createElement('a');
             const separator = navigator.userAgent.match(/iPhone|iPad|iPod/i) ? '&' : '?';
             link.href = `sms:${smsRecipients}${separator}body=${encodedBody}`;
             link.style.display = 'none';
             document.body.appendChild(link);
             link.click();
             setTimeout(() => document.body.removeChild(link), 1000);
        }, 1000);
    }

    if (onParticipantUpdate) {
        onParticipantUpdate({ id: 'police', name: 'Police (100)', role: 'POLICE', status: 'DIALING', isMuted: false });
        setTimeout(() => onParticipantUpdate({ id: 'police', name: 'Police (100)', role: 'POLICE', status: 'LISTENING', isMuted: false }), 4000);
    }
};

export const scanNearbyDevices = async (lat: number, lng: number, excludePhone: string): Promise<DeviceSignal[]> => {
  try {
      if (!lat || !lng) return [];

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .neq('phone', excludePhone)
        .gte('last_active', new Date(Date.now() - 15 * 60000).toISOString());

      if (error || !data) return [];

      return data
        .filter((u: any) => {
            // PRIVACY FILTER: Only show users who are in 'BEACON' mode or have tracking enabled
            const privacy = u.raw_data?.privacyMode || 'GHOST';
            return privacy === 'BEACON';
        })
        .map((u: any) => {
            if (!u.last_location) return null;
            const dist = calculateDistance(lat, lng, u.last_location.lat, u.last_location.lng);
            return {
                id: `dev-${u.phone}`,
                signalStrength: Math.max(0, 100 - dist),
                distance: dist,
                type: 'mobile',
                model: 'Public Rakshak User',
                owner: u.name,
                phone: u.phone
            };
        })
        .filter((d): d is DeviceSignal => d !== null && d.distance <= 200); 
  } catch (e) {
      return [];
  }
};

export const searchNearbyVolunteers = async (lat: number, lng: number, excludePhone: string): Promise<Helper[]> => {
  try {
      if (!lat || !lng) return [];

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .neq('phone', excludePhone)
        .gte('last_active', new Date(Date.now() - 24 * 60 * 60000).toISOString()); 

      if (error || !data) return [];

      return data
        .map((u: any) => {
            if (!u.last_location) return null;
            const dist = calculateDistance(lat, lng, u.last_location.lat, u.last_location.lng);
            return {
                id: `h-${u.phone}`,
                name: u.name,
                distance: dist,
                credits: u.help_taken_count || 10,
                phone: u.phone
            };
        })
        .filter((h): h is Helper => h !== null && h.distance <= 2000)
        .sort((a,b) => a.distance - b.distance);
  } catch (e) {
      return [];
  }
};

export const updateUserLocationInDB = async (user: UserProfile, lat: number, lng: number) => {
    if (Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001) return;

    try {
        const { error } = await supabase
            .from('profiles')
            .upsert({ 
                phone: user.phone,
                name: user.name,
                last_location: { lat, lng },
                last_active: new Date().toISOString(),
                raw_data: { 
                    ...(user as any).raw_data, // Preserve existing raw_data
                    privacyMode: user.privacyMode || 'GHOST' // Save Privacy State
                }
            }, { onConflict: 'phone' });
            
        if (error) console.error("Location Update Error", error);
    } catch (e) {
        console.error("Location heartbeat failed", e);
    }
};
