
export enum AppView {
  LOGIN_LANDING = 'LOGIN_LANDING',
  REGISTRATION = 'REGISTRATION',
  DASHBOARD = 'DASHBOARD',
  EMERGENCY_ACTIVE = 'EMERGENCY_ACTIVE',
  MY_FILES = 'MY_FILES',
  CONTACTS = 'CONTACTS',
  ADMIN_LOGIN = 'ADMIN_LOGIN',
  ADMIN_DASHBOARD = 'ADMIN_DASHBOARD',
  GESTURE_SETTINGS = 'GESTURE_SETTINGS',
  GUARDIAN_CHAT = 'GUARDIAN_CHAT'
}

export interface UserProfile {
  name: string;
  phone: string;
  email: string;
  aadhaar: string;
  fatherName: string;
  motherName: string;
  gender?: string;
  height?: string;
  address: string;
  schoolCollege: string;
  emergencyContacts: EmergencyContact[];
  photoUrl?: string; 
  helpTakenCount: number; 
  
  // Real-time tracking fields
  lastKnownLocation?: { lat: number; lng: number };
  lastActiveTimestamp?: number;
  
  // New Privacy Feature
  privacyMode?: 'GHOST' | 'BEACON'; 
}

export interface EmergencyContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
  aadhaar?: string;
}

export interface Helper {
  id: string;
  name: string;
  distance: number; 
  credits: number;
  phone: string;
  trustScore?: number;
}

export interface DeviceSignal {
  id: string;
  signalStrength: number;
  distance: number;
  type: 'mobile' | 'unknown';
  model?: string;
  owner?: string; 
  phone?: string;
}

export interface ConferenceParticipant {
  id: string;
  name: string;
  role: 'HOST' | 'LISTENER' | 'POLICE';
  status: 'DIALING' | 'CONNECTING' | 'LISTENING' | 'FAILED';
  isMuted: boolean;
}

export interface LedgerBlock {
  index: number;
  timestamp: string;
  data: string; 
  previousHash: string;
  hash: string;
  nonce: number;
}

export interface EmergencyLog {
  id: string;
  timestamp: string;
  location: string;
  coordinates: { lat: number; lng: number };
  audioTranscript: string;
  helpersNotified: number;
  policeNotified: boolean;
  activeDevicesScanned: number;
  audioBlobUrl?: string;
  helperDetails: Helper[];
  deviceDetails: DeviceSignal[];
  ledgerBlock?: LedgerBlock;
  aiSummary?: any;
}

export interface SentinelState {
  isActive: boolean;
  threatLevel: 'SAFE' | 'CAUTION' | 'DANGER';
  audioIntensity: number; 
  lastAnalysis: string;
}
