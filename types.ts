export type ContactRole = 'Primary Doctor' | 'Pharmacy' | 'Emergency' | 'Caregiver' | 'Specialist' | 'Other';

export interface Contact {
  id: string;
  role: ContactRole;
  name: string;
  phone: string;
}

export interface Profile {
  id: string;
  name: string;
  avatarColor: string;
  isSelf: boolean;
  pin?: string; // 4-digit security PIN
  dob?: string;
  allergies?: string; // Comma separated string
  // Deprecated single fields, keeping for type safety with old data
  doctorName?: string;
  doctorPhone?: string;
  pharmacyName?: string;
  pharmacyPhone?: string;
  // New List
  contacts?: Contact[];
}

export interface Medication {
  id: string;
  profileId: string;
  name: string;
  dosage: string;
  frequency: 'Daily' | 'Twice Daily' | 'Weekly' | 'As Needed';
  instructions: string;
  totalPills: number;
  pillsPerDose: number;
  refillThreshold: number;
  notes?: string;
  expiryDate?: string;
  safetyWarning?: string; // If present, indicates a conflict/allergy
}

export interface Log {
  id: string;
  medicationId: string;
  timestamp: number;
  status: 'taken' | 'skipped';
}

export enum ViewState {
  LOCK_SCREEN = 'LOCK_SCREEN',
  ONBOARDING = 'ONBOARDING',
  DASHBOARD = 'DASHBOARD',
  MEDICATIONS = 'MEDICATIONS',
  ADD_MEDICATION = 'ADD_MEDICATION',
  PROFILES = 'PROFILES',
  PROFILE_DETAILS = 'PROFILE_DETAILS',
  CARE_TEAM = 'CARE_TEAM',
}