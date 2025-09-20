import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  signInWithRedirect, 
  getRedirectResult,
  GoogleAuthProvider, 
  OAuthProvider,
  signOut,
  AuthProvider 
} from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebaseapp.com`,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebasestorage.app`,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

console.log('🔥🔥🔥 [FIREBASE INIT] Firebase 초기화 시작:', {
  timestamp: new Date().toISOString(),
  config: {
    hasApiKey: !!import.meta.env.VITE_FIREBASE_API_KEY,
    hasProjectId: !!import.meta.env.VITE_FIREBASE_PROJECT_ID,
    hasAppId: !!import.meta.env.VITE_FIREBASE_APP_ID,
    authDomain: `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebaseapp.com`
  }
});

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

console.log('✅✅✅ [FIREBASE INIT] Firebase 초기화 완료:', {
  timestamp: new Date().toISOString(),
  appName: app.name,
  authCurrentUser: auth.currentUser
});

// Auth Providers
const googleProvider = new GoogleAuthProvider();
const appleProvider = new OAuthProvider('apple.com');

// 통합 로그인 함수 (리디렉션 방식)
export const signInWithProvider = (provider: AuthProvider) => {
  return signInWithRedirect(auth, provider);
};

// 제공업체별 로그인 함수
export const signInWithGoogle = async () => {
  try {
    console.log('🔥 [FIREBASE] Google signInWithRedirect 시작:', {
      timestamp: new Date().toISOString(),
      provider: 'google',
      currentURL: window.location.href,
      authState: auth.currentUser ? 'logged_in' : 'logged_out'
    });
    
    await signInWithProvider(googleProvider);
    
    // 이 지점은 리디렉션 때문에 실행되지 않을 것
    console.log('⚠️ [FIREBASE] Google signInWithRedirect 완료 - 이 로그가 보이면 리디렉션 실패');
  } catch (error) {
    console.error('💥 [FIREBASE ERROR] Google 로그인 실패:', {
      timestamp: new Date().toISOString(),
      error: error,
      errorCode: (error as any)?.code,
      errorMessage: (error as any)?.message,
      stack: (error as any)?.stack
    });
    throw error;
  }
};

export const signInWithApple = async () => {
  try {
    console.log('🔥 [FIREBASE] Apple signInWithRedirect 시작:', {
      timestamp: new Date().toISOString(),
      provider: 'apple',
      currentURL: window.location.href,
      authState: auth.currentUser ? 'logged_in' : 'logged_out'
    });
    
    await signInWithProvider(appleProvider);
    
    // 이 지점은 리디렉션 때문에 실행되지 않을 것
    console.log('⚠️ [FIREBASE] Apple signInWithRedirect 완료 - 이 로그가 보이면 리디렉션 실패');
  } catch (error) {
    console.error('💥 [FIREBASE ERROR] Apple 로그인 실패:', {
      timestamp: new Date().toISOString(),
      error: error,
      errorCode: (error as any)?.code,
      errorMessage: (error as any)?.message,
      stack: (error as any)?.stack
    });
    throw error;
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