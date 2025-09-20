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
    console.log('🌐 [DOMAIN] 현재 도메인 감지:', hostname);
    
    // Firebase Console에서 허용된 도메인 목록에 추가해야 함
    // Replit 환경에서는 Firebase 기본 도메인을 사용해야 함
    // 실제 Replit 도메인은 Firebase Console에서 별도로 추가 필요
    
    console.log('🌐 [DOMAIN] Firebase 기본 도메인 사용 - Replit 도메인은 Firebase Console에서 허용 리스트에 추가 필요');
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

console.log('🔥🔥🔥 [FIREBASE INIT] Firebase 초기화 시작:', {
  timestamp: new Date().toISOString(),
  currentDomain,
  currentURL: window.location.href,
  config: {
    hasApiKey: !!import.meta.env.VITE_FIREBASE_API_KEY,
    hasProjectId: !!import.meta.env.VITE_FIREBASE_PROJECT_ID,
    hasAppId: !!import.meta.env.VITE_FIREBASE_APP_ID,
    authDomain: currentDomain,
    originalAuthDomain: `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebaseapp.com`
  }
});

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

console.log('✅✅✅ [FIREBASE INIT] Firebase 초기화 완료:', {
  timestamp: new Date().toISOString(),
  appName: app.name,
  authCurrentUser: auth.currentUser
});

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
  console.log('🔥 [FIREBASE] signInWithPopup 사용 - Replit 환경 최적화');
  return signInWithPopup(auth, provider);
};

// 제공업체별 로그인 함수
export const signInWithGoogle = async () => {
  try {
    console.log('🔥 [FIREBASE] Google signInWithPopup 시작:', {
      timestamp: new Date().toISOString(),
      provider: 'google',
      currentURL: window.location.href,
      authState: auth.currentUser ? 'logged_in' : 'logged_out'
    });
    
    const result = await signInWithProvider(googleProvider);
    
    console.log('✅ [FIREBASE] Google signInWithPopup 성공:', {
      timestamp: new Date().toISOString(),
      user: result.user,
      providerId: result.providerId,
      operationType: result.operationType
    });
    
    return result;
  } catch (error) {
    console.error('💥 [FIREBASE ERROR] Google 로그인 실패:', {
      timestamp: new Date().toISOString(),
      error: error,
      errorCode: (error as any)?.code,
      errorMessage: (error as any)?.message,
      stack: (error as any)?.stack
    });
    
    // 특정 Firebase 오류 처리
    if ((error as any)?.code === 'auth/email-already-in-use') {
      throw new Error('이미 가입된 이메일입니다. 대신 로그인해주세요.');
    } else if ((error as any)?.code === 'auth/popup-closed-by-user') {
      throw new Error('로그인이 취소되었습니다.');
    } else if ((error as any)?.code === 'auth/popup-blocked') {
      throw new Error('팝업이 차단되었습니다. 브라우저 팝업 차단을 해제해주세요.');
    } else {
      throw new Error('로그인 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.');
    }
  }
};

export const signInWithApple = async () => {
  try {
    console.log('🔥 [FIREBASE] Apple signInWithPopup 시작:', {
      timestamp: new Date().toISOString(),
      provider: 'apple',
      currentURL: window.location.href,
      authState: auth.currentUser ? 'logged_in' : 'logged_out'
    });
    
    const result = await signInWithProvider(appleProvider);
    
    console.log('✅ [FIREBASE] Apple signInWithPopup 성공:', {
      timestamp: new Date().toISOString(),
      user: result.user,
      providerId: result.providerId,
      operationType: result.operationType
    });
    
    return result;
  } catch (error) {
    console.error('💥 [FIREBASE ERROR] Apple 로그인 실패:', {
      timestamp: new Date().toISOString(),
      error: error,
      errorCode: (error as any)?.code,
      errorMessage: (error as any)?.message,
      stack: (error as any)?.stack
    });
    
    // 특정 Firebase 오류 처리
    if ((error as any)?.code === 'auth/email-already-in-use') {
      throw new Error('이미 가입된 이메일입니다. 대신 로그인해주세요.');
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
    console.log('🔍 [FIREBASE] getRedirectResult 호출 시작:', {
      timestamp: new Date().toISOString(),
      currentURL: window.location.href,
      authState: auth.currentUser ? 'logged_in' : 'logged_out'
    });
    
    const result = await getRedirectResult(auth);
    
    console.log('📋 [FIREBASE] getRedirectResult 결과:', {
      timestamp: new Date().toISOString(),
      hasResult: !!result,
      hasUser: !!result?.user,
      userId: result?.user?.uid,
      userEmail: result?.user?.email,
      providerId: result?.providerId,
      operationType: result?.operationType,
      fullResult: result
    });
    
    return result;
  } catch (error) {
    console.error('💥 [FIREBASE ERROR] getRedirectResult 실패:', {
      timestamp: new Date().toISOString(),
      error: error,
      errorCode: (error as any)?.code,
      errorMessage: (error as any)?.message,
      stack: (error as any)?.stack
    });
    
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