import { useState, useEffect } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth, signInWithGoogle, signInWithApple, handleRedirectResult, logOut } from '@/lib/firebase';
import { apiRequest } from '@/lib/queryClient';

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
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 리디렉션 후 결과 처리
    const checkRedirectResult = async () => {
      try {
        const result = await handleRedirectResult();
        if (result?.user) {
          console.log('리디렉션 로그인 성공:', result.user);
          
          // 온보딩 데이터가 있는지 확인
          const onboardingDataStr = localStorage.getItem('vericrew_onboarding_data');
          if (onboardingDataStr) {
            console.log('온보딩 데이터 발견, 프로필에 병합 시작...');
            try {
              const onboardingData: OnboardingData = JSON.parse(onboardingDataStr);
              const profileData = convertOnboardingToProfile(onboardingData);
              
              console.log('변환된 프로필 데이터:', profileData);
              
              // 프로필 설정 API 호출
              await apiRequest('POST', '/api/profile/setup', profileData);
              console.log('프로필 병합 성공!');
              
              // 온보딩 데이터 삭제
              localStorage.removeItem('vericrew_onboarding_data');
              console.log('임시 온보딩 데이터 삭제 완료');
              
            } catch (profileError) {
              console.error('프로필 병합 오류:', profileError);
              // 오류가 발생해도 로그인은 계속 진행
            }
          }
          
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