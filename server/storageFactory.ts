import { IStorage } from "./storage";
import { DatabaseStorage } from "./storage";
import { FirestoreStorage } from "./firestoreStorage";

// Factory to create storage instance based on environment variable
export function createStorage(): IStorage {
  // Default to firestore for the migration - this replaces PostgreSQL as the primary storage
  const storageType = process.env.STORAGE_TYPE?.toLowerCase() || 'firestore';
  
  console.log(`Initializing storage type: ${storageType}`);
  
  switch (storageType) {
    case 'firestore':
      console.log('Using Firestore storage');
      return new FirestoreStorage();
      
    case 'postgresql':
    case 'postgres':
      console.log('Using PostgreSQL storage');
      return new DatabaseStorage();
      
    default:
      console.log('Unknown storage type, falling back to Firestore');
      return new FirestoreStorage();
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