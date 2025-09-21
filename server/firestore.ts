import admin from 'firebase-admin';

// Initialize Firebase Admin if not already initialized
if (!admin.apps.length) {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;
  
  if (!projectId) {
    console.warn('No Firebase project ID found in environment variables. Using default credentials.');
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
    });
  } else {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: projectId,
    });
  }
}

export const db = admin.firestore();
export const auth = admin.auth();

// Firestore collection references
export const collections = {
  users: 'users',
  brands: 'brands', 
  products: 'products',
  campaigns: 'campaigns',
  campaignAssignments: 'campaignAssignments',
  campaignApplications: 'campaignApplications',
  campaignInvitations: 'campaignInvitations',
  reviews: 'reviews',
  participationHistory: 'participationHistory',
  communityPosts: 'communityPosts',
  qrCodes: 'qrCodes',
  userPoints: 'userPoints',
  pointTransactions: 'pointTransactions',
  skinQuizzes: 'skinQuizzes',
} as const;

// Helper functions for Firestore operations
export const firestoreHelpers = {
  // Generate Firestore-compatible ID
  generateId: () => db.collection('_').doc().id,
  
  // Convert Firestore timestamp to Date
  timestampToDate: (timestamp: admin.firestore.Timestamp | null): Date | null => {
    return timestamp ? timestamp.toDate() : null;
  },
  
  // Convert Date to Firestore timestamp
  dateToTimestamp: (date: Date | string | null): admin.firestore.Timestamp | null => {
    if (!date) return null;
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return admin.firestore.Timestamp.fromDate(dateObj);
  },
  
  // Add server timestamps for created/updated fields
  withTimestamps: (data: any, isUpdate = false) => {
    const timestamp = admin.firestore.FieldValue.serverTimestamp();
    return {
      ...data,
      ...(isUpdate ? {} : { createdAt: timestamp }),
      updatedAt: timestamp,
    };
  },
  
  // Increment field atomically
  increment: (value = 1) => admin.firestore.FieldValue.increment(value),
  
  // Array operations
  arrayUnion: (...elements: any[]) => admin.firestore.FieldValue.arrayUnion(...elements),
  arrayRemove: (...elements: any[]) => admin.firestore.FieldValue.arrayRemove(...elements),
};

// Batch operations helper
export const createBatch = () => db.batch();

// Transaction helper
export const runTransaction = async <T>(
  updateFunction: (transaction: admin.firestore.Transaction) => Promise<T>
): Promise<T> => {
  return db.runTransaction(updateFunction);
};

// Query helpers
export const queryHelpers = {
  // Apply common filters to query
  applyFilters: (query: admin.firestore.Query, filters: Record<string, any>) => {
    let filteredQuery = query;
    
    Object.entries(filters).forEach(([field, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        if (Array.isArray(value)) {
          filteredQuery = filteredQuery.where(field, 'in', value);
        } else if (typeof value === 'string' && value.includes('*')) {
          // Basic wildcard support (prefix matching)
          const prefix = value.replace('*', '');
          filteredQuery = filteredQuery
            .where(field, '>=', prefix)
            .where(field, '<', prefix + '\uf8ff');
        } else {
          filteredQuery = filteredQuery.where(field, '==', value);
        }
      }
    });
    
    return filteredQuery;
  },
  
  // Apply pagination
  applyPagination: (
    query: admin.firestore.Query,
    { limit, offset, orderBy = 'createdAt', direction = 'desc' }: {
      limit?: number;
      offset?: number;
      orderBy?: string;
      direction?: 'asc' | 'desc';
    }
  ) => {
    let paginatedQuery = query.orderBy(orderBy, direction);
    
    if (offset) {
      paginatedQuery = paginatedQuery.offset(offset);
    }
    
    if (limit) {
      paginatedQuery = paginatedQuery.limit(limit);
    }
    
    return paginatedQuery;
  },
};

// Error handling
export class FirestoreError extends Error {
  constructor(message: string, public code?: string, public originalError?: Error) {
    super(message);
    this.name = 'FirestoreError';
  }
}

// Type definitions for Firestore documents
export interface FirestoreDocument {
  id: string;
  createdAt?: admin.firestore.Timestamp;
  updatedAt?: admin.firestore.Timestamp;
}

export interface FirestoreUser extends FirestoreDocument {
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  skinType?: string;
  skinConcerns?: string[];
  birthYear?: number;
  birthMonth?: number;
  country?: string;
  state?: string;
  city?: string;
  streetAddress?: string;
  postalCode?: string;
  addressVerified?: boolean;
  addressVerifiedAt?: admin.firestore.Timestamp;
  profileCompleted?: boolean;
  isAdmin?: boolean;
  isBanned?: boolean;
  bannedAt?: admin.firestore.Timestamp;
  accountStatus?: 'active' | 'suspended' | 'pending' | 'restricted';
  roles?: string[];
}

export interface FirestoreCampaign extends FirestoreDocument {
  name: string;
  brandId: string;
  brandName?: string; // Denormalized
  productId: string;
  productName?: string; // Denormalized
  description?: string;
  internalNotes?: string;
  status: string;
  region: string;
  perks?: string[];
  slotsTotal: number;
  slotsRemaining?: number;
  applicationStart: admin.firestore.Timestamp;
  applicationEnd: admin.firestore.Timestamp;
  bannerImageUrl?: string;
  testingPeriodDays?: number;
  targetingConditions?: any;
  
  // Aggregated counters
  totalApplicants?: number;
  totalInvited?: number;
  totalAccepted?: number;
  totalCompleted?: number;
  reviewSubmissionRate?: number;
  
  // Premium campaign settings
  isPremium?: boolean;
  requiredTier?: string;
  requiredVerry?: number;
}

export interface FirestoreReview extends FirestoreDocument {
  userId: string;
  assignmentId: string;
  productId: string;
  overallRating: number;
  recommendation: string;
  satisfactionScore: number;
  reviewData: any;
  overallReview: string;
  photoUrls?: string[];
  helpfulCount?: number;
}