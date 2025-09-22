import { useState, useEffect } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth, signInWithGoogle, signInWithApple, handleRedirectResult, logOut } from '@/lib/firebase';
import { apiRequest } from '@/lib/queryClient';
import { useQuery } from '@tanstack/react-query';

// 온보딩 데이터 타입 정의
interface OnboardingData {
  skinType: string;
  skinConcerns: string[];
  interests: string[];
  experience: string;
  age: string;
  location: string;
}

// 온보딩 데이터를 기존 프로필 스키마로 변환하는 함수
function convertOnboardingToProfile(onboardingData: OnboardingData) {
  // 피부 타입 매핑
  const skinTypeMap: Record<string, string> = {
    '지성': 'oily',
    '건성': 'dry', 
    '복합성': 'combination',
    '민감성': 'sensitive',
    '정상': 'normal'
  };

  // 피부 고민 매핑
  const skinConcernMap: Record<string, string> = {
    '여드름/트러블': 'acne',
    '모공 관리': 'pores',
    '색소침착/잡티': 'pigmentation',
    '주름/탄력': 'wrinkles',
    '건조함': 'dehydration',
    '민감함': 'redness',
    '특별한 고민 없음': 'texture'
  };

  // 연령대에서 출생년도 추정
  const currentYear = new Date().getFullYear();
  let birthYear = currentYear - 25; // 기본값
  
  if (onboardingData.age.includes('10대')) birthYear = currentYear - 17;
  else if (onboardingData.age.includes('20대 초반')) birthYear = currentYear - 22;
  else if (onboardingData.age.includes('20대 후반')) birthYear = currentYear - 27;
  else if (onboardingData.age.includes('30대 초반')) birthYear = currentYear - 32;
  else if (onboardingData.age.includes('30대 후반')) birthYear = currentYear - 37;
  else if (onboardingData.age.includes('40대')) birthYear = currentYear - 45;

  return {
    skinType: skinTypeMap[onboardingData.skinType] || 'normal',
    skinConcerns: onboardingData.skinConcerns
      .map(concern => skinConcernMap[concern])
      .filter(Boolean)
      .slice(0, 3), // 최대 3개
    birthYear,
    birthMonth: 6, // 기본값
    country: 'South Korea',
    state: onboardingData.location || '서울',
    city: onboardingData.location || '서울'
  };
}

