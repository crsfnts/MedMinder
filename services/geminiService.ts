import { Medication } from "../types";

// AI services removed as requested. 
// These functions are kept as stubs if needed for refactoring but are no longer used.

export const analyzeMedicationLabel = async (base64Image: string): Promise<Partial<Medication> | null> => {
  return null;
};

export const checkMedicationSafety = async (
  newMedName: string, 
  existingMeds: Medication[], 
  allergies: string
): Promise<{ safe: boolean; warning?: string }> => {
  return { safe: true };
};