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

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Auth Providers
const googleProvider = new GoogleAuthProvider();
const appleProvider = new OAuthProvider('apple.com');

// 통합 로그인 함수 (리디렉션 방식)
export const signInWithProvider = (provider: AuthProvider) => {
  return signInWithRedirect(auth, provider);
};

// 제공업체별 로그인 함수
export const signInWithGoogle = () => {
  return signInWithProvider(googleProvider);
};

export const signInWithApple = () => {
  return signInWithProvider(appleProvider);
};

// 리디렉션 후 결과 처리
export const handleRedirectResult = () => {
  return getRedirectResult(auth);
};

export const logOut = () => {
  return signOut(auth);
};