import { IStorage, DatabaseStorage } from "./storage";

// Factory to create storage instance based on environment variable
export function createStorage(): IStorage {
  const storageType = process.env.STORAGE_TYPE || 'postgresql';
  
  console.log(`🔧 Storage Factory: Creating ${storageType} storage instance...`);
  
  if (storageType === 'postgresql' || storageType === 'database') {
    console.log('✅ Using PostgreSQL storage');
    return new DatabaseStorage();
  }
  
  // Default to PostgreSQL for stability
  console.log('✅ Defaulting to PostgreSQL storage for maximum stability');
  return new DatabaseStorage();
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