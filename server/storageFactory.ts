import { IStorage, DatabaseStorage } from "./storage";
import { FirestoreStorage } from "./firestoreStorage";

// Factory to create storage instance based on environment variable
export function createStorage(): IStorage {
  // Use PostgreSQL as primary storage for stable deployment - Firestore requires proper credentials
  const storageType = process.env.STORAGE_TYPE?.toLowerCase() || 'postgresql';
  
  console.log(`Initializing storage type: ${storageType}`);
  
  switch (storageType) {
    case 'firestore':
      try {
        console.log('Attempting to use Firestore storage');
        
        // Check if Firebase service account is available
        if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
          console.warn('FIREBASE_SERVICE_ACCOUNT not found, falling back to DatabaseStorage for development');
          return new DatabaseStorage();
        }
        
        console.log('Using Firestore storage');
        return new FirestoreStorage();
      } catch (error) {
        console.error('Firestore initialization failed, falling back to DatabaseStorage:', error);
        return new DatabaseStorage();
      }
      
    case 'postgresql':
    case 'postgres':
      console.log('Using PostgreSQL storage');
      return new DatabaseStorage();
      
    case 'memory':
    case 'mem':
      console.log('Using in-memory storage (fallback to DatabaseStorage)');
      return new DatabaseStorage();
      
    default:
      console.log('Unknown storage type, falling back to DatabaseStorage');
      return new DatabaseStorage();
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