export function useFirebaseAuth() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authInitialized, setAuthInitialized] = useState(false);

  // 사용자 인증 에러 상태 추가
  const [authError, setAuthError] = useState<string | null>(null);

  // Firebase 인증된 사용자가 있을 때 백엔드에서 사용자 데이터 가져오기
  const { data: user, isLoading: userDataLoading, error: userDataError, refetch: refetchUser } = useQuery({
    queryKey: ['user', firebaseUser?.uid], // 더 명확한 쿼리 키
    queryFn: async () => {
      if (!firebaseUser) {
        throw new Error('No authenticated user');
      }
      
      console.log('🔧 사용자 데이터 가져오기 시작...');
      
      // 10초 타임아웃 설정
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        controller.abort();
      }, 10000); // 10초 타임아웃

      try {
        // Firebase 토큰을 포함하여 백엔드 API 호출
        const idToken = await firebaseUser.getIdToken();
        const response = await fetch('/api/auth/user', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${idToken}`,
            'Content-Type': 'application/json'
          },
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          console.error('❌ API 응답 에러:', response.status);
          throw new Error(`Failed to fetch user data: ${response.status}`);
        }
        
        const userData = await response.json();
        console.log('✅ 사용자 데이터 가져오기 성공:', userData);
        
        // 에러 상태 초기화
        setAuthError(null);
        
        return userData;
      } catch (error) {
        clearTimeout(timeoutId);
        console.error('❌ 사용자 데이터 가져오기 실패:', error);
        
        if (error instanceof Error) {
          if (error.name === 'AbortError') {
            const timeoutError = '사용자 정보 확인에 시간이 너무 오래 걸립니다.';
            setAuthError(timeoutError);
            throw new Error(timeoutError);
          }
          setAuthError(error.message);
        }
        
        throw error;
      }
    },
    enabled: !!firebaseUser && authInitialized, // Firebase 사용자가 있고 인증이 초기화된 경우에만 실행
    refetchOnWindowFocus: false,
    retry: 2, // 2번 재시도
    retryDelay: 1000, // 1초 후 재시도
    staleTime: 5 * 60 * 1000 // 5분 동안 캐시 유지
  });

  // 인증 성공 처리를 위한 공통 함수
  const processAuthResult = async (result: any) => {
    try {
      if (result?.user) {
        
        // ⑤ localStorage에서 설문 데이터를 다시 읽어온 직후
        const onboardingDataStr = localStorage.getItem('vericrew_onboarding_data');
        
        if (onboardingDataStr) {
          try {
            const onboardingData: OnboardingData = JSON.parse(onboardingDataStr);
            
            const profileData = convertOnboardingToProfile(onboardingData);
            
            // ⑥ 프로필 설정 API 호출 직전
            
            // Firebase 토큰을 가져와서 API 호출에 포함
            const idToken = await result.user.getIdToken();
            
            // 프로필 설정 API 호출 (토큰 포함)
            const apiResponse = await apiRequest('POST', '/api/profile/setup', profileData, {
              'Authorization': `Bearer ${idToken}`
            });
            
            // ⑦ 프로필 설정 API 호출 성공 후
            
            // 온보딩 데이터 삭제
            localStorage.removeItem('vericrew_onboarding_data');
            
            // 삭제 확인
            const deletedCheck = localStorage.getItem('vericrew_onboarding_data');
            
            // 신규 사용자 회원가입 완료 메시지 (성공 시에만)
            alert('환영합니다! 🎉\n\n회원가입이 완료되었습니다.\n프로필은 대시보드에서 언제든 수정할 수 있습니다.');
            
          } catch (profileError) {
            
            // 특정 에러 타입에 따른 처리
            if (profileError instanceof Error) {
              if (profileError.message.includes('권한') || profileError.message.includes('Unauthorized')) {
                alert('로그인 세션이 만료되었습니다. 다시 로그인해주세요.');
                // 인증 오류 시 로그아웃 후 재시도
                await logOut();
                // React Router로 리디렉션 처리됨
                return;
              } else if (profileError.message.includes('네트워크') || profileError.message.includes('Network') || profileError.message.includes('Failed to fetch')) {
                alert('잠시 네트워크 연결이 불안정합니다.\n몇 초 후에 다시 시도해주세요.');
              } else if (profileError.message.includes('이미 가입된')) {
                alert('이미 VeriCrew에 가입된 계정입니다.\n로그인 페이지로 이동합니다.');
                // 중복 가입의 경우 로그인 페이지로 이동
                window.location.href = '/';
                return;
              } else {
                alert('회원가입은 성공했지만, 프로필 설정에 오류가 발생했습니다.\n대시보드에서 다시 설정해주세요.\n\n오류: ' + profileError.message);
              }
            } else {
              alert('회원가입은 성공했지만, 프로필 설정에 오류가 발생했습니다.\n대시보드에서 다시 설정해주세요.');
            }
          }
        } else {
        }
        
        // ⑧ 성공적으로 로그인 완료 - 리디렉션은 App.tsx Router에서 자동 처리됨
      }
    } catch (error) {
      
      // 특정 에러 타입에 따른 처리
      if (error instanceof Error) {
        if (error.message.includes('권한') || error.message.includes('Unauthorized')) {
          alert('로그인 세션이 만료되었습니다. 다시 로그인해주세요.');
          // 인증 오류 시 로그아웃 후 React Router가 자동 리디렉션 처리
          await logOut();
          return;
        } else if (error.message.includes('네트워크') || error.message.includes('Network') || error.message.includes('Failed to fetch')) {
          alert('잠시 네트워크 연결이 불안정합니다.\n몇 초 후에 다시 시도해주세요.');
        } else if (error.message.includes('이미 가입된')) {
          alert('이미 VeriCrew에 가입된 계정입니다.\n로그인 페이지로 이동합니다.');
          // 중복 가입의 경우 로그인 페이지로 이동
          window.location.href = '/';
          return;
        } else {
          alert('로그인 처리 중 오류가 발생했습니다: ' + error.message);
        }
      } else {
        alert('로그인 처리 중 알 수 없는 오류가 발생했습니다.');
      }
    }
  };

  useEffect(() => {

    // 🎯 1단계: Firebase 초기 인증 상태 체크 (페이지 새로고침 대응)
    const checkInitialAuthState = () => {
      
      if (auth.currentUser) {
        setFirebaseUser(auth.currentUser);
      }
      
      setAuthInitialized(true);
    };

    // 🎯 2단계: 리디렉션 결과 처리 (OAuth 후)
    const checkRedirectResult = async () => {
      try {
        
        const result = await handleRedirectResult();
        
        if (result?.user) {
          await processAuthResult(result);
        } else {
        }
      } catch (error) {
        if (error instanceof Error && error.message.includes('취소')) {
        }
      }
    };

    // 인증 성공 처리를 위한 공통 함수
    const processAuthResult = async (result: any) => {
      try {
        if (result?.user) {
          
          // ⑤ localStorage에서 설문 데이터를 다시 읽어온 직후
          const onboardingDataStr = localStorage.getItem('vericrew_onboarding_data');
          
          if (onboardingDataStr) {
            try {
              const onboardingData: OnboardingData = JSON.parse(onboardingDataStr);
              
              const profileData = convertOnboardingToProfile(onboardingData);
              
              // ⑥ 프로필 설정 API 호출 직전
              
              // Firebase 토큰을 가져와서 API 호출에 포함
              const idToken = await result.user.getIdToken();
              
              // 프로필 설정 API 호출 (토큰 포함)
              const apiResponse = await apiRequest('POST', '/api/profile/setup', profileData, {
                'Authorization': `Bearer ${idToken}`
              });
              
              // ⑦ 프로필 설정 API 호출 성공 후
              
              // 온보딩 데이터 삭제
              localStorage.removeItem('vericrew_onboarding_data');
              
              // 삭제 검증
              const deletedCheck = localStorage.getItem('vericrew_onboarding_data');
              
            } catch (profileError) {
              
              // 특정 에러 타입에 따른 처리
              if (profileError instanceof Error) {
                if (profileError.message.includes('권한') || profileError.message.includes('Unauthorized')) {
                  alert('인증 오류가 발생했습니다. 다시 로그인해주세요.');
                  // 인증 오류 시 로그아웃 후 React Router가 자동 리디렉션 처리
                  await logOut();
                  return;
                } else if (profileError.message.includes('네트워크') || profileError.message.includes('Network')) {
                  alert('네트워크 연결에 문제가 있습니다. 잠시 후 다시 시도해주세요.');
                } else {
                  alert('회원가입은 성공했지만, 프로필 설정에 오류가 발생했습니다.\n대시보드에서 다시 설정해주세요.\n\n오류: ' + profileError.message);
                }
              } else {
                alert('회원가입은 성공했지만, 프로필 설정에 오류가 발생했습니다. 대시보드에서 다시 설정해주세요.');
              }
            }
          } else {
          }
          
          // ⑧ 로그인 완료 - App.tsx Router가 자동으로 상태 변화를 감지하여 리디렉션 처리
        }
      } catch (error) {
        
        // Firebase 인증 관련 특정 에러 처리
        if (error instanceof Error) {
          if (error.message.includes('이미 가입된 이메일')) {
            alert(error.message + '\n\n로그인 페이지로 이동합니다.');
            // React Router가 자동으로 로그아웃 상태를 감지하여 리디렉션 처리
          } else if (error.message.includes('네트워크')) {
            alert(error.message);
          } else if (error.message.includes('취소')) {
            // 사용자가 취소한 경우 조용히 처리
          } else {
            alert('로그인 처리 중 오류가 발생했습니다: ' + error.message);
          }
        }
      }
    };

    // 🎯 3단계: Firebase 인증 상태 변화 감지 (핵심!)
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      
      // 🎯 Firebase 사용자 상태 업데이트
      setFirebaseUser(user);
      
      // 🎯 인증 초기화 및 로딩 상태 완료 (중요!)
      setAuthInitialized(true);
      setLoading(false);
      
      // 🎯 상태 로깅
      if (user) {
      } else {
      }
    });

    // 🎯 실행 순서: 초기 상태 체크 → 리디렉션 확인
    checkInitialAuthState();
    checkRedirectResult();

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async () => {
    try {
      const result = await signInWithGoogle();
      
      // 팝업 방식에서는 즉시 결과를 받으므로 여기서 프로필 처리
      if (result?.user) {
        await processAuthResult(result);
      }
      
      return result;
    } catch (error) {
      throw error;
    }
  };

  const loginWithApple = async () => {
    try {
      const result = await signInWithApple();
      
      // 팝업 방식에서는 즉시 결과를 받으므로 여기서 프로필 처리
      if (result?.user) {
        await processAuthResult(result);
      }
      
      return result;
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try {
      
      // 1. Firebase 로그아웃
      await logOut();
      
      // 2. 서버에 로그아웃 요청
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          }
        });
      } catch (serverError) {
      }
      
      // 3. 사용자 상태 초기화
      setFirebaseUser(null);
      
    } catch (error) {
      
      // 오류 발생 시에도 사용자 상태 초기화
      setFirebaseUser(null);
      
      throw error;
    }
  };

  // 에러 처리 로직 추가: userDataError 발생 시 홈페이지로 리디렉션
  useEffect(() => {
    if (userDataError && firebaseUser) {
      console.error('❌ 사용자 데이터 에러 감지:', userDataError);
      
      // 타임아웃 또는 네트워크 에러인 경우 홈페이지로 리디렉션
      if (userDataError instanceof Error) {
        if (userDataError.message.includes('시간이 너무 오래') || 
            userDataError.message.includes('네트워크') ||
            userDataError.message.includes('Failed to fetch')) {
          console.log('🔄 에러로 인한 홈페이지 리디렉션...');
          setTimeout(() => {
            window.location.href = '/';
          }, 3000);
        }
      }
    }
  }, [userDataError, firebaseUser]);

  return {
    user, // 백엔드에서 가져온 사용자 데이터
    firebaseUser, // Firebase 사용자 객체
    loading: loading || !authInitialized, // Firebase 로딩 + 초기화 완료 체크
    userDataLoading, // 백엔드 사용자 데이터 로딩 상태
    authError, // 인증 에러 상태
    isAuthenticated: !!firebaseUser && authInitialized, // Firebase 인증 + 초기화 완료
    isUserDataReady: !!user && authInitialized, // 백엔드 사용자 데이터 + 초기화 완료
    loginWithGoogle: loginWithGoogle, // 기존 함수명 유지
    loginWithApple: loginWithApple, // 기존 함수명 유지
    signInWithGoogle,
    signInWithApple,
    logout,
    processAuthResult,
    refetchUser // 사용자 데이터 다시 가져오기
  };
}