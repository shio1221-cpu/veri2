import { IStorage, DatabaseStorage } from "./storage";
import { FirestoreStorage } from "./firestoreStorage";

// Factory to create storage instance based on environment variable
export function createStorage(): IStorage {
  // Force Firestore usage for database migration
  console.log('Forcing Firestore storage for database migration');
  
  try {
    console.log('Attempting to use Firestore storage');
    
    // Check if Firebase service account is available
    if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
      console.error('FIREBASE_SERVICE_ACCOUNT not found - required for Firestore');
      throw new Error('Firebase service account not configured');
    }
    
    console.log('Using Firestore storage');
    return new FirestoreStorage();
  } catch (error) {
    console.error('Firestore initialization failed:', error);
    throw error;
  }
}

// Singleton instance
let storageInstance: IStorage | null = null;

export function getStorage(): IStorage {
  if (!storageInstance) {
    storageInstance = createStorage();
  }
  return storageInstance;
}

// Reset storage instance (useful for testing or switching storage types)
export function resetStorage(): void {
  storageInstance = null;
}