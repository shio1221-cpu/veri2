import { IStorage } from "./storage";
import { DatabaseStorage } from "./storage";
import { FirestoreStorage } from "./firestoreStorage";

// Factory to create storage instance based on environment variable
export function createStorage(): IStorage {
  const storageType = process.env.STORAGE_TYPE?.toLowerCase() || 'postgresql';
  
  console.log(`=== STORAGE DEBUG INFO ===`);
  console.log(`STORAGE_TYPE environment variable: '${process.env.STORAGE_TYPE}'`);
  console.log(`Normalized storage type: '${storageType}'`);
  console.log(`All storage-related env vars:`, {
    STORAGE_TYPE: process.env.STORAGE_TYPE,
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL ? 'SET' : 'NOT SET'
  });
  console.log(`=== END STORAGE DEBUG INFO ===`);
  
  // Force Firestore for testing
  console.log('FORCING FIRESTORE FOR MIGRATION TEST');
  console.log('Using Firestore storage');
  return new FirestoreStorage();
  
  /*
  switch (storageType) {
    case 'firestore':
      console.log('Using Firestore storage');
      return new FirestoreStorage();
      
    case 'postgresql':
    case 'postgres':
    default:
      console.log('Using PostgreSQL storage');
      return new DatabaseStorage();
  }
  */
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