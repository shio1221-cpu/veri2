import { initializeApp, getApps, cert, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

// Single Firebase Admin initialization
let firebaseApp: App | null = null;

export function getFirebaseAdmin(): App {
  if (firebaseApp) {
    return firebaseApp;
  }

  // PostgreSQL을 사용하므로 Firebase Admin을 비활성화
  console.log('🔧 PostgreSQL 사용으로 Firebase Admin 초기화 건너뛰기');
  throw new Error('Firebase Admin은 현재 비활성화됨 - PostgreSQL 사용 중');
}

// Firebase Admin 서비스 인스턴스들을 lazy loading으로 내보내기 (PostgreSQL 사용시 불필요)
export function getFirebaseAuth() {
  return getAuth(getFirebaseAdmin());
}

export function getFirebaseFirestore() {
  return getFirestore(getFirebaseAdmin());
}

// 하위 호환성을 위한 조건부 export (실제로는 사용하지 않음)
export let auth: any = null;
export let db: any = null;