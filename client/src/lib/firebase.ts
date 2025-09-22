import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  signInWithPopup,
  signInWithRedirect, 
  getRedirectResult,
  GoogleAuthProvider, 
  OAuthProvider,
  signOut,
  AuthProvider 
} from "firebase/auth";

// Replit 도메인을 동적으로 감지
const getCurrentDomain = () => {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    
    // Firebase Console에서 허용된 도메인 목록에 추가해야 함
    // Replit 환경에서는 Firebase 기본 도메인을 사용해야 함
    // 실제 Replit 도메인은 Firebase Console에서 별도로 추가 필요
    
  }
  
  // Firebase 기본 도메인 사용 (Firebase Console에서 Replit 도메인 허용 필요)
  return `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebaseapp.com`;
};

const currentDomain = getCurrentDomain();

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: currentDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebasestorage.app`,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Auth Providers with custom parameters
const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

const appleProvider = new OAuthProvider('apple.com');
appleProvider.addScope('email');
appleProvider.addScope('name');

// 통합 로그인 함수 (팝업 방식으로 변경 - Replit 환경에서 더 안정적)
export const signInWithProvider = (provider: AuthProvider) => {
  return signInWithPopup(auth, provider);
};

// 제공업체별 로그인 함수
export const signInWithGoogle = async () => {
  try {
    console.log('🔧 Firebase Config Check:', {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY ? '설정됨' : '없음',
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ? '설정됨' : '없음',
      appId: import.meta.env.VITE_FIREBASE_APP_ID ? '설정됨' : '없음',
      authDomain: getCurrentDomain()
    });
    
    console.log('🔧 Google Provider 설정:', googleProvider);
    console.log('🔧 Firebase Auth 객체:', auth);
    
    const result = await signInWithProvider(googleProvider);
    
    console.log('🟢 Firebase signInWithGoogle 성공:', result);
    return result;
  } catch (error) {
    console.error('🔴 Firebase signInWithGoogle 에러 상세:', {
      code: (error as any)?.code,
      message: (error as any)?.message,
      fullError: error
    });
    
    // 특정 Firebase 오류 처리
    if ((error as any)?.code === 'auth/email-already-in-use') {
      throw new Error('이미 VeriCrew에 가입된 계정입니다.\n로그인을 진행해주세요.');
    } else if ((error as any)?.code === 'auth/popup-closed-by-user') {
      throw new Error('로그인이 취소되었습니다.');
    } else if ((error as any)?.code === 'auth/popup-blocked') {
      throw new Error('팝업이 차단되었습니다. 브라우저 팝업 차단을 해제해주세요.');
    } else if ((error as any)?.code === 'auth/unauthorized-domain') {
      throw new Error('현재 도메인이 Firebase에서 허용되지 않습니다. Firebase Console에서 도메인을 추가해주세요.');
    } else {
      throw new Error('로그인 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.\n\n에러 코드: ' + ((error as any)?.code || 'unknown'));
    }
  }
};

export const signInWithApple = async () => {
  try {
    
    const result = await signInWithProvider(appleProvider);
    
    return result;
  } catch (error) {
    
    // 특정 Firebase 오류 처리
    if ((error as any)?.code === 'auth/email-already-in-use') {
      throw new Error('이미 VeriCrew에 가입된 계정입니다.\n로그인을 진행해주세요.');
    } else if ((error as any)?.code === 'auth/popup-closed-by-user') {
      throw new Error('로그인이 취소되었습니다.');
    } else if ((error as any)?.code === 'auth/popup-blocked') {
      throw new Error('팝업이 차단되었습니다. 브라우저 팝업 차단을 해제해주세요.');
    } else {
      throw new Error('로그인 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.');
    }
  }
};

// 리디렉션 후 결과 처리
export const handleRedirectResult = async () => {
  try {
    
    const result = await getRedirectResult(auth);
    
    return result;
  } catch (error) {
    
    // 특정 Firebase 오류 처리
    if ((error as any)?.code === 'auth/email-already-in-use') {
      throw new Error('이미 가입된 이메일입니다. 대신 로그인해주세요.');
    } else if ((error as any)?.code === 'auth/network-request-failed') {
      throw new Error('네트워크 연결에 문제가 있습니다. 잠시 후 다시 시도해주세요.');
    } else if ((error as any)?.code === 'auth/popup-closed-by-user') {
      throw new Error('로그인이 취소되었습니다.');
    } else {
      throw new Error('로그인 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.');
    }
  }
};

export const logOut = () => {
  return signOut(auth);
};