
import { DeviceSignal, Helper, EmergencyContact, UserProfile, ConferenceParticipant } from '../types';
import { supabase } from '../supabaseClient';

// UTILITY: Haversine Formula for Real-World Earth Distance (Meters)
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ1) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return Math.round(R * c); // Distance in meters
};

// HELPER: Clean phone numbers
const cleanPhoneNumber = (phone: string): string => {
  let p = phone.replace(/\D/g, '');
  p = p.replace(/^0+/, '');
  if (p.length === 10) {
      p = '91' + p;
  }
  return p;
};

// Function 1: Location logic handled by navigator in components

// Function 2: Real Speech Recognition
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
  let storedTranscript = '';

  recognition.onresult = (event: any) => {
    let interimTranscript = '';
    for (let i = event.resultIndex; i < event.results.length; ++i) {
      if (event.results[i].isFinal) {
        storedTranscript += event.results[i][0].transcript + ' ';
      } else {
        interimTranscript += event.results[i][0].transcript;
      }
    }
    onResult((storedTranscript + interimTranscript).trim());
  };

  recognition.onerror = (event: any) => {
    if (event.error !== 'no-speech' && event.error !== 'network') {
        console.warn("Speech Error:", event.error);
    }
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

// Function 2b: Audio Recording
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

// Function 3a: Force Call
export const triggerImmediateCall = (contacts: EmergencyContact[]) => {
    if (contacts.length === 0) return "112";
    const rawTarget = contacts[0].phone;
    const target = cleanPhoneNumber(rawTarget);
    console.log("FORCE CALLING:", target);
    
    // Create hidden iframe to trigger call without navigating away
    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    iframe.src = `tel:${target}`;
    document.body.appendChild(iframe);
    
    setTimeout(() => { document.body.removeChild(iframe); }, 5000);
    return target;
};

// Function 3b: Server Protocol (SMS & Call Bridge)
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
    const locationStr = isValidLoc ? `https://maps.google.com/?q=${lat},${lng}` : "GPS Location Pending...";
    
    const voiceText = currentTranscript ? ` Audio: "${currentTranscript.substring(0, 50)}..."` : "";
    const smsBody = `SOS! HELP! My Location: ${locationStr} ${voiceText}`;
    const encodedBody = encodeURIComponent(smsBody);

    const allNumbers = new Set<string>();
    contacts.forEach(c => allNumbers.add(cleanPhoneNumber(c.phone)));
    
    // We notify devices and helpers too if they have phone numbers
    helpers.forEach(h => allNumbers.add(cleanPhoneNumber(h.phone)));
    devices.forEach(d => { if (d.phone) allNumbers.add(cleanPhoneNumber(d.phone)); });

    const uniqueNumbersList = Array.from(allNumbers);
    const smsRecipients = uniqueNumbersList.join(','); 

    // TRIGGER SMS
    if (uniqueNumbersList.length > 0) {
        setTimeout(() => {
             const link = document.createElement('a');
             // iOS/Android compatible SMS separator
             const separator = navigator.userAgent.match(/iPhone|iPad|iPod/i) ? '&' : '?';
             link.href = `sms:${smsRecipients}${separator}body=${encodedBody}`;
             link.style.display = 'none';
             document.body.appendChild(link);
             link.click();
             setTimeout(() => document.body.removeChild(link), 1000);
        }, 1000);

        // TRIGGER WHATSAPP (Primary Contact)
        if (contacts.length > 0) {
            setTimeout(() => {
                const primaryPhone = cleanPhoneNumber(contacts[0].phone);
                const waLink = document.createElement('a');
                waLink.href = `whatsapp://send?phone=${primaryPhone}&text=${encodedBody}`;
                waLink.style.display = 'none';
                document.body.appendChild(waLink);
                waLink.click();
                setTimeout(() => document.body.removeChild(waLink), 1000);
            }, 2500);
        }
    }

    // SIMULATE CALL BRIDGE UI
    if (onParticipantUpdate) {
        onParticipantUpdate({ id: 'police-hq', name: 'Police Control Room', role: 'POLICE', status: 'DIALING', isMuted: false });
        setTimeout(() => onParticipantUpdate({ id: 'police-hq', name: 'Police Control Room', role: 'POLICE', status: 'CONNECTING', isMuted: false }), 2000);
        setTimeout(() => onParticipantUpdate({ id: 'police-hq', name: 'Police Control Room', role: 'POLICE', status: 'LISTENING', isMuted: false }), 4000);
    }

    contacts.forEach((c, index) => {
        const delay = (index + 1) * 800;
        if (onParticipantUpdate) {
            setTimeout(() => onParticipantUpdate({ id: c.id, name: c.name, role: 'LISTENER', status: 'DIALING', isMuted: true }), delay);
            setTimeout(() => onParticipantUpdate({ id: c.id, name: c.name, role: 'LISTENER', status: 'LISTENING', isMuted: true }), delay + 2500);
        }
    });

    helpers.forEach((h, index) => {
        const delay = (index + 1) * 600 + 3000;
        if (onParticipantUpdate) {
            setTimeout(() => onParticipantUpdate({ id: h.id, name: `${h.name} (Volunteer)`, role: 'LISTENER', status: 'CONNECTING', isMuted: true }), delay);
             setTimeout(() => onParticipantUpdate({ id: h.id, name: `${h.name} (Volunteer)`, role: 'LISTENER', status: 'LISTENING', isMuted: true }), delay + 2000);
        }
    });
};

