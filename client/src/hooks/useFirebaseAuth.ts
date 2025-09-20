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

  // Firebase 인증된 사용자가 있을 때 백엔드에서 사용자 데이터 가져오기
  const { data: user, isLoading: userDataLoading, refetch: refetchUser } = useQuery({
    queryKey: ['/api/auth/user'],
    enabled: !!firebaseUser, // Firebase 사용자가 있을 때만 실행
    refetchOnWindowFocus: false,
    retry: false,
  });

  // 인증 성공 처리를 위한 공통 함수
  const processAuthResult = async (result: any) => {
    try {
      if (result?.user) {
        console.log('✅ [STEP 4] Firebase 회원가입 성공:', {
          timestamp: new Date().toISOString(),
          userId: result.user.uid,
          userEmail: result.user.email,
          displayName: result.user.displayName,
          photoURL: result.user.photoURL,
          provider: result.providerId,
          userObject: result.user
        });
        
        // ⑤ localStorage에서 설문 데이터를 다시 읽어온 직후
        const onboardingDataStr = localStorage.getItem('vericrew_onboarding_data');
        console.log('📦 [STEP 5] localStorage에서 온보딩 데이터 읽기 시도:', {
          timestamp: new Date().toISOString(),
          hasData: !!onboardingDataStr,
          dataLength: onboardingDataStr?.length || 0,
          rawData: onboardingDataStr
        });
        
        if (onboardingDataStr) {
          console.log('💡 [STEP 5.1] 온보딩 데이터 발견, 프로필에 병합 시작...');
          try {
            const onboardingData: OnboardingData = JSON.parse(onboardingDataStr);
            console.log('📋 [STEP 5.2] 온보딩 데이터 파싱 성공:', onboardingData);
            
            const profileData = convertOnboardingToProfile(onboardingData);
            console.log('🔄 [STEP 5.3] 온보딩 데이터 → 프로필 데이터 변환 완료:', {
              timestamp: new Date().toISOString(),
              originalData: onboardingData,
              convertedData: profileData
            });
            
            // ⑥ 프로필 설정 API 호출 직전
            console.log('🌐 [STEP 6] 프로필 설정 API 호출 시작:', {
              timestamp: new Date().toISOString(),
              userId: result.user.uid,
              endpoint: '/api/profile/setup',
              dataToSend: profileData
            });
            
            // Firebase 토큰을 가져와서 API 호출에 포함
            const idToken = await result.user.getIdToken();
            console.log('🔑 [STEP 6.1] Firebase ID 토큰 획득 성공');
            
            // 프로필 설정 API 호출 (토큰 포함)
            const apiResponse = await apiRequest('POST', '/api/profile/setup', profileData, {
              'Authorization': `Bearer ${idToken}`
            });
            
            // ⑦ 프로필 설정 API 호출 성공 후
            console.log('✅ [STEP 7] 프로필 설정 API 성공:', {
              timestamp: new Date().toISOString(),
              userId: result.user.uid,
              apiResponse: apiResponse
            });
            
            // 온보딩 데이터 삭제
            localStorage.removeItem('vericrew_onboarding_data');
            console.log('🗑️ [STEP 7.1] 임시 온보딩 데이터 삭제 완료');
            
            // 삭제 확인
            const deletedCheck = localStorage.getItem('vericrew_onboarding_data');
            console.log('🔍 [STEP 7.2] 온보딩 데이터 삭제 검증:', {
              timestamp: new Date().toISOString(),
              deletedSuccessfully: !deletedCheck,
              remainingData: deletedCheck
            });
            
          } catch (profileError) {
            console.error('💥 [ERROR STEP 7] 프로필 병합 과정에서 오류 발생:', {
              timestamp: new Date().toISOString(),
              userId: result.user.uid,
              error: profileError,
              errorMessage: profileError instanceof Error ? profileError.message : String(profileError),
              errorStack: profileError instanceof Error ? profileError.stack : undefined
            });
            
            // 특정 에러 타입에 따른 처리
            if (profileError instanceof Error) {
              if (profileError.message.includes('권한') || profileError.message.includes('Unauthorized')) {
                alert('인증 오류가 발생했습니다. 다시 로그인해주세요.');
                // 인증 오류 시 로그아웃 후 재시도
                await logOut();
                // React Router로 리디렉션 처리됨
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
          console.log('ℹ️ [STEP 5] 온보딩 데이터 없음 - 기존 사용자이거나 직접 로그인한 사용자');
        }
        
        // ⑧ 성공적으로 로그인 완료 - 리디렉션은 App.tsx Router에서 자동 처리됨
        console.log('✅ [STEP 8] 로그인 프로세스 완료:', {
          timestamp: new Date().toISOString(),
          userId: result.user.uid,
          message: 'App.tsx Router가 자동으로 /app으로 리디렉션할 예정'
        });
      }
    } catch (error) {
      console.error('💥 [ERROR] 인증 성공 후 처리 오류:', {
        timestamp: new Date().toISOString(),
        error: error,
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined
      });
      
      // 특정 에러 타입에 따른 처리
      if (error instanceof Error) {
        if (error.message.includes('권한') || error.message.includes('Unauthorized')) {
          alert('인증 오류가 발생했습니다. 다시 로그인해주세요.');
          // 인증 오류 시 로그아웃 후 React Router가 자동 리디렉션 처리
          await logOut();
          return;
        } else if (error.message.includes('네트워크') || error.message.includes('Network')) {
          alert('네트워크 연결에 문제가 있습니다. 잠시 후 다시 시도해주세요.');
        } else {
          alert('회원가입은 성공했지만, 프로필 설정에 오류가 발생했습니다.\n대시보드에서 다시 설정해주세요.\n\n오류: ' + error.message);
        }
      } else {
        alert('회원가입은 성공했지만, 프로필 설정에 오류가 발생했습니다. 대시보드에서 다시 설정해주세요.');
      }
    }
  };

  useEffect(() => {
    // 리디렉션 후 결과 처리
    const checkRedirectResult = async () => {
      try {
        console.log('🔍 [STEP 4] Firebase 리디렉션 결과 확인 시작');
        console.log('🔍 [STEP 4.1] 현재 URL 분석:', {
          href: window.location.href,
          pathname: window.location.pathname,
          search: window.location.search,
          hash: window.location.hash,
          origin: window.location.origin,
          hostname: window.location.hostname
        });
        
        // URL에 Firebase 인증 관련 매개변수가 있는지 확인
        const urlParams = new URLSearchParams(window.location.search);
        const hasAuthParams = {
          state: !!urlParams.get('state'),
          code: !!urlParams.get('code'), 
          authuser: !!urlParams.get('authuser'),
          prompt: !!urlParams.get('prompt'),
          scope: !!urlParams.get('scope')
        };
        
        console.log('🔍 [STEP 4.2] URL 매개변수 분석:', {
          urlParams: Array.from(urlParams.entries()),
          authParams: hasAuthParams,
          isLikelyAuthReturn: Object.values(hasAuthParams).some(Boolean)
        });
        
        const result = await handleRedirectResult();
        
        if (result?.user) {
          await processAuthResult(result);
        } else {
          console.log('ℹ️ [STEP 4] Firebase 리디렉션 결과 없음 - 정상적인 상황 (페이지 새로고침 등)');
        }
      } catch (error) {
        console.error('💥 [ERROR STEP 4] 리디렉션 결과 처리 오류:', {
          timestamp: new Date().toISOString(),
          error: error,
          errorMessage: error instanceof Error ? error.message : String(error),
          errorStack: error instanceof Error ? error.stack : undefined
        });
        
        // Firebase 인증 관련 특정 에러 처리
        if (error instanceof Error) {
          if (error.message.includes('이미 가입된 이메일')) {
            alert(error.message + '\n\n로그인 페이지로 이동합니다.');
            // React Router가 자동으로 로그아웃 상태를 감지하여 리디렉션 처리
          } else if (error.message.includes('네트워크')) {
            alert(error.message);
          } else if (error.message.includes('취소')) {
            // 사용자가 취소한 경우 조용히 처리
            console.log('ℹ️ [INFO] 사용자가 로그인을 취소함');
          } else {
            alert('로그인 처리 중 오류가 발생했습니다: ' + error.message);
          }
        }
      }
    };

    // 인증 성공 처리를 위한 공통 함수
    const processAuthResult = async (result: any) => {
      try {
        if (result?.user) {
          console.log('✅ [STEP 4] Firebase 회원가입 성공:', {
            timestamp: new Date().toISOString(),
            userId: result.user.uid,
            userEmail: result.user.email,
            displayName: result.user.displayName,
            photoURL: result.user.photoURL,
            provider: result.providerId,
            userObject: result.user
          });
          
          // ⑤ localStorage에서 설문 데이터를 다시 읽어온 직후
          const onboardingDataStr = localStorage.getItem('vericrew_onboarding_data');
          console.log('📦 [STEP 5] localStorage에서 온보딩 데이터 읽기 시도:', {
            timestamp: new Date().toISOString(),
            hasData: !!onboardingDataStr,
            dataLength: onboardingDataStr?.length || 0,
            rawData: onboardingDataStr
          });
          
          if (onboardingDataStr) {
            console.log('💡 [STEP 5.1] 온보딩 데이터 발견, 프로필에 병합 시작...');
            try {
              const onboardingData: OnboardingData = JSON.parse(onboardingDataStr);
              console.log('📋 [STEP 5.2] 온보딩 데이터 파싱 성공:', onboardingData);
              
              const profileData = convertOnboardingToProfile(onboardingData);
              console.log('🔄 [STEP 5.3] 온보딩 데이터 → 프로필 데이터 변환 완료:', {
                timestamp: new Date().toISOString(),
                originalData: onboardingData,
                convertedData: profileData
              });
              
              // ⑥ 프로필 설정 API 호출 직전
              console.log('🌐 [STEP 6] 프로필 설정 API 호출 시작:', {
                timestamp: new Date().toISOString(),
                userId: result.user.uid,
                endpoint: '/api/profile/setup',
                dataToSend: profileData
              });
              
              // Firebase 토큰을 가져와서 API 호출에 포함
              const idToken = await result.user.getIdToken();
              console.log('🔑 [STEP 6.1] Firebase ID 토큰 획득 성공');
              
              // 프로필 설정 API 호출 (토큰 포함)
              const apiResponse = await apiRequest('POST', '/api/profile/setup', profileData, {
                'Authorization': `Bearer ${idToken}`
              });
              
              // ⑦ 프로필 설정 API 호출 성공 후
              console.log('✅ [STEP 7] 프로필 설정 API 성공:', {
                timestamp: new Date().toISOString(),
                userId: result.user.uid,
                apiResponse: apiResponse
              });
              
              // 온보딩 데이터 삭제
              localStorage.removeItem('vericrew_onboarding_data');
              console.log('🗑️ [STEP 7.1] 임시 온보딩 데이터 삭제 완료');
              
              // 삭제 검증
              const deletedCheck = localStorage.getItem('vericrew_onboarding_data');
              console.log('✅ [STEP 7.2] 데이터 삭제 검증:', {
                deletedSuccessfully: !deletedCheck,
                remainingData: deletedCheck
              });
              
            } catch (profileError) {
              console.error('💥 [ERROR STEP 7] 프로필 병합 과정에서 오류 발생:', {
                timestamp: new Date().toISOString(),
                userId: result.user.uid,
                error: profileError,
                errorMessage: profileError instanceof Error ? profileError.message : String(profileError),
                errorStack: profileError instanceof Error ? profileError.stack : undefined
              });
              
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
            console.log('ℹ️ [STEP 5] 온보딩 데이터 없음 - 기존 사용자이거나 직접 로그인한 사용자');
          }
          
          // ⑧ 로그인 완료 - App.tsx Router가 자동으로 상태 변화를 감지하여 리디렉션 처리
          console.log('✅ [STEP 8] 로그인 프로세스 완료:', {
            timestamp: new Date().toISOString(),
            userId: result.user.uid,
            message: 'React Router가 자동으로 /app으로 리디렉션 처리'
          });
        }
      } catch (error) {
        console.error('💥 [ERROR STEP 4] 리디렉션 결과 처리 오류:', {
          timestamp: new Date().toISOString(),
          error: error,
          errorMessage: error instanceof Error ? error.message : String(error),
          errorStack: error instanceof Error ? error.stack : undefined
        });
        
        // Firebase 인증 관련 특정 에러 처리
        if (error instanceof Error) {
          if (error.message.includes('이미 가입된 이메일')) {
            alert(error.message + '\n\n로그인 페이지로 이동합니다.');
            // React Router가 자동으로 로그아웃 상태를 감지하여 리디렉션 처리
          } else if (error.message.includes('네트워크')) {
            alert(error.message);
          } else if (error.message.includes('취소')) {
            // 사용자가 취소한 경우 조용히 처리
            console.log('ℹ️ [INFO] 사용자가 로그인을 취소함');
          } else {
            alert('로그인 처리 중 오류가 발생했습니다: ' + error.message);
          }
        }
      }
    };

    // 🎯 Firebase 인증 상태 변화 감지 (핵심!)
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log('🔄 [FIREBASE] Auth 상태 변화 감지:', {
        timestamp: new Date().toISOString(),
        hasUser: !!user,
        userId: user?.uid,
        userEmail: user?.email,
        displayName: user?.displayName,
        isAnonymous: user?.isAnonymous,
        currentURL: window.location.href,
        previousFirebaseUser: firebaseUser?.uid,
        stateChange: 'onAuthStateChanged 트리거됨'
      });
      
      // 🎯 Firebase 사용자 상태 즉시 업데이트
      setFirebaseUser(user);
      
      // 🎯 Firebase 로딩 상태 해제 (중요!)
      setLoading(false);
      
      // 🎯 로그인 사용자 → 백엔드 사용자 데이터 로딩
      if (user) {
        console.log('✅ [AUTH STATE] 로그인 사용자 감지 - 백엔드 데이터 로딩 시작');
        await fetchUserDataFromBackend(user);
      } else {
        console.log('ℹ️ [AUTH STATE] 로그아웃 상태 감지 - 사용자 데이터 초기화');
        setUserDataLoading(false);
        setUserData(null);
      }
    });

    // 🎯 백엔드에서 사용자 데이터 로딩하는 함수
    const fetchUserDataFromBackend = async (firebaseUser: any) => {
      try {
        setUserDataLoading(true);
        console.log('📊 [USER DATA] 백엔드에서 사용자 데이터 로딩 시작:', firebaseUser.uid);
        
        // Firebase 토큰 가져오기
        const token = await firebaseUser.getIdToken();
        console.log('🔑 [USER DATA] Firebase 토큰 획득 완료');
        
        // 백엔드에 사용자 데이터 요청
        const response = await fetch('/api/auth/user', {
          method: 'GET',
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (response.ok) {
          const userData = await response.json();
          setUserData(userData);
          console.log('✅ [USER DATA] 백엔드 사용자 데이터 로딩 완료:', {
            userId: userData.id,
            hasProfile: !!userData.skinType
          });
        } else {
          console.warn('⚠️ [USER DATA] 백엔드 사용자 데이터 로딩 실패:', response.status);
          setUserData(null);
        }
      } catch (error) {
        console.error('💥 [USER DATA ERROR] 백엔드 데이터 로딩 오류:', error);
        setUserData(null);
      } finally {
        setUserDataLoading(false);
        console.log('🏁 [USER DATA] 사용자 데이터 로딩 프로세스 완료');
      }
    };

    // 페이지 로드 시 리디렉션 결과 확인
    checkRedirectResult();

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async () => {
    try {
      console.log('📱 [STEP 3.1] Google signInWithPopup 호출 시작');
      const result = await signInWithGoogle();
      console.log('✅ [STEP 3.1.1] Google signInWithPopup 성공 - 즉시 프로필 처리 시작');
      
      // 팝업 방식에서는 즉시 결과를 받으므로 여기서 프로필 처리
      if (result?.user) {
        await processAuthResult(result);
      }
      
      return result;
    } catch (error) {
      console.error('💥 [ERROR STEP 3.1] Google 로그인 오류:', {
        timestamp: new Date().toISOString(),
        error: error,
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined
      });
      throw error;
    }
  };

  const loginWithApple = async () => {
    try {
      console.log('🍎 [STEP 3.2] Apple signInWithPopup 호출 시작');
      const result = await signInWithApple();
      console.log('✅ [STEP 3.2.1] Apple signInWithPopup 성공 - 즉시 프로필 처리 시작');
      
      // 팝업 방식에서는 즉시 결과를 받으므로 여기서 프로필 처리
      if (result?.user) {
        await processAuthResult(result);
      }
      
      return result;
    } catch (error) {
      console.error('💥 [ERROR STEP 3.2] Apple 로그인 오류:', {
        timestamp: new Date().toISOString(),
        error: error,
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined
      });
      throw error;
    }
  };

  const logout = async () => {
    try {
      console.log('🚀 [LOGOUT] 로그아웃 시작');
      
      // 1. Firebase 로그아웃
      await logOut();
      console.log('✅ [LOGOUT] Firebase 로그아웃 완료');
      
      // 2. 서버에 로그아웃 요청
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          }
        });
        console.log('✅ [LOGOUT] 서버 로그아웃 완료');
      } catch (serverError) {
        console.warn('⚠️ [LOGOUT] 서버 로그아웃 실패, 계속 진행:', serverError);
      }
      
      // 3. 사용자 상태 초기화
      setFirebaseUser(null);
      console.log('✅ [LOGOUT] 사용자 상태 초기화 완료');
      
    } catch (error) {
      console.error('❌ [LOGOUT] Firebase 로그아웃 오류:', error);
      
      // 오류 발생 시에도 사용자 상태 초기화
      setFirebaseUser(null);
      console.log('⚠️ [LOGOUT] 오류 발생했지만 사용자 상태 초기화 완료');
      
      throw error;
    }
  };

  return {
    user, // 백엔드에서 가져온 사용자 데이터
    firebaseUser, // Firebase 사용자 객체
    loading, // Firebase 로딩만 체크 (사용자 데이터 로딩은 별도 처리)
    userDataLoading, // 백엔드 사용자 데이터 로딩 상태
    isAuthenticated: !!firebaseUser, // Firebase 인증만으로 판단 (빠른 리디렉션)
    isUserDataReady: !!user, // 백엔드 사용자 데이터 준비 여부
    signInWithGoogle,
    signInWithApple,
    logout,
    processAuthResult,
    refetchUser // 사용자 데이터 다시 가져오기
  };
}