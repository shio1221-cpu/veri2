import { useState, useEffect } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth, signInWithGoogle, signInWithApple, handleRedirectResult, logOut } from '@/lib/firebase';

export function useFirebaseAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 리디렉션 후 결과 처리
    const checkRedirectResult = async () => {
      try {
        const result = await handleRedirectResult();
        if (result?.user) {
          console.log('리디렉션 로그인 성공:', result.user);
          // 성공적으로 로그인했으면 대시보드로 이동
          window.location.href = '/app';
        }
      } catch (error) {
        console.error('리디렉션 결과 처리 오류:', error);
      }
    };

    // Auth 상태 변화 감지
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });

    // 페이지 로드 시 리디렉션 결과 확인
    checkRedirectResult();

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async () => {
    try {
      await signInWithGoogle();
      // signInWithRedirect는 페이지를 이동시키므로 여기서 return이 실행되지 않음
    } catch (error) {
      console.error('Google 로그인 오류:', error);
      throw error;
    }
  };

  const loginWithApple = async () => {
    try {
      await signInWithApple();
      // signInWithRedirect는 페이지를 이동시키므로 여기서 return이 실행되지 않음
    } catch (error) {
      console.error('Apple 로그인 오류:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await logOut();
      setUser(null);
    } catch (error) {
      console.error('Firebase 로그아웃 오류:', error);
      throw error;
    }
  };

  return {
    user,
    loading,
    loginWithGoogle,
    loginWithApple,
    logout,
    isAuthenticated: !!user
  };
}