// Function 4: Nearby Device Scanner - REAL IMPLEMENTATION
// Queries the database for active users within ~100 meters
export const scanNearbyDevices = async (lat: number, lng: number, excludePhone: string): Promise<DeviceSignal[]> => {
  try {
      if (!lat || !lng) return [];

      // Query profiles active in the last 15 minutes
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .neq('phone', excludePhone)
        .gte('last_active', new Date(Date.now() - 15 * 60000).toISOString());

      if (error || !data) return [];

      const nearbyDevices: DeviceSignal[] = data
        .map((u: any) => {
            if (!u.last_location) return null;
            const dist = calculateDistance(lat, lng, u.last_location.lat, u.last_location.lng);
            return {
                id: `dev-${u.phone}`,
                signalStrength: Math.max(0, 100 - dist), // Mock signal strength based on distance
                distance: dist,
                type: 'mobile',
                model: 'Active App User', // Privacy: Don't show exact model unless shared
                owner: u.name,
                phone: u.phone
            };
        })
        .filter((d): d is DeviceSignal => d !== null && d.distance <= 100); // Only within 100m

      return nearbyDevices;
  } catch (e) {
      console.error("Device Scan Failed:", e);
      return [];
  }
};

// Function 5: Helper Search (SUPABASE CONNECTED)
export const searchNearbyVolunteers = async (lat: number, lng: number, excludePhone: string): Promise<Helper[]> => {
  try {
      if (!lat || !lng) return [];

      // Fetch active profiles from Supabase (last 24 hours for helpers)
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .neq('phone', excludePhone)
        .gte('last_active', new Date(Date.now() - 86400000).toISOString()); 

      if (error || !data) return [];

      const validHelpers = data
        .map((u: any) => {
            if (!u.last_location) return null;
            const dist = calculateDistance(lat, lng, u.last_location.lat, u.last_location.lng);
            return {
                id: `h-${u.phone}`,
                name: u.name,
                distance: dist,
                credits: u.help_taken_count || 10, // Using help count as proxy for activity
                phone: u.phone
            };
        })
        .filter((h): h is Helper => h !== null && h.distance <= 2000); // 2km radius for helpers

      return validHelpers.sort((a,b) => a.distance - b.distance);
  } catch (e) {
      console.error("Helper Search Failed:", e);
      return [];
  }
};

// Function 6: Heartbeat (SUPABASE CONNECTED)
export const updateUserLocationInDB = async (user: UserProfile, lat: number, lng: number) => {
    // CRITICAL: Do not update if coordinates are invalid (0,0)
    if (Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001) return;

    try {
        const { error } = await supabase
            .from('profiles')
            .upsert({ 
                phone: user.phone,
                name: user.name, // Ensure name is kept updated
                last_location: { lat, lng },
                last_active: new Date().toISOString()
            }, { onConflict: 'phone' });
            
        if (error) console.error("Supabase Location Update Error", error);
    } catch (e) {
        console.error("Failed to update location heartbeat", e);
    }
};
