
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
  photoUrl?: string; // Base64 string of the face capture
  helpTakenCount: number; // For Admin stats
  
  // Real-time tracking fields
  lastKnownLocation?: { lat: number; lng: number };
  lastActiveTimestamp?: number;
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
  distance: number; // in meters
  credits: number;
  phone: string;
  trustScore?: number; // ADDED: Trust Graph Score (0-100)
}

export interface DeviceSignal {
  id: string;
  signalStrength: number;
  distance: number;
  type: 'mobile' | 'unknown';
  model?: string; // Added model for details
  owner?: string; // Added owner for details
  phone?: string; // ADDED: To allow SMS to detected devices
}

export interface ConferenceParticipant {
  id: string;
  name: string;
  role: 'HOST' | 'LISTENER' | 'POLICE';
  status: 'DIALING' | 'CONNECTING' | 'LISTENING' | 'FAILED';
  isMuted: boolean;
}

// ADDED: Blockchain Ledger Structure
export interface LedgerBlock {
  index: number;
  timestamp: string;
  data: string; // Stringified Log Data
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
  
  // Added detailed lists for My Files view
  helperDetails: Helper[];
  deviceDetails: DeviceSignal[];
  
  // ADDED: Forensic Link
  ledgerBlock?: LedgerBlock;
  
  // ADDED: AI Report
  aiSummary?: any;
}

// ADDED: Sentinel State
export interface SentinelState {
  isActive: boolean;
  threatLevel: 'SAFE' | 'CAUTION' | 'DANGER';
  audioIntensity: number; // 0-100
  lastAnalysis: string;
}
