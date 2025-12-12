
import { analyzeAudioThreat, blobToBase64 } from './aiService';

// GUARDIAN ENGINE: The Brain behind Sentinel AI, Trust Graph & Ledger

// --- 1. FORENSIC LEDGER (Blockchain) ---
export const generateSHA256 = async (message: string): Promise<string> => {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

export const createForensicBlock = async (
  index: number, 
  data: any, 
  previousHash: string
) => {
  const timestamp = new Date().toISOString();
  const dataStr = JSON.stringify(data);
  const nonce = Math.floor(Math.random() * 1000000);
  
  const payload = `${index}${timestamp}${dataStr}${previousHash}${nonce}`;
  const hash = await generateSHA256(payload);

  return {
    index,
    timestamp,
    data: dataStr,
    previousHash,
    hash,
    nonce
  };
};

// --- 2. SENTINEL AI (Audio Threat Detection) ---
let audioContext: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let microphone: MediaStreamAudioSourceNode | null = null;
let sentinelInterval: any = null;
let mediaRecorder: MediaRecorder | null = null;
let isAnalyzing = false;

export const startSentinel = async (onUpdate: (intensity: number, threat: string) => void) => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    
    // @ts-ignore
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioContext = new AudioContextClass();
    analyser = audioContext.createAnalyser();
    microphone = audioContext.createMediaStreamSource(stream);
    
    microphone.connect(analyser);
    analyser.fftSize = 256;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    // Setup Recorder for AI Analysis Chunks
    mediaRecorder = new MediaRecorder(stream);
    let lastTriggerVolume = 0;
    
    mediaRecorder.ondataavailable = async (e) => {
        if (e.data.size > 0 && lastTriggerVolume > 75) {
            // Send to Gemini only if volume threshold met
            const b64 = await blobToBase64(e.data);
            const analysis = await analyzeAudioThreat(b64);
            if (analysis.isThreat) {
                onUpdate(100, `DANGER: ${analysis.label.toUpperCase()}`);
            } else {
                onUpdate(50, 'SAFE');
            }
        }
        isAnalyzing = false;
    };

    sentinelInterval = setInterval(() => {
        if (!analyser) return;
        analyser.getByteFrequencyData(dataArray);

        // Calculate average volume
        let sum = 0;
        for(let i = 0; i < bufferLength; i++) {
            sum += dataArray[i];
        }
        const average = sum / bufferLength;
        
        // HYBRID LOGIC:
        // 1. Fast local check (Volume)
        // 2. If Volume High -> Trigger Gemini Analysis (Slower but accurate)
        
        if (average > 80 && !isAnalyzing && mediaRecorder?.state === 'inactive') {
            isAnalyzing = true;
            lastTriggerVolume = average;
            onUpdate(average, 'ANALYZING...');
            // Record 2 seconds for Gemini
            mediaRecorder.start();
            setTimeout(() => {
                if(mediaRecorder?.state === 'recording') mediaRecorder.stop();
            }, 2000);
        } else if (!isAnalyzing) {
             let threat = 'SAFE';
             if (average > 60) threat = 'CAUTION';
             onUpdate(average, threat);
        }

    }, 200); 

    return true;
  } catch (e) {
    console.error("Sentinel Init Failed", e);
    return false;
  }
};

export const stopSentinel = () => {
    if (sentinelInterval) clearInterval(sentinelInterval);
    if (microphone) microphone.disconnect();
    if (audioContext) audioContext.close();
    if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
    
    audioContext = null;
    analyser = null;
    microphone = null;
    mediaRecorder = null;
    isAnalyzing = false;
};

// --- 3. TRUST GRAPH (PageRank inspired) ---
export const calculateTrustScore = (
    baseCredits: number, 
    successfulRescues: number, 
    distance: number
): number => {
    const creditScore = Math.min(baseCredits, 100) * 0.4;
    const experienceScore = Math.min(successfulRescues * 10, 100) * 0.4;
    const proximityScore = (1000 - Math.min(distance, 1000)) / 10 * 0.2;
    return Math.round(creditScore + experienceScore + proximityScore);
};
