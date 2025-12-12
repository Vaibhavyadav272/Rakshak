import { Helper } from './types';

export const MOCK_HELPERS: Helper[] = [
  { id: 'h1', name: 'Rahul Kumar', distance: 120, credits: 45, phone: '+919876543210' },
  { id: 'h2', name: 'Priya Singh', distance: 340, credits: 120, phone: '+919876543211' },
  { id: 'h3', name: 'Amit Verma', distance: 410, credits: 10, phone: '+919876543212' },
  { id: 'h4', name: 'Suresh Raina', distance: 80, credits: 230, phone: '+919876543213' },
  { id: 'h5', name: 'Anita Desai', distance: 480, credits: 85, phone: '+919876543214' },
];

export const POLICE_STATION_CONTACT = "100"; 
export const GOVT_HELPLINE = "112";

// Mock coordinates for initial load if geo fails (New Delhi)
export const DEFAULT_COORDS = { lat: 28.6139, lng: 77.2090 };
