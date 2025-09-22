import { initializeApp, getApps, cert, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

// Single Firebase Admin initialization
let firebaseApp: App | null = null;

export function getFirebaseAdmin(): App {
  if (firebaseApp) {
    return firebaseApp;
  }

  try {
    console.log('🔧 Firebase Admin SDK 토큰 검증용 초기화 시작...');
    
    if (getApps().length === 0) {
      // Firebase 프로젝트 설정 (환경변수에서 읽기)
      const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
      const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
      
      console.log('🔧 환경변수 확인:', {
        projectId: projectId ? '설정됨' : '없음',
        serviceAccount: serviceAccount ? '설정됨' : '없음'
      });
      
      if (!projectId) {
        const error = 'VITE_FIREBASE_PROJECT_ID 환경 변수가 설정되지 않았습니다.';
        console.error('❌', error);
        throw new Error(error);
      }
      
      if (!serviceAccount) {
        const error = 'FIREBASE_SERVICE_ACCOUNT 환경 변수가 설정되지 않았습니다.';
        console.error('❌', error);
        throw new Error(error);
      }
      
      let credential;
      try {
        console.log('🔧 서비스 계정 키 파싱 중...');
        // 서비스 계정 키를 JSON으로 파싱
        const serviceAccountKey = JSON.parse(serviceAccount);
        credential = cert(serviceAccountKey);
        console.log('✅ 서비스 계정 키 파싱 성공');
      } catch (error) {
        const errorMsg = 'FIREBASE_SERVICE_ACCOUNT JSON 파싱 실패: ' + error;
        console.error('❌', errorMsg);
        throw new Error(errorMsg);
      }
      
      console.log('🔧 Firebase Admin 앱 초기화 중...');
      // Firebase Admin SDK 초기화 (서비스 계정 키 사용)
      firebaseApp = initializeApp({
        credential: credential,
        projectId: projectId,
      });
      
      console.log('✅ Firebase Admin SDK 토큰 검증용 초기화 완료');
    } else {
      console.log('✅ 기존 Firebase Admin 앱 사용');
      firebaseApp = getApps()[0];
    }
    
    return firebaseApp;
  } catch (error) {
    console.error('❌ Firebase Admin SDK 초기화 실패:', error);
    throw error;
  }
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