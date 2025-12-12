
import React, { useState, useEffect, useRef } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell 
} from 'recharts';
import { 
  ShieldCheck, MapPin, Phone, Mic, Users, Menu, X, 
  LogOut, FileText, ChevronRight, AlertTriangle, 
  Smartphone, User, Home, Radio, Navigation, Lock, Download, FileDown, Heart, ExternalLink,
  Camera, CheckCircle, RefreshCw, Globe, Wifi, Plus, MessageSquare, AlertCircle, Eye, Ruler, ScanFace,
  Headphones, MicOff, Signal, Activity, Settings, Edit, LogIn, Zap, HandMetal, Smartphone as PhoneIcon, Fingerprint,
  Cpu, Link as LinkIcon, Database, Shield, ArrowLeft, Trash2, Pencil, BrainCircuit, Search, Send, CloudLightning, HelpCircle, CloudOff
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import L from 'leaflet';
import { supabase } from './supabaseClient';
import { AppView, UserProfile, EmergencyLog, DeviceSignal, Helper, EmergencyContact, ConferenceParticipant, LedgerBlock } from './types';
import { Button } from './components/Button';
import { Input } from './components/Input';
import { MOCK_HELPERS, DEFAULT_COORDS } from './constants';
import { startRealSpeechRecognition, startAudioRecording, triggerEmergencyServerProtocol, triggerImmediateCall, scanNearbyDevices, searchNearbyVolunteers, updateUserLocationInDB } from './services/emergencyService';
import { startGestureListener, requestMotionPermission, GestureType } from './services/gestureService';
import { startSentinel, stopSentinel, createForensicBlock, calculateTrustScore } from './services/guardianEngine';
import { initializeAgents, updateSimulation, Agent } from './services/simulationService';
import { generateSOSSummary, rankHelpersWithGemini, generateForensicReport, analyzeImageThreat, getGuardianAdvice } from './services/aiService';

// --- Aesthetic Layout Wrapper ---
const AestheticLayout = ({ children, className = "" }: { children?: React.ReactNode; className?: string }) => (
  <div className={`min-h-screen relative overflow-hidden bg-slate-50 text-slate-900 ${className}`}>
    <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-brand-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
      <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
      <div className="absolute bottom-[-20%] left-[20%] w-96 h-96 bg-pink-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>
    </div>
    {children}
  </div>
);

// --- Components ---

const ViewIndicator = ({ view }: { view: string }) => (
  <div className="fixed bottom-4 right-4 z-[9999] pointer-events-none animate-in fade-in slide-in-from-bottom-4 duration-700">
     <div className="bg-slate-900/90 backdrop-blur-xl text-slate-200 text-[10px] font-bold px-4 py-2 rounded-full border border-white/10 shadow-2xl tracking-widest uppercase flex items-center gap-2.5">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
        </span>
        <span className="opacity-90">{view.replace(/_/g, ' ')}</span>
     </div>
  </div>
);

const AuthLayout = ({ 
  title, 
  subtitle, 
  children, 
  isLoginView = false, 
  showAdminLink = false,
  onAdminClick
}: { 
  title: string; 
  subtitle: string; 
  children?: React.ReactNode;
  isLoginView?: boolean;
  showAdminLink?: boolean;
  onAdminClick?: () => void;
}) => (
  <AestheticLayout className="flex flex-col items-center justify-center p-6">
    <div className="w-full max-w-md bg-white/80 backdrop-blur-xl rounded-[2.5rem] p-8 shadow-2xl border border-white/50 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-brand-400 to-purple-500"></div>
      <div className="mb-8 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-brand-50 rounded-2xl mb-4 text-brand-600 shadow-sm">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <h2 className="text-3xl font-extrabold text-slate-800 mb-2 tracking-tight">{title}</h2>
        <p className="text-slate-500 font-medium">{subtitle}</p>
      </div>
      {children}
      {isLoginView && showAdminLink && (
         <div className="mt-8 text-center">
            <button onClick={onAdminClick} className="text-xs font-bold text-slate-300 hover:text-slate-500 uppercase tracking-widest transition-colors flex items-center justify-center gap-2 w-full">
               <Lock className="w-3 h-3" /> Admin Access
            </button>
         </div>
      )}
    </div>
  </AestheticLayout>
);

const ProfileDrawer = ({ isOpen, onClose, user, onEdit, onLogin, onGoHome }: any) => {
    if (!isOpen) return null;
    return (
        <>
            <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40" onClick={onClose}></div>
            <div className="fixed inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl z-50 p-6 overflow-y-auto animate-in slide-in-from-right">
                <div className="flex justify-between items-center mb-8">
                    <h2 className="text-2xl font-bold text-slate-800">My Profile</h2>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full"><X className="w-6 h-6" /></button>
                </div>
                {user ? (
                    <div className="space-y-6">
                        <div className="flex flex-col items-center mb-8">
                            <div className="w-24 h-24 bg-brand-100 rounded-full flex items-center justify-center text-4xl text-brand-600 font-bold mb-4 shadow-inner">
                                {user.name.charAt(0)}
                            </div>
                            <h3 className="text-2xl font-bold text-slate-800">{user.name}</h3>
                            <p className="text-slate-500">{user.phone}</p>
                        </div>
                        
                        <div className="space-y-4">
                             <div className="p-4 bg-slate-50 rounded-2xl">
                                 <label className="text-xs font-bold text-slate-400 uppercase">Details</label>
                                 <div className="mt-2 space-y-2 text-sm text-slate-700">
                                     <p className="flex justify-between"><span>Aadhaar:</span> <span className="font-mono">{user.aadhaar || 'N/A'}</span></p>
                                     <p className="flex justify-between"><span>Address:</span> <span className="text-right max-w-[60%]">{user.address}</span></p>
                                     <p className="flex justify-between"><span>Emergency Contacts:</span> <span>{user.emergencyContacts.length}</span></p>
                                 </div>
                             </div>
                        </div>

                        <Button fullWidth variant="outline" onClick={() => { onClose(); onEdit(); }}>
                            <Edit className="w-4 h-4 mr-2" /> Edit Profile
                        </Button>
                        <button onClick={onGoHome} className="w-full py-3 mt-2 text-slate-400 font-bold hover:text-slate-600 transition-colors text-sm flex items-center justify-center gap-2">
                             Back to Main Page
                        </button>
                    </div>
                ) : (
                    <div className="text-center py-20">
                         <User className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                         <p className="text-slate-500 mb-6">Please login to view profile.</p>
                         <Button fullWidth onClick={() => { onClose(); onLogin(); }}>Login Now</Button>
                    </div>
                )}
            </div>
        </>
    );
};

const GuardianChatView = ({ onBack, userLocation }: { onBack: () => void, userLocation: { lat: number, lng: number } | undefined }) => {
    const [messages, setMessages] = useState<{role: 'user' | 'bot', text: string, sources?: any[]}[]>([
        { role: 'bot', text: 'Hello! I am your Guardian AI. I can help you find safe routes, police stations, or check local safety news. How can I help?' }
    ]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }, [messages]);

    const handleSend = async () => {
        if (!input.trim()) return;
        const query = input;
        setMessages(prev => [...prev, { role: 'user', text: query }]);
        setInput("");
        setLoading(true);

        const loc = userLocation || DEFAULT_COORDS;
        const response = await getGuardianAdvice(query, loc);
        
        setMessages(prev => [...prev, { role: 'bot', text: response.text, sources: response.sources }]);
        setLoading(false);
    };

    return (
        <AestheticLayout className="flex flex-col h-screen">
            <header className="px-6 py-4 flex items-center gap-4 bg-white/80 backdrop-blur-md border-b border-slate-200 z-10">
                <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-full"><ArrowLeft className="w-6 h-6 text-slate-600" /></button>
                <div>
                    <h1 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <Shield className="w-5 h-5 text-brand-600" /> Guardian Assistant
                    </h1>
                    <p className="text-xs text-slate-500">Powered by Gemini Grounding (Maps & Search)</p>
                </div>
            </header>

            <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
                {messages.map((m, i) => (
                    <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] rounded-2xl p-4 ${m.role === 'user' ? 'bg-brand-600 text-white rounded-br-none' : 'bg-white border border-slate-100 shadow-sm text-slate-800 rounded-bl-none'}`}>
                            <p className="whitespace-pre-wrap text-sm leading-relaxed" dangerouslySetInnerHTML={{ 
                                __html: m.text.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br/>') 
                            }}></p>
                            
                            {m.sources && m.sources.length > 0 && (
                                <div className="mt-3 pt-3 border-t border-slate-100/20">
                                    <p className="text-[10px] uppercase font-bold opacity-70 mb-1">Sources</p>
                                    <div className="flex flex-wrap gap-2">
                                        {m.sources.map((s, idx) => (
                                            <a key={idx} href={s.uri} target="_blank" rel="noreferrer" className="text-[10px] bg-black/10 hover:bg-black/20 px-2 py-1 rounded truncate max-w-[150px] flex items-center gap-1">
                                                <ExternalLink className="w-3 h-3" /> {s.title}
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
                {loading && (
                    <div className="flex justify-start">
                        <div className="bg-white border border-slate-100 p-4 rounded-2xl rounded-bl-none flex items-center gap-2">
                            <div className="w-2 h-2 bg-brand-400 rounded-full animate-bounce"></div>
                            <div className="w-2 h-2 bg-brand-400 rounded-full animate-bounce delay-75"></div>
                            <div className="w-2 h-2 bg-brand-400 rounded-full animate-bounce delay-150"></div>
                        </div>
                    </div>
                )}
            </div>

            <div className="p-4 bg-white border-t border-slate-200">
                <div className="flex gap-2">
                    <input 
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSend()}
                        placeholder="Ask about safety, places, or news..."
                        className="flex-1 bg-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-200 transition-all"
                    />
                    <button 
                        onClick={handleSend}
                        disabled={!input.trim() || loading}
                        className="bg-brand-600 text-white p-3 rounded-xl hover:bg-brand-700 disabled:opacity-50 transition-colors"
                    >
                        <Send className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </AestheticLayout>
    );
};

const GestureSettingsView = ({ config, onUpdateConfig, onBack }: any) => {
    return (
        <AestheticLayout>
            <div className="p-6 max-w-md mx-auto w-full">
                <button onClick={onBack} className="mb-6 flex items-center text-slate-500 hover:text-slate-800 font-bold">
                    <ChevronRight className="w-5 h-5 rotate-180 mr-1" /> Back
                </button>
                <h2 className="text-3xl font-extrabold text-slate-800 mb-2">Gesture Mode</h2>
                <p className="text-slate-500 mb-8">Trigger SOS without unlocking your phone.</p>

                <div className="bg-white p-6 rounded-3xl shadow-lg border border-slate-100 mb-6">
                    <div className="flex items-center justify-between mb-6">
                        <span className="font-bold text-lg text-slate-800">Enable Gestures</span>
                        <div 
                            className={`w-14 h-8 rounded-full p-1 cursor-pointer transition-colors ${config.enabled ? 'bg-brand-500' : 'bg-slate-200'}`}
                            onClick={() => {
                                if (!config.enabled) requestMotionPermission();
                                onUpdateConfig({ ...config, enabled: !config.enabled });
                            }}
                        >
                            <div className={`w-6 h-6 bg-white rounded-full shadow-md transform transition-transform ${config.enabled ? 'translate-x-6' : 'translate-x-0'}`}></div>
                        </div>
                    </div>

                    {config.enabled && (
                        <div className="space-y-4">
                            <button 
                                onClick={() => onUpdateConfig({...config, type: 'SHAKE_MEDIUM'})}
                                className={`w-full p-4 rounded-2xl border-2 flex items-center gap-4 transition-all ${config.type === 'SHAKE_MEDIUM' ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-transparent bg-slate-50 text-slate-600'}`}
                            >
                                <PhoneIcon className="w-6 h-6" />
                                <div className="text-left">
                                    <p className="font-bold">Shake (Medium)</p>
                                    <p className="text-xs opacity-70">Moderate shake to trigger</p>
                                </div>
                            </button>
                            <button 
                                onClick={() => onUpdateConfig({...config, type: 'SHAKE_HARD'})}
                                className={`w-full p-4 rounded-2xl border-2 flex items-center gap-4 transition-all ${config.type === 'SHAKE_HARD' ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-transparent bg-slate-50 text-slate-600'}`}
                            >
                                <Activity className="w-6 h-6" />
                                <div className="text-left">
                                    <p className="font-bold">Shake (Hard)</p>
                                    <p className="text-xs opacity-70">Vigorous shake required</p>
                                </div>
                            </button>
                            <button 
                                onClick={() => onUpdateConfig({...config, type: 'TRIPLE_TAP'})}
                                className={`w-full p-4 rounded-2xl border-2 flex items-center gap-4 transition-all ${config.type === 'TRIPLE_TAP' ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-transparent bg-slate-50 text-slate-600'}`}
                            >
                                <HandMetal className="w-6 h-6" />
                                <div className="text-left">
                                    <p className="font-bold">Triple Tap</p>
                                    <p className="text-xs opacity-70">Tap screen 3 times quickly</p>
                                </div>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </AestheticLayout>
    );
};

const EmergencyOverlay = ({ user, onDeactivate }: { user: UserProfile, onDeactivate: (transcript: string, blob: Blob | null, loc: string, coords: any, helpers: Helper[], devices: DeviceSignal[], aiSummary: any) => void }) => {
    const [transcript, setTranscript] = useState("");
    const [locationText, setLocationText] = useState("Triangulating GPS...");
    
    // SAFE INITIALIZATION: Use Ref for logic, State for UI
    const latestCoords = useRef<{lat: number, lng: number} | null>(user.lastKnownLocation || null);
    const [coords, setCoords] = useState(user.lastKnownLocation || DEFAULT_COORDS);

    const [helpers, setHelpers] = useState<Helper[]>([]);
    const [devices, setDevices] = useState<DeviceSignal[]>([]);
    const [participants, setParticipants] = useState<ConferenceParticipant[]>([]);
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
    const audioStopRef = useRef<() => void>(() => {});
    const speechStopRef = useRef<() => void>(() => {});
    const protocolTriggered = useRef(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [visualAnalysis, setVisualAnalysis] = useState("Analyzing scene...");
    const [isVisualThreat, setIsVisualThreat] = useState(false);
    const [seconds, setSeconds] = useState(0);

    useEffect(() => {
        // 1. WATCH POSITION (Continuous High Accuracy)
        const watchId = navigator.geolocation.watchPosition(
            (pos) => {
                const { latitude, longitude } = pos.coords;
                const newLoc = { lat: latitude, lng: longitude };
                
                // Update refs and state
                latestCoords.current = newLoc;
                setCoords(newLoc);
                setLocationText(`Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`);
                updateUserLocationInDB(user, latitude, longitude);
                
                // Refresh helpers based on new location
                // Real DB call
                searchNearbyVolunteers(latitude, longitude, user.phone).then(async (rawHelpers) => {
                     if (transcript) {
                         const ranked = await rankHelpersWithGemini(transcript, rawHelpers);
                         setHelpers(ranked);
                     } else {
                         setHelpers(rawHelpers);
                     }
                });
                
                // Refresh Devices based on location
                scanNearbyDevices(latitude, longitude, user.phone).then(setDevices);
            }, 
            (err) => console.error("Emergency GPS Error:", err),
            { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 }
        );

        startAudioRecording((blob) => setAudioBlob(blob)).then(stop => audioStopRef.current = stop);
        speechStopRef.current = startRealSpeechRecognition('en-US', (text) => setTranscript(text));

        const startCamera = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.play();
                }
            } catch (err) {
                setVisualAnalysis("Camera unavailable");
            }
        };
        startCamera();

        const visionInterval = setInterval(async () => {
            if (videoRef.current && canvasRef.current) {
                const video = videoRef.current;
                const canvas = canvasRef.current;
                if (video.readyState === video.HAVE_ENOUGH_DATA) {
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;
                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                        ctx.drawImage(video, 0, 0);
                        const base64 = canvas.toDataURL('image/jpeg').split(',')[1];
                        setVisualAnalysis("Scanning...");
                        const analysis = await analyzeImageThreat(base64);
                        setVisualAnalysis(analysis.description);
                        if (analysis.threatDetected) setIsVisualThreat(true);
                    }
                }
            }
        }, 8000); 

        // PROTOCOL TRIGGER LOGIC
        const runProtocol = () => {
            if (protocolTriggered.current) return;
            protocolTriggered.current = true;
            
            // Prioritize latest real coords, then default
            const finalCoords = latestCoords.current || DEFAULT_COORDS;
            
            triggerEmergencyServerProtocol(user.phone, user.emergencyContacts, [], [], finalCoords, "", 
                (p) => setParticipants(prev => {
                    const idx = prev.findIndex(x => x.id === p.id);
                    if (idx >= 0) { const newArr = [...prev]; newArr[idx] = p; return newArr; }
                    return [...prev, p];
                })
            );
        };

        // Try to get a high-accuracy fix immediately
        navigator.geolocation.getCurrentPosition(
            (pos) => { 
                latestCoords.current = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                runProtocol(); 
            },
            (err) => { 
                console.warn("Fast GPS Failed, waiting for Watch or Timeout");
                // Don't trigger yet, let WatchPosition try or Timeout force it
            },
            { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
        );
        
        // Safety timeout: If GPS is dead, send whatever we have after 10s
        const safetyTimer = setTimeout(() => {
             if (!protocolTriggered.current) {
                 console.warn("GPS Timeout: Sending best available location");
                 runProtocol();
             }
        }, 10000);
        
        const timer = setInterval(() => setSeconds(s => s + 1), 1000);

        return () => {
            navigator.geolocation.clearWatch(watchId);
            clearInterval(timer);
            clearInterval(visionInterval);
            clearTimeout(safetyTimer);
            audioStopRef.current();
            speechStopRef.current();
            if (videoRef.current && videoRef.current.srcObject) {
                // @ts-ignore
                const tracks = videoRef.current.srcObject.getTracks();
                tracks.forEach((t: any) => t.stop());
            }
        };
    }, [transcript]); 

    const handleEnd = async () => {
        const summary = await generateSOSSummary(transcript, locationText);
        onDeactivate(transcript, audioBlob, locationText, coords, helpers, devices, summary);
    };

    return (
        <div className="fixed inset-0 bg-slate-900 text-white z-50 flex flex-col">
            <div className="absolute inset-0 bg-red-600/20 animate-pulse pointer-events-none z-0"></div>
            <video ref={videoRef} className="hidden" muted playsInline></video>
            <canvas ref={canvasRef} className="hidden"></canvas>

            <header className="p-6 pt-12 flex justify-between items-start relative z-10">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <span className="w-3 h-3 bg-red-500 rounded-full animate-ping"></span>
                        <h1 className="text-3xl font-black tracking-tighter text-red-500">SOS ACTIVE</h1>
                    </div>
                    <p className="font-mono text-sm text-slate-400">{locationText}</p>
                </div>
                <div className="text-right">
                    <p className="text-4xl font-mono font-bold">{new Date(seconds * 1000).toISOString().substr(14, 5)}</p>
                    <p className="text-xs uppercase tracking-widest text-slate-500">Recording Evidence</p>
                </div>
            </header>

            <div className="flex-1 overflow-y-auto p-6 relative z-10">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
                     {participants.map(p => (
                         <div key={p.id} className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center text-center transition-all ${p.status === 'LISTENING' ? 'bg-green-500/20 border-green-500/50' : 'bg-slate-800 border-slate-700'}`}>
                             <div className="relative mb-2">
                                 <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${p.role === 'POLICE' ? 'bg-blue-600' : 'bg-slate-600'}`}>
                                     {p.name.charAt(0)}
                                 </div>
                                 {p.status === 'LISTENING' && <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-slate-900"></div>}
                             </div>
                             <p className="text-xs font-bold truncate w-full">{p.name}</p>
                             <p className="text-xs text-slate-400 uppercase">{p.status}</p>
                         </div>
                     ))}
                </div>

                <div className={`rounded-2xl p-6 border mb-6 transition-all duration-500 ${isVisualThreat ? 'bg-red-900/40 border-red-500/50' : 'bg-slate-800/50 border-slate-700'}`}>
                     <p className="text-xs font-bold uppercase mb-2 flex items-center gap-2">
                         <Eye className={`w-4 h-4 ${isVisualThreat ? 'text-red-400 animate-pulse' : 'text-slate-400'}`} />
                         Visual Scene Intelligence
                     </p>
                     <p className={`text-lg font-medium leading-tight ${isVisualThreat ? 'text-red-200' : 'text-slate-300'}`}>
                         "{visualAnalysis}"
                     </p>
                     <p className="text-[10px] text-slate-500 mt-2 text-right">Powered by Gemini 1.5 Flash Vision</p>
                </div>

                <div className="bg-black/40 backdrop-blur-md rounded-2xl p-6 border border-white/10 mb-6 min-h-[150px]">
                    <p className="text-xs text-slate-500 font-bold uppercase mb-4 flex items-center gap-2">
                        <Mic className="w-4 h-4 text-red-500 animate-pulse" /> Live Audio Transcript (Gemini Listening)
                    </p>
                    <p className="text-lg font-medium leading-relaxed font-serif text-slate-200">
                        {transcript || <span className="text-slate-600 italic">Listening for speech...</span>}
                    </p>
                </div>

                <div className="space-y-3">
                    <p className="text-xs text-slate-500 font-bold uppercase">Responders Nearby ({helpers.length + devices.length})</p>
                    {helpers.map((h, idx) => (
                        <div key={h.id} className={`flex items-center justify-between bg-slate-800 p-3 rounded-xl border ${idx === 0 ? 'border-brand-500/50 bg-brand-500/10' : 'border-slate-700'}`}>
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-brand-900 text-brand-400 rounded-full flex items-center justify-center font-bold text-xs">{h.name.charAt(0)}</div>
                                <div>
                                    <p className="font-bold text-sm flex items-center gap-2">
                                        {h.name}
                                        {idx === 0 && <span className="text-[10px] bg-brand-500 text-white px-1.5 rounded">BEST MATCH</span>}
                                    </p>
                                    <p className="text-xs text-brand-400">{h.distance}m away • Arriving soon</p>
                                </div>
                            </div>
                        </div>
                    ))}
                    {devices.map((d, idx) => (
                        <div key={d.id} className={`flex items-center justify-between bg-slate-800 p-3 rounded-xl border border-slate-700`}>
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-slate-700 text-slate-300 rounded-full flex items-center justify-center font-bold text-xs">
                                    <Wifi className="w-4 h-4" />
                                </div>
                                <div>
                                    <p className="font-bold text-sm flex items-center gap-2">
                                        {d.model}
                                    </p>
                                    <p className="text-xs text-slate-400">{d.distance}m away • App User Detected</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <footer className="p-6 bg-slate-900 border-t border-slate-800 relative z-20">
                <button 
                    onClick={handleEnd}
                    className="w-full py-4 bg-green-500 hover:bg-green-600 text-white font-black text-xl rounded-2xl shadow-lg shadow-green-500/30 transition-all active:scale-95 flex items-center justify-center gap-3"
                >
                    <ShieldCheck className="w-6 h-6" /> I AM SAFE NOW
                </button>
            </footer>
        </div>
    );
};

// ... [ResQSim, AdminDashboard, SentinelHUD components] ...
const ResQSim = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isEmergency, setIsEmergency] = useState(false);
    const agentsRef = useRef<Agent[]>([]);
    const reqRef = useRef<number>(0);

    useEffect(() => {
        if(!canvasRef.current) return;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if(!ctx) return;
        const width = canvas.width = canvas.offsetWidth;
        const height = canvas.height = canvas.offsetHeight;
        agentsRef.current = initializeAgents(width, height);
        const loop = () => {
            agentsRef.current = updateSimulation(agentsRef.current, width, height, isEmergency);
            ctx.clearRect(0, 0, width, height);
            ctx.strokeStyle = 'rgba(255,255,255,0.05)';
            ctx.lineWidth = 1;
            for(let i=0; i<width; i+=40) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,height); ctx.stroke(); }
            for(let i=0; i<height; i+=40) { ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(width,i); ctx.stroke(); }
            agentsRef.current.forEach(agent => {
                ctx.beginPath();
                if(agent.type === 'VICTIM') {
                    ctx.fillStyle = '#ef4444'; ctx.arc(agent.x, agent.y, 8, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(agent.x, agent.y, 15 + Math.sin(Date.now()/200)*5, 0, Math.PI * 2); ctx.stroke();
                } else if(agent.type === 'POLICE') {
                    ctx.fillStyle = '#3b82f6'; ctx.arc(agent.x, agent.y, 6, 0, Math.PI * 2); ctx.fill();
                } else {
                    ctx.fillStyle = '#22c55e'; ctx.arc(agent.x, agent.y, 4, 0, Math.PI * 2); ctx.fill();
                }
            });
            reqRef.current = requestAnimationFrame(loop);
        };
        loop();
        return () => cancelAnimationFrame(reqRef.current);
    }, [isEmergency]);

    return (
        <div className="bg-slate-900 rounded-3xl p-6 border border-slate-700 shadow-2xl relative overflow-hidden">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-white font-bold flex items-center gap-2"><Cpu className="w-5 h-5 text-purple-500" /> ResQ-Sim</h3>
                <button onClick={() => setIsEmergency(!isEmergency)} className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${isEmergency ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-700 text-slate-300'}`}>{isEmergency ? 'SIMULATING THREAT' : 'TRIGGER SIMULATION'}</button>
            </div>
            <div className="h-64 w-full bg-slate-800/50 rounded-xl relative border border-slate-700"><canvas ref={canvasRef} className="w-full h-full block" /></div>
        </div>
    );
};

const AdminDashboard = ({ onLogout }: { onLogout: () => void }) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [logs, setLogs] = useState<EmergencyLog[]>([]);
  const [generatingReportId, setGeneratingReportId] = useState<string | null>(null);

  useEffect(() => {
    // 1. SUPABASE FETCH: Get Users
    const fetchUsers = async () => {
        const { data } = await supabase.from('profiles').select('*');
        if (data) setUsers(data.map((d:any) => ({...d, helpTakenCount: d.help_taken_count})));
    };
    fetchUsers();

    // 2. FETCH & SUBSCRIBE: Real-time Logs
    const fetchLogs = async () => {
        const { data } = await supabase.from('logs').select('*').order('created_at', { ascending: false });
        if (data) {
             const uiLogs = data.map((l:any) => ({
                 id: l.id.toString(),
                 timestamp: l.timestamp,
                 location: l.location,
                 coordinates: l.coordinates,
                 audioTranscript: l.transcript,
                 helpersNotified: l.helpers_count,
                 policeNotified: true,
                 activeDevicesScanned: 0,
                 helperDetails: [], deviceDetails: [],
                 aiSummary: l.ai_summary
             }));
             setLogs(uiLogs);
        }
    };
    fetchLogs();

    // Real-time Subscription to INSERT events
    const channel = supabase.channel('realtime_incidents')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'logs' }, (payload) => {
            const l = payload.new;
            const newLog: EmergencyLog = {
                 id: l.id.toString(),
                 timestamp: l.timestamp,
                 location: l.location,
                 coordinates: l.coordinates,
                 audioTranscript: l.transcript,
                 helpersNotified: l.helpers_count,
                 policeNotified: true,
                 activeDevicesScanned: 0,
                 helperDetails: [], deviceDetails: [],
                 aiSummary: l.ai_summary
             };
            setLogs(prev => [newLog, ...prev]);
        })
        .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleGenerateReport = async (log: EmergencyLog) => {
    setGeneratingReportId(log.id);
    const report = await generateForensicReport(log);
    const doc = new jsPDF();
    doc.setFontSize(18); doc.text("OFFICIAL POLICE REPORT (AI GENERATED)", 20, 20);
    doc.setFontSize(10); const splitText = doc.splitTextToSize(report, 180); doc.text(splitText, 20, 40);
    doc.save(`rakshak_report_${log.id}.pdf`);
    setGeneratingReportId(null);
  };

  return (
    <AestheticLayout className="p-4 md:p-6 bg-slate-900 text-slate-200">
      <div className="max-w-6xl mx-auto">
        <header className="flex justify-between items-center mb-6 md:mb-10 bg-slate-800 p-4 md:p-6 rounded-3xl shadow-lg border border-slate-700">
           <div><h1 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2"><ShieldCheck className="w-6 h-6 md:w-8 md:h-8 text-red-500" /> Admin Command</h1><p className="text-xs md:text-sm text-slate-400">Live Incident Monitoring System</p></div>
           <Button onClick={onLogout} variant="ghost" size="sm" className="text-slate-300 hover:text-white hover:bg-slate-700">Log Out</Button>
        </header>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
           <div className="bg-slate-800 p-6 rounded-3xl shadow-sm border border-slate-700"><h3 className="text-slate-400 font-bold uppercase text-xs">Total Incidents</h3><p className="text-4xl font-extrabold text-white mt-2">{logs.length}</p></div>
           <div className="bg-slate-800 p-6 rounded-3xl shadow-sm border border-slate-700"><h3 className="text-slate-400 font-bold uppercase text-xs">Verified Citizens</h3><p className="text-4xl font-extrabold text-brand-500 mt-2">{users.length}</p></div>
           <div className="md:col-span-1 md:row-span-2"><ResQSim /></div>
        </div>
        <div className="bg-slate-800 rounded-[2rem] shadow-xl overflow-hidden border border-slate-700 mb-8">
           <div className="p-6 border-b border-slate-700"><h3 className="font-bold text-lg text-white flex items-center gap-2"><BrainCircuit className="w-5 h-5 text-purple-400" /> AI Forensic Logs</h3></div>
           <div className="overflow-x-auto"><table className="w-full text-left min-w-[600px] text-sm"><thead className="bg-slate-900/50 text-slate-400 text-xs uppercase"><tr><th className="p-4">Time</th><th className="p-4">Location</th><th className="p-4">AI Summary</th><th className="p-4">Action</th></tr></thead><tbody className="divide-y divide-slate-700">{logs.map(log => (<tr key={log.id} className="hover:bg-slate-700/50"><td className="p-4 font-mono text-slate-300">{log.timestamp.split(',')[1]}</td><td className="p-4 text-white">{log.location}</td><td className="p-4 max-w-xs truncate text-slate-400">{log.aiSummary?.summary || log.audioTranscript.substring(0,30) + "..."}</td><td className="p-4"><button onClick={() => handleGenerateReport(log)} disabled={generatingReportId === log.id} className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold flex items-center gap-2 disabled:opacity-50">{generatingReportId === log.id ? <RefreshCw className="w-3 h-3 animate-spin"/> : <FileText className="w-3 h-3"/>}{generatingReportId === log.id ? 'Generating...' : 'AI Report'}</button></td></tr>))}</tbody></table></div>
        </div>
      </div>
    </AestheticLayout>
  );
};

const SentinelHUD = ({ active }: { active: boolean }) => {
    const [intensity, setIntensity] = useState(0);
    const [threat, setThreat] = useState('SAFE');
    useEffect(() => {
        if (active) { startSentinel((val, status) => { setIntensity(val); setThreat(status); }); } else { stopSentinel(); setIntensity(0); setThreat('OFFLINE'); }
        return () => stopSentinel();
    }, [active]);
    if (!active) return null;
    return (
        <div className="absolute top-24 right-6 w-32 bg-black/80 backdrop-blur-md rounded-2xl p-4 border border-white/10 shadow-2xl z-30 flex flex-col items-center animate-in slide-in-from-right">
            <div className="text-[10px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1"><Shield className="w-3 h-3" /> Sentinel AI</div>
            <div className="flex items-end gap-1 h-12 w-full justify-center mb-2">{[1,2,3,4,5].map(i => (<div key={i} className={`w-1.5 rounded-full transition-all duration-100 ${threat.includes('DANGER') ? 'bg-red-500' : threat === 'CAUTION' ? 'bg-amber-500' : 'bg-blue-500'}`} style={{ height: `${Math.max(10, Math.random() * intensity)}%` }}></div>))}</div>
            <div className={`text-xs font-bold px-2 py-1 rounded-full w-full text-center ${threat.includes('DANGER') ? 'bg-red-500/20 text-red-400 border border-red-500/50 animate-pulse' : threat === 'CAUTION' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/50' : 'bg-blue-500/20 text-blue-400 border border-blue-500/50'}`}>{threat}</div>
        </div>
    );
};

const Sidebar = ({ isOpen, onClose, user, onChangeView, onLogout }: any) => {
  return (
    <>
      <div className={`fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={onClose}/>
      <div className={`fixed inset-y-0 left-0 z-50 w-80 max-w-[85vw] glass-panel shadow-2xl transform transition-transform duration-300 cubic-bezier(0.2, 0, 0, 1) ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 md:p-8 flex flex-col h-full">
          <div className="flex justify-between items-center mb-8"><h2 className="text-2xl md:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-purple-600 flex items-center gap-3"><ShieldCheck className="w-8 h-8 text-brand-600" /> Rakshak</h2><button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><X className="w-6 h-6 text-slate-500" /></button></div>
          {user ? (<div className="mb-6 p-4 md:p-6 bg-gradient-to-br from-white to-slate-50 rounded-3xl shadow-sm border border-slate-100"><div className="flex items-center gap-4"><div className="w-12 h-12 md:w-16 md:h-16 bg-gradient-to-tr from-brand-400 to-purple-500 rounded-2xl flex items-center justify-center text-xl md:text-2xl font-bold text-white shadow-lg shadow-brand-200">{user.name.charAt(0)}</div><div className="overflow-hidden"><h3 className="font-bold text-slate-800 text-base md:text-lg leading-tight truncate">{user.name}</h3><p className="text-sm text-slate-500 truncate">{user.phone}</p></div></div></div>) : (<div className="mb-6 p-6 bg-slate-50 rounded-3xl border border-slate-100 text-center"><p className="text-slate-500 text-sm mb-4">You are currently a guest.</p><Button size="sm" fullWidth onClick={() => { onChangeView(AppView.LOGIN_LANDING); onClose(); }}>Login / Sign Up</Button></div>)}
          <nav className="flex-1 space-y-2 md:space-y-3">
            <button onClick={() => { onChangeView(AppView.DASHBOARD); onClose(); }} className="w-full flex items-center gap-4 px-6 py-4 text-slate-600 font-medium hover:bg-white hover:shadow-md hover:text-brand-600 rounded-2xl transition-all duration-200 group"><div className="p-2 bg-slate-100 rounded-xl group-hover:bg-brand-50 transition-colors"><Home className="w-5 h-5" /></div>Home</button>
            <button onClick={() => { onChangeView(AppView.GESTURE_SETTINGS); onClose(); }} className="w-full flex items-center gap-4 px-6 py-4 text-slate-600 font-medium hover:bg-white hover:shadow-md hover:text-brand-600 rounded-2xl transition-all duration-200 group"><div className="p-2 bg-slate-100 rounded-xl group-hover:bg-brand-50 transition-colors"><Zap className="w-5 h-5 text-amber-500" /></div>Gesture Mode</button>
            {user ? (<><button onClick={() => { onChangeView(AppView.MY_FILES); onClose(); }} className="w-full flex items-center gap-4 px-6 py-4 text-slate-600 font-medium hover:bg-white hover:shadow-md hover:text-brand-600 rounded-2xl transition-all duration-200 group"><div className="p-2 bg-slate-100 rounded-xl group-hover:bg-brand-50 transition-colors"><FileText className="w-5 h-5" /></div>My Files</button><button onClick={() => { onChangeView(AppView.CONTACTS); onClose(); }} className="w-full flex items-center gap-4 px-6 py-4 text-slate-600 font-medium hover:bg-white hover:shadow-md hover:text-brand-600 rounded-2xl transition-all duration-200 group"><div className="p-2 bg-slate-100 rounded-xl group-hover:bg-brand-50 transition-colors"><Users className="w-5 h-5" /></div>Emergency Contacts</button></>) : (<button onClick={() => { onChangeView(AppView.LOGIN_LANDING); onClose(); }} className="w-full flex items-center gap-4 px-6 py-4 text-slate-600 font-medium hover:bg-white hover:shadow-md hover:text-brand-600 rounded-2xl transition-all duration-200 group"><div className="p-2 bg-slate-100 rounded-xl group-hover:bg-brand-50 transition-colors"><LogIn className="w-5 h-5" /></div>Login</button>)}
          </nav>
          <div className="mt-auto pt-6 border-t border-slate-200"><div className="flex items-center justify-between mb-6 px-2"><span className="text-sm font-medium text-slate-500">Sentinel AI</span><span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded-full">Standby</span></div>{user && (<button onClick={onLogout} className="w-full flex items-center gap-3 px-6 py-4 text-red-600 hover:bg-red-50 rounded-2xl font-bold transition-colors"><LogOut className="w-5 h-5" /> Logout</button>)}</div>
        </div>
      </div>
    </>
  );
};

const App = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [sentinelActive, setSentinelActive] = useState(false);
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{title: string, message: string} | null>(null);
  const [adminAuth, setAdminAuth] = useState({ id: '', key: '' });
  const [gestureConfig, setGestureConfig] = useState<{ enabled: boolean; type: GestureType }>({ enabled: false, type: 'SHAKE_MEDIUM' });
  const [history, setHistory] = useState<EmergencyLog[]>([]);
  const [regData, setRegData] = useState({ phone: '', aadhaar: '', name: '', fatherName: '', motherName: '', gender: 'Male', height: '', address: '', school: '', email: '' }); // ADDED: email to regData
  const nameRef = useRef<HTMLInputElement>(null);
  const fatherRef = useRef<HTMLInputElement>(null);
  const motherRef = useRef<HTMLInputElement>(null);
  const heightRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  const schoolRef = useRef<HTMLInputElement>(null);
  const contactNameRef = useRef<HTMLInputElement>(null);
  const contactRelationRef = useRef<HTMLInputElement>(null);
  const contactMobileRef = useRef<HTMLInputElement>(null);
  const [showAdminLink, setShowAdminLink] = useState(true);
  const [isCloudConnected, setIsCloudConnected] = useState(false); // ADDED: Status State

  // NEW: HANDLE AUTH USER (from OAuth or Session)
  const handleAuthUser = async (authUser: any) => {
    if (!authUser.email) return;

    // 1. Check if user already exists in our 'profiles' table
    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', authUser.email)
        .single();

    if (profile) {
        // User exists -> Log them in
        const user: UserProfile = {
             name: profile.name,
             phone: profile.phone,
             email: profile.email,
             aadhaar: profile.aadhaar,
             fatherName: profile.raw_data?.fatherName || '',
             motherName: profile.raw_data?.motherName || '',
             gender: profile.raw_data?.gender || '',
             height: profile.raw_data?.height || '',
             address: profile.address,
             schoolCollege: profile.raw_data?.school || '',
             emergencyContacts: profile.emergency_contacts || [],
             helpTakenCount: profile.help_taken_count || 0
        };
        setCurrentUser(user);
        localStorage.setItem('RAKSHAK_USER', JSON.stringify(user));
        setCurrentView(AppView.DASHBOARD);
        showNotification("Verified", "Successfully logged in via Google.");
    } else {
        // New Google User -> Redirect to Registration to get Phone (REQUIRED)
        setRegData(prev => ({
            ...prev,
            name: authUser.user_metadata.full_name || '',
            email: authUser.email || '' 
        }));
        showNotification("Google Verified", "Please add mobile number to finish.");
        setCurrentView(AppView.REGISTRATION);
    }
  };

  useEffect(() => {
      // 1. CHECK CLOUD STATUS
      supabase.from('profiles').select('count', { count: 'exact', head: true }).then(({ error }) => {
          if (!error) setIsCloudConnected(true);
      });

      // 2. Load Local User Cache
      const storedUser = localStorage.getItem('RAKSHAK_USER');
      if (storedUser) { try { setCurrentUser(JSON.parse(storedUser)); } catch(e) {} }
      const storedGesture = localStorage.getItem('RAKSHAK_GESTURE');
      if (storedGesture) { try { setGestureConfig(JSON.parse(storedGesture)); } catch(e) {} }

      // 3. AUTH STATE LISTENER (Handle Google Redirects)
      supabase.auth.getSession().then(({ data: { session } }) => {
          if (session?.user && !currentUser) handleAuthUser(session.user);
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
          if (session?.user && !currentUser) handleAuthUser(session.user);
      });

      return () => subscription.unsubscribe();
  }, []);

  // Sync gesture config to local
  useEffect(() => { localStorage.setItem('RAKSHAK_GESTURE', JSON.stringify(gestureConfig)); }, [gestureConfig]);

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('admin') === 'true') { setShowAdminLink(true); }
  }, []);

  // FETCH LOGS FOR USER
  useEffect(() => {
      if (currentView === AppView.MY_FILES && currentUser) {
          supabase.from('logs').select('*').eq('user_phone', currentUser.phone).order('created_at', { ascending: false }).then(({data}) => {
              if (data) {
                  // Map DB logs to UI logs
                  const uiLogs: EmergencyLog[] = data.map((l:any) => ({
                      id: l.id.toString(),
                      timestamp: l.timestamp,
                      location: l.location,
                      coordinates: l.coordinates,
                      audioTranscript: l.transcript,
                      helpersNotified: l.helpers_count,
                      policeNotified: true,
                      activeDevicesScanned: 0,
                      helperDetails: [], deviceDetails: [],
                      aiSummary: l.ai_summary
                  }));
                  setHistory(uiLogs);
              }
          });
      }
  }, [currentView, currentUser]);

  const showNotification = (title: string, message: string) => { setNotification({ title, message }); setTimeout(() => setNotification(null), 8000); };
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => { setRegData(prev => ({...prev, phone: e.target.value.replace(/\D/g, '').slice(0, 10)})); };

  // --- SUPABASE AUTH / LOGIN ---
  const handlePhoneLogin = async () => {
     const { data } = await supabase.from('profiles').select('*').eq('phone', regData.phone).single();
     if (data) {
         const user: UserProfile = {
             name: data.name,
             phone: data.phone,
             email: data.email || '',
             aadhaar: data.aadhaar,
             fatherName: data.raw_data?.fatherName || '',
             motherName: data.raw_data?.motherName || '',
             gender: data.raw_data?.gender || '',
             height: data.raw_data?.height || '',
             address: data.address,
             schoolCollege: data.raw_data?.school || '',
             emergencyContacts: data.emergency_contacts || [],
             helpTakenCount: data.help_taken_count || 0
         };
         setCurrentUser(user);
         localStorage.setItem('RAKSHAK_USER', JSON.stringify(user));
         setCurrentView(AppView.DASHBOARD);
         showNotification("Success", "Welcome back!");
     } else {
         setCurrentView(AppView.REGISTRATION);
         showNotification("New Account", "Please complete your profile setup.");
     }
  };

  // REPLACED MOCK WITH REAL OAUTH
  const handleGoogleLogin = async () => {
      const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: window.location.origin }
      });
      if (error) showNotification("Login Failed", error.message);
  };

  const handleUpdateProfile = async () => {
      const baseUser: UserProfile = {
          name: regData.name || "Unknown User",
          phone: regData.phone,
          email: regData.email || currentUser?.email || "", // Use email from regData (Google) if available
          aadhaar: regData.aadhaar,
          fatherName: regData.fatherName,
          motherName: regData.motherName,
          gender: regData.gender,
          height: regData.height,
          address: regData.address,
          schoolCollege: regData.school,
          emergencyContacts: currentUser?.emergencyContacts || [],
          helpTakenCount: currentUser?.helpTakenCount || 0
      };

      // SAVE TO SUPABASE
      const { error } = await supabase.from('profiles').upsert({
          phone: baseUser.phone,
          name: baseUser.name,
          email: baseUser.email, // Save email
          aadhaar: baseUser.aadhaar,
          address: baseUser.address,
          emergency_contacts: baseUser.emergencyContacts,
          raw_data: { 
              fatherName: baseUser.fatherName, 
              motherName: baseUser.motherName, 
              gender: baseUser.gender,
              height: baseUser.height,
              school: baseUser.schoolCollege
          }
      }, { onConflict: 'phone' });

      if (!error) {
          setCurrentUser(baseUser);
          localStorage.setItem('RAKSHAK_USER', JSON.stringify(baseUser));
          setCurrentView(AppView.DASHBOARD);
          showNotification("Success", "Profile saved to cloud.");
      } else {
          showNotification("Error", "Could not save profile.");
          console.error(error);
      }
  };

  // --- CONTACTS ---
  const handleSaveContact = async () => {
    if (!contactNameRef.current?.value || !contactMobileRef.current?.value) return;
    if (currentUser) {
        let updatedContacts = [...currentUser.emergencyContacts];
        if (editingContactId) {
             updatedContacts = updatedContacts.map(c => c.id === editingContactId ? { ...c, name: contactNameRef.current!.value, relation: contactRelationRef.current?.value || 'Other', phone: contactMobileRef.current!.value } : c);
        } else {
             updatedContacts.push({ id: Date.now().toString(), name: contactNameRef.current!.value, relation: contactRelationRef.current?.value || 'Other', phone: contactMobileRef.current!.value });
        }
        
        const updatedUser = { ...currentUser, emergencyContacts: updatedContacts };
        setCurrentUser(updatedUser);
        localStorage.setItem('RAKSHAK_USER', JSON.stringify(updatedUser));
        await supabase.from('profiles').update({ emergency_contacts: updatedContacts }).eq('phone', currentUser.phone);
        handleCancelEdit();
        showNotification("Updated", "Contact saved.");
    }
  };

  const handleDeleteContact = async (id: string) => {
    if (!currentUser) return;
    if (window.confirm("Remove contact?")) {
        const updatedContacts = currentUser.emergencyContacts.filter(c => c.id !== id);
        const updatedUser = { ...currentUser, emergencyContacts: updatedContacts };
        setCurrentUser(updatedUser);
        localStorage.setItem('RAKSHAK_USER', JSON.stringify(updatedUser));
        await supabase.from('profiles').update({ emergency_contacts: updatedContacts }).eq('phone', currentUser.phone);
        if (editingContactId === id) handleCancelEdit();
        showNotification("Removed", "Contact removed.");
    }
  };

  // --- EMERGENCY FINISH ---
  const endEmergency = async (transcript: string, audioBlob: Blob | null, loc: string, coords: any, helpers: Helper[], devices: DeviceSignal[], aiSummary: any) => {
    const scoredHelpers = helpers.map(h => ({ ...h, trustScore: calculateTrustScore(h.credits, 5, h.distance) }));
    const rawLog = {
      id: Date.now().toString(),
      timestamp: new Date().toLocaleString(),
      location: loc,
      coordinates: coords || DEFAULT_COORDS,
      audioTranscript: transcript || "[No Speech]",
      helpersNotified: scoredHelpers.length,
      policeNotified: true,
      activeDevicesScanned: devices.length,
      audioBlobUrl: audioBlob ? URL.createObjectURL(audioBlob) : undefined,
      helperDetails: scoredHelpers,
      deviceDetails: devices,
      aiSummary
    };

    const prevBlock = history.length > 0 ? history[0].ledgerBlock?.hash : "0000000000";
    const ledgerBlock = await createForensicBlock(history.length + 1, rawLog, prevBlock || "0");
    const finalLog: EmergencyLog = { ...rawLog, ledgerBlock };

    if (currentUser) {
        await supabase.from('logs').insert({
            user_phone: currentUser.phone,
            location: loc,
            coordinates: coords,
            transcript: transcript,
            timestamp: rawLog.timestamp,
            helpers_count: scoredHelpers.length,
            ai_summary: aiSummary
        });
    }

    setHistory([finalLog, ...history]);
    setCurrentView(AppView.DASHBOARD);
  };

  // ... [Other Handlers like adminLogin, handleCancelEdit remain same] ...
  const handleEditContact = (contact: EmergencyContact) => { setEditingContactId(contact.id); if(contactNameRef.current) contactNameRef.current.value = contact.name; if(contactRelationRef.current) contactRelationRef.current.value = contact.relation; if(contactMobileRef.current) contactMobileRef.current.value = contact.phone; contactNameRef.current?.focus(); contactNameRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  const handleCancelEdit = () => { setEditingContactId(null); if(contactNameRef.current) contactNameRef.current.value = ''; if(contactRelationRef.current) contactRelationRef.current.value = ''; if(contactMobileRef.current) contactMobileRef.current.value = ''; };
  const handleGuestLogin = () => { setCurrentUser(null); localStorage.removeItem('RAKSHAK_USER'); setCurrentView(AppView.DASHBOARD); showNotification("Guest Mode", "Limited features."); };
  const handleAdminLogin = () => { if (adminAuth.id === "Paisa" && adminAuth.key === "paisa@#love123") { showNotification("ACCESS GRANTED", "Welcome."); setCurrentView(AppView.ADMIN_DASHBOARD); } else { showNotification("ALERT", "Invalid Credentials."); setAdminAuth({ id: '', key: '' }); } };
  const startEmergency = () => { if (!currentUser) { alert("Please Login to use SOS."); setCurrentView(AppView.LOGIN_LANDING); return; } if (currentUser.emergencyContacts.length === 0) { alert("Add Emergency Contact first."); setCurrentView(AppView.CONTACTS); return; } triggerImmediateCall(currentUser.emergencyContacts); setCurrentView(AppView.EMERGENCY_ACTIVE); };
  
  useEffect(() => { if (gestureConfig.enabled && currentUser) { const cleanup = startGestureListener(gestureConfig, () => { console.log("GESTURE SOS"); startEmergency(); }); return cleanup; } }, [gestureConfig, currentUser]);

  // RENDERERS
  const renderDashboard = () => (
    <AestheticLayout>
      <SentinelHUD active={sentinelActive} />
      <header className="px-6 py-6 flex justify-between items-center relative z-20">
        <button onClick={() => setSidebarOpen(true)} className="p-3 bg-white shadow-lg shadow-slate-200 rounded-2xl hover:scale-105 transition-transform text-slate-600"><Menu className="w-6 h-6" /></button>
        <div className="flex items-center gap-4 cursor-pointer" onClick={() => setProfileOpen(true)}>
             <div className="text-right hidden sm:block">
                 <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{currentUser ? "Protected" : "Guest"}</p>
                 <p className="text-sm font-bold text-slate-700">{currentUser?.name || "Login Required"}</p>
                 {/* VISUAL INDICATOR FOR SUPABASE */}
                 <div className={`flex items-center justify-end gap-1 mt-0.5 text-[10px] font-bold ${isCloudConnected ? 'text-green-500' : 'text-slate-300'}`}>
                     <CloudLightning className="w-3 h-3" /> {isCloudConnected ? 'System Online' : 'Connecting...'}
                 </div>
             </div>
             <div className="w-12 h-12 bg-white rounded-2xl shadow-lg shadow-brand-100 border-2 border-white flex items-center justify-center text-brand-600 font-bold text-xl hover:shadow-brand-200 transition-shadow">{currentUser ? currentUser.name.charAt(0) : <User className="w-6 h-6 text-slate-400" />}</div>
        </div>
      </header>
      <main className="flex-1 flex flex-col items-center justify-center p-6 min-h-[80vh]">
        <div className="text-center mb-8 md:mb-12 relative z-10"><h2 className="text-2xl md:text-4xl font-extrabold text-slate-800 mb-2">Are you in trouble?</h2><p className="text-slate-500 text-sm md:text-lg">Press the button below to activate <span className="text-brand-600 font-bold">Rakshak Protocol</span>.</p></div>
        <div className="relative mb-12 md:mb-16"><div className="absolute inset-0 bg-brand-500 rounded-full blur-[60px] opacity-20 animate-pulse-slow"></div><button onClick={startEmergency} className="w-56 h-56 md:w-72 md:h-72 rounded-full bg-gradient-to-br from-brand-500 to-rose-600 text-white flex flex-col items-center justify-center relative save-me-shadow active:scale-95 transition-all duration-300 border-8 border-white/10 backdrop-blur-sm z-20 group"><div className="absolute inset-2 rounded-full border border-white/20"></div><ShieldCheck className="w-20 h-20 md:w-24 md:h-24 mb-3 md:mb-4 drop-shadow-lg group-hover:scale-110 transition-transform duration-300" /><span className="text-2xl md:text-3xl font-extrabold tracking-widest drop-shadow-md">SAVE ME</span><span className="text-[10px] md:text-xs text-white/70 mt-2 font-medium tracking-wide">TAP FOR HELP</span></button></div>
        <div className="flex gap-4 w-full max-w-md"><div onClick={() => setSentinelActive(!sentinelActive)} className={`flex-1 cursor-pointer px-4 py-3 rounded-2xl flex items-center justify-center gap-2 transition-all border ${sentinelActive ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-500 border-slate-200 shadow-sm'}`}><Shield className={`w-5 h-5 ${sentinelActive ? 'text-blue-400' : 'text-slate-300'}`} /><div className="text-left"><p className="text-[10px] font-bold uppercase tracking-widest">Sentinel</p><p className="text-[9px] opacity-70 leading-none">{sentinelActive ? 'ON' : 'OFF'}</p></div></div><div onClick={() => setCurrentView(AppView.GUARDIAN_CHAT)} className="flex-1 cursor-pointer px-4 py-3 rounded-2xl flex items-center justify-center gap-2 transition-all border bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-500/30 border-transparent hover:scale-[1.02]"><BrainCircuit className="w-5 h-5 text-purple-200" /><div className="text-left"><p className="text-[10px] font-bold uppercase tracking-widest">Guardian AI</p><p className="text-[9px] opacity-90 leading-none">Chat & Maps</p></div></div></div>
      </main>
    </AestheticLayout>
  );

  const renderMyFiles = () => (
    <AestheticLayout>
       <header className="px-6 py-6 flex items-center gap-4 sticky top-0 z-20 glass-panel border-b border-white/20"><button onClick={() => setCurrentView(AppView.DASHBOARD)} className="p-3 bg-white shadow-sm rounded-2xl hover:bg-slate-50 text-slate-600"><ArrowLeft className="w-6 h-6" /></button><h1 className="text-xl md:text-2xl font-bold text-slate-800">My Files</h1></header>
      <div className="p-4 md:p-6 max-w-3xl mx-auto w-full pb-20">
        {history.length === 0 ? (<div className="flex flex-col items-center justify-center h-[60vh] text-center"><div className="w-32 h-32 bg-slate-100 rounded-full flex items-center justify-center mb-6"><FileText className="w-12 h-12 text-slate-300" /></div><h3 className="text-xl font-bold text-slate-700 mb-2">No Incidents Recorded</h3><p className="text-slate-400 max-w-xs mx-auto">Logs synced with cloud.</p></div>) : (history.map(log => (<div key={log.id} className="bg-white p-4 md:p-6 rounded-3xl shadow-lg shadow-slate-200/50 mb-6 border border-slate-50 hover:border-brand-100 transition-colors group"><div className="flex justify-between items-start mb-4"><div><span className="bg-red-50 text-red-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide mb-2 inline-block">Emergency Alert</span><h3 className="font-bold text-slate-800 text-lg">{log.timestamp}</h3></div><div className="flex flex-col items-end">{log.ledgerBlock && (<div className="flex items-center gap-1 text-xs text-green-600 font-bold bg-green-50 px-2 py-1 rounded-lg border border-green-100 mb-1"><LinkIcon className="w-3 h-3" /> Blockchain Verified</div>)}</div></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4"><div className="bg-slate-50 p-4 rounded-2xl"><p className="text-xs text-slate-400 font-bold uppercase mb-1">Location</p><p className="text-sm font-medium text-slate-700 flex items-center gap-2"><MapPin className="w-4 h-4 text-brand-500" /> {log.location}</p></div><div className="bg-slate-50 p-4 rounded-2xl"><p className="text-xs text-slate-400 font-bold uppercase mb-1">Stats</p><p className="text-sm font-medium text-slate-700 flex items-center gap-3"><span className="flex items-center gap-1"><Users className="w-3 h-3"/> {log.helpersNotified} Helpers</span><span className="flex items-center gap-1"><Smartphone className="w-3 h-3"/> {log.activeDevicesScanned} Devices</span></p></div></div>{log.ledgerBlock && (<div className="mb-4 bg-slate-900 rounded-xl p-4 text-xs font-mono overflow-hidden"><div className="flex items-center justify-between text-slate-500 mb-2 border-b border-slate-700 pb-2"><span><Database className="w-3 h-3 inline mr-1"/> Forensic Ledger Block #{log.ledgerBlock.index}</span><span>{new Date(log.ledgerBlock.timestamp).toLocaleTimeString()}</span></div><p className="text-slate-400 truncate"><span className="text-purple-400">Prev:</span> {log.ledgerBlock.previousHash}</p><p className="text-green-400 truncate"><span className="text-slate-400">Hash:</span> {log.ledgerBlock.hash}</p><p className="text-slate-500 mt-2">Integrity validated via SHA-256</p></div>)}<div className="bg-slate-100 text-slate-500 p-4 rounded-2xl text-sm italic relative overflow-hidden"><div className="absolute top-0 left-0 w-1 h-full bg-slate-300"></div>"{log.audioTranscript.substring(0, 150)}..."</div></div>)))}
      </div>
    </AestheticLayout>
  );

  const renderContacts = () => (
     <AestheticLayout>
       <header className="px-6 py-6 flex items-center gap-4 sticky top-0 z-20 glass-panel border-b border-white/20"><button onClick={() => setCurrentView(AppView.DASHBOARD)} className="p-3 bg-white shadow-sm rounded-2xl hover:bg-slate-50 text-slate-600"><ArrowLeft className="w-6 h-6" /></button><h1 className="text-xl md:text-2xl font-bold text-slate-800">Trusted Contacts</h1></header>
      <div className="p-4 md:p-6 max-w-2xl mx-auto w-full pb-20">
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-100 p-6 rounded-3xl mb-8 flex items-start gap-4"><div className="p-2 bg-amber-100 rounded-full text-amber-600 mt-1"><Heart className="w-5 h-5 fill-current" /></div><div><h3 className="font-bold text-amber-800 mb-1">Circle of Trust</h3><p className="text-sm text-amber-700/80 leading-relaxed">People listed here will receive your live location, audio feed, and emergency call instantly when you activate SOS.</p></div></div>
        {currentUser?.emergencyContacts.length === 0 && (<div className="bg-red-50 border-2 border-red-200 p-4 rounded-2xl mb-8 flex items-center gap-3 animate-pulse"><AlertTriangle className="w-6 h-6 text-red-600" /><span className="text-red-800 font-bold text-sm">You must add at least one contact to use the app.</span></div>)}
        <div className="space-y-4">{currentUser?.emergencyContacts.map(c => (<div key={c.id} className={`bg-white p-5 rounded-3xl shadow-sm border flex justify-between items-center group transition-all ${editingContactId === c.id ? 'border-brand-500 ring-2 ring-brand-100' : 'border-slate-100'}`}><div className="flex items-center gap-4"><div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-xl font-bold text-slate-500 group-hover:bg-brand-50 group-hover:text-brand-600 transition-colors">{c.name.charAt(0)}</div><div><p className="font-bold text-slate-800 text-lg">{c.name}</p><p className="text-sm text-slate-500 font-medium">{c.relation} • {c.phone}</p></div></div><div className="flex items-center gap-2"><button onClick={() => handleEditContact(c)} className="text-slate-400 hover:text-brand-600 hover:bg-brand-50 p-2 rounded-xl transition-all"><Pencil className="w-5 h-5" /></button><button onClick={() => handleDeleteContact(c.id)} className="text-red-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-xl transition-all"><Trash2 className="w-5 h-5" /></button></div></div>))}</div>
        <div className="mt-10"><div className="flex items-center gap-4 mb-6"><div className="h-px bg-slate-200 flex-1"></div><span className="text-slate-400 text-sm font-bold uppercase tracking-wider">{editingContactId ? 'Edit Contact' : 'Add New'}</span><div className="h-px bg-slate-200 flex-1"></div></div><div className="glass-panel p-6 rounded-3xl shadow-lg border border-white/50"><div className="space-y-2"><Input ref={contactNameRef} label="Name" placeholder="e.g. Mom" autoFocus={!!editingContactId} onKeyDown={(e) => { if(e.key === 'Enter') contactRelationRef.current?.focus(); }} /><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><Input ref={contactRelationRef} label="Relation" placeholder="Parent" onKeyDown={(e) => { if(e.key === 'Enter') contactMobileRef.current?.focus(); }} /><Input ref={contactMobileRef} label="Mobile" placeholder="+91..." /></div><div className="flex gap-3 mt-4">{editingContactId && (<Button fullWidth variant="ghost" onClick={handleCancelEdit}>Cancel</Button>)}<Button fullWidth size="lg" onClick={handleSaveContact}>{editingContactId ? <><CheckCircle className="w-5 h-5 mr-2" /> Update Contact</> : <><Plus className="w-5 h-5 mr-2" /> Add to Circle</>}</Button></div></div></div></div>
      </div>
    </AestheticLayout>
  );

  const renderAuthStep = () => {
    switch (currentView) {
      case AppView.LOGIN_LANDING: return (<AuthLayout title="Welcome Back" subtitle="Secure access for your safety." isLoginView={true} showAdminLink={showAdminLink} onAdminClick={() => setCurrentView(AppView.ADMIN_LOGIN)}><div className="space-y-4"><button onClick={handleGoogleLogin} className="w-full py-4 px-6 rounded-2xl border-2 border-slate-100 bg-white hover:bg-slate-50 text-slate-700 font-bold flex items-center justify-center gap-3 transition-all active:scale-[0.98]"><svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>Continue with Google</button><div className="flex items-center gap-4 py-2"><div className="h-px bg-slate-200 flex-1"></div><span className="text-slate-400 text-xs font-bold uppercase">Or with Mobile</span><div className="h-px bg-slate-200 flex-1"></div></div><div className="space-y-4"><Input placeholder="Mobile Number" icon={<span className="text-slate-500 font-bold text-lg pt-0.5">+91</span>} value={regData.phone} onChange={handlePhoneChange} type="tel" maxLength={10} className="text-lg font-bold tracking-widest pl-14" /><Button fullWidth size="lg" onClick={handlePhoneLogin} disabled={regData.phone.length < 10}>Secure Login <ChevronRight className="w-5 h-5 ml-2" /></Button></div><div className="pt-4 text-center"><button onClick={handleGuestLogin} className="text-slate-500 font-bold text-sm hover:text-brand-600 hover:underline transition-colors">Skip & Continue as Guest</button></div></div></AuthLayout>);
      case AppView.ADMIN_LOGIN: return (<AuthLayout title="Admin Command" subtitle="Restricted Access Only."><Input label="Admin ID" placeholder="Enter Admin ID" autoFocus value={adminAuth.id} onChange={(e) => setAdminAuth({...adminAuth, id: e.target.value})} /><Input label="Secure Key" type="password" placeholder="••••••••" value={adminAuth.key} onChange={(e) => setAdminAuth({...adminAuth, key: e.target.value})} /><Button fullWidth size="lg" variant="secondary" onClick={handleAdminLogin}>Access Dashboard</Button><button onClick={() => setCurrentView(AppView.LOGIN_LANDING)} className="w-full mt-4 text-slate-500 text-sm hover:underline">Back to Login</button></AuthLayout>);
      case AppView.REGISTRATION: return (<AuthLayout title="Profile Setup" subtitle="Help us know you better."><div className="space-y-1 overflow-y-auto px-1 max-h-[60vh] pb-4"><Input ref={nameRef} label="Full Name" icon={<User className="w-4 h-4"/>} value={regData.name} onChange={e => setRegData({...regData, name: e.target.value})} onKeyDown={(e) => { if (e.key === 'Enter') fatherRef.current?.focus(); }} autoFocus /><Input ref={fatherRef} label="Father's Name" icon={<User className="w-4 h-4 text-slate-400"/>} value={regData.fatherName} onChange={e => setRegData({...regData, fatherName: e.target.value})} onKeyDown={(e) => { if (e.key === 'Enter') motherRef.current?.focus(); }} /><Input ref={motherRef} label="Mother's Name" icon={<User className="w-4 h-4 text-slate-400"/>} value={regData.motherName} onChange={e => setRegData({...regData, motherName: e.target.value})} onKeyDown={(e) => { if (e.key === 'Enter') heightRef.current?.focus(); }} /><div className="grid grid-cols-2 gap-4 mb-5"><div className="group"><label className="block text-xs font-bold text-slate-500 mb-1.5 ml-1 uppercase tracking-wider">Gender</label><div className="flex gap-2 h-[56px]"><button onClick={() => setRegData({...regData, gender: 'Male'})} className={`flex-1 rounded-2xl font-bold text-sm transition-all border-2 ${regData.gender === 'Male' ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-slate-50 border-transparent text-slate-400 hover:bg-slate-100'}`}>Male</button><button onClick={() => setRegData({...regData, gender: 'Female'})} className={`flex-1 rounded-2xl font-bold text-sm transition-all border-2 ${regData.gender === 'Female' ? 'bg-pink-50 border-pink-200 text-pink-600' : 'bg-slate-50 border-transparent text-slate-400 hover:bg-slate-100'}`}>Female</button></div></div><Input ref={heightRef} label="Height" placeholder="e.g. 5'9" icon={<Ruler className="w-4 h-4"/>} value={regData.height} onChange={e => setRegData({...regData, height: e.target.value})} onKeyDown={(e) => { if (e.key === 'Enter') addressRef.current?.focus(); }} className="mb-0" /></div><Input ref={addressRef} label="Residential Area" icon={<MapPin className="w-4 h-4"/>} value={regData.address} onChange={e => setRegData({...regData, address: e.target.value})} onKeyDown={(e) => { if (e.key === 'Enter') schoolRef.current?.focus(); }} /><Input ref={schoolRef} label="Institution / Work" value={regData.school} onChange={e => setRegData({...regData, school: e.target.value})} onKeyDown={(e) => { if (e.key === 'Enter') handleUpdateProfile(); }} /></div><Button fullWidth size="lg" className="mt-4 shadow-xl" onClick={handleUpdateProfile}>{currentUser ? 'Update Profile' : 'Complete Registration'}</Button></AuthLayout>);
      default: return null;
    }
  };

  {[AppView.LOGIN_LANDING, AppView.REGISTRATION, AppView.ADMIN_LOGIN].includes(currentView) && renderAuthStep()}
  if (currentView === AppView.ADMIN_DASHBOARD) return <AdminDashboard onLogout={() => setCurrentView(AppView.LOGIN_LANDING)} />;
  if (currentView === AppView.EMERGENCY_ACTIVE && currentUser) return <EmergencyOverlay user={currentUser} onDeactivate={endEmergency} />;

  return (
    <>
      <Sidebar 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)} 
        user={currentUser}
        onChangeView={setCurrentView}
        onLogout={() => {
          setCurrentUser(null);
          localStorage.removeItem('RAKSHAK_USER');
          setCurrentView(AppView.DASHBOARD);
          setSidebarOpen(false);
        }}
      />

      <ProfileDrawer 
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        user={currentUser}
        onEdit={() => setCurrentView(AppView.REGISTRATION)}
        onLogin={() => setCurrentView(AppView.LOGIN_LANDING)}
        onGoHome={() => { setProfileOpen(false); setCurrentView(AppView.DASHBOARD); }}
      />
      
      {notification && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 w-full max-w-sm z-[100] animate-in slide-in-from-top duration-500 px-4">
            <div className="bg-white/90 backdrop-blur-xl shadow-2xl rounded-2xl p-4 border border-slate-200/50 flex items-center gap-4 cursor-pointer hover:bg-white transition-colors" onClick={() => setNotification(null)}>
                <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-green-500/30">
                    <MessageSquare className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">{notification.title}</p>
                    <p className="text-sm font-bold text-slate-800 leading-tight">{notification.message}</p>
                </div>
            </div>
        </div>
      )}
      
      {/* NEW VIEW INDICATOR */}
      <ViewIndicator view={currentView} />
      
      {[AppView.DASHBOARD].includes(currentView) && renderDashboard()}
      {[AppView.MY_FILES].includes(currentView) && renderMyFiles()}
      {[AppView.CONTACTS].includes(currentView) && renderContacts()}
      {[AppView.GESTURE_SETTINGS].includes(currentView) && (
          <GestureSettingsView 
            config={gestureConfig} 
            onUpdateConfig={setGestureConfig} 
            onBack={() => setCurrentView(AppView.DASHBOARD)} 
          />
      )}
      {[AppView.GUARDIAN_CHAT].includes(currentView) && (
          <GuardianChatView 
            onBack={() => setCurrentView(AppView.DASHBOARD)} 
            userLocation={currentUser?.lastKnownLocation} 
          />
      )}
      
      {[
        AppView.LOGIN_LANDING, 
        AppView.REGISTRATION, 
        AppView.ADMIN_LOGIN
      ].includes(currentView) && renderAuthStep()}
    </>
  );
};

export default App;
