import { useFirebaseAuth } from './useFirebaseAuth';

export function useAuth() {
  const firebaseAuth = useFirebaseAuth();

  return {
    user: firebaseAuth.user,
    isLoading: firebaseAuth.loading, // Firebase 로딩만
    userDataLoading: firebaseAuth.userDataLoading, // 사용자 데이터 로딩
    authError: firebaseAuth.authError, // 인증 에러 상태
    isAuthenticated: firebaseAuth.isAuthenticated, // Firebase 인증 상태
    isUserDataReady: firebaseAuth.isUserDataReady, // 사용자 데이터 준비 상태
    loginWithGoogle: firebaseAuth.loginWithGoogle, // Google 로그인
    loginWithApple: firebaseAuth.loginWithApple, // Apple 로그인
    logout: firebaseAuth.logout,
    refetchUser: firebaseAuth.refetchUser, // 사용자 데이터 새로고침
  };
}
