import { useState, useEffect } from "react";
import { useFirebaseAuth } from "@/hooks/useFirebaseAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useLocation, Link } from "wouter";
import { ArrowLeft, ArrowRight, CheckCircle } from "lucide-react";

// 온보딩 데이터 타입 정의
interface OnboardingData {
  skinType: string;
  skinConcerns: string[];
  interests: string[];
  experience: string;
  age: string;
  location: string;
}

export default function PublicOnboarding() {
  const { loginWithGoogle, loginWithApple } = useFirebaseAuth();
  const [, setLocation] = useLocation();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<OnboardingData>({
    skinType: '',
    skinConcerns: [],
    interests: [],
    experience: '',
    age: '',
    location: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 페이지 타이틀 설정
  useEffect(() => {
    document.title = 'VeriCrew 합류하기 | 당신의 뷰티 여정을 시작하세요';
    
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', '간단한 설문을 통해 당신만의 뷰티 프로필을 완성하고 VeriCrew의 일원이 되어보세요.');
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = '간단한 설문을 통해 당신만의 뷰티 프로필을 완성하고 VeriCrew의 일원이 되어보세요.';
      document.head.appendChild(meta);
    }
  }, []);

  // 로컬스토리지에 임시 저장
  const saveToLocalStorage = (data: OnboardingData) => {
    localStorage.setItem('vericrew_onboarding_data', JSON.stringify(data));
  };

  // 다음 단계로 이동
  const nextStep = () => {
    if (currentStep < 6) {
      saveToLocalStorage(formData);
      setCurrentStep(currentStep + 1);
    }
  };

  // 이전 단계로 이동
  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  // 홈으로 돌아가기
  const handleBackToHome = () => {
    setLocation('/');
  };

  // 설문 완료 및 회원가입
  const handleCompleteOnboarding = async (provider: 'google' | 'apple') => {
    console.log('🚀🚀🚀 [URGENT TEST] 버튼 클릭 확인됨!!! Provider:', provider);
    console.log('🚀🚀🚀 [URGENT TEST] 현재 시간:', new Date().toISOString());
    console.log('🚀🚀🚀 [URGENT TEST] 이 로그가 보이면 버튼 클릭은 정상 작동');
    
    setIsSubmitting(true);
    
    try {
      // ② 설문 데이터가 localStorage에 저장된 직후
      saveToLocalStorage(formData);
      console.log('💾 [STEP 2] 설문 데이터 localStorage 저장 완료:', {
        timestamp: new Date().toISOString(),
        dataKeys: Object.keys(formData),
        formData: formData,
        localStorageKey: 'vericrew_onboarding_data'
      });
      
      // localStorage에 실제로 저장되었는지 즉시 확인
      const savedData = localStorage.getItem('vericrew_onboarding_data');
      console.log('✅ [STEP 2.5] localStorage 저장 검증:', {
        savedSuccessfully: !!savedData,
        savedDataLength: savedData?.length || 0,
        parsedData: savedData ? JSON.parse(savedData) : null
      });
      
      // ③ Firebase 회원가입 함수 호출 직전
      console.log('🔥 [STEP 3] Firebase 회원가입 함수 호출 시작 - Provider:', provider);
      
      // Firebase 회원가입 실행
      if (provider === 'google') {
        console.log('📱 [STEP 3.1] Google 로그인 함수 호출');
        await loginWithGoogle();
      } else {
        console.log('🍎 [STEP 3.2] Apple 로그인 함수 호출');
        await loginWithApple();
      }
      
      // 이 지점은 리디렉션 때문에 실행되지 않을 수 있음
      console.log('⚠️ [STEP 4] Firebase 함수 호출 후 - 이 로그가 보이면 리디렉션이 실패했을 가능성');
      
    } catch (error) {
      console.error('💥 [ERROR] 회원가입 과정에서 오류 발생:', {
        timestamp: new Date().toISOString(),
        provider: provider,
        error: error,
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined
      });
      
      // 사용자에게 명확한 오류 메시지 표시
      alert('죄송합니다. 가입 과정에 오류가 발생했습니다. 잠시 후 다시 시도해주세요.\n\n오류 정보: ' + (error instanceof Error ? error.message : String(error)));
      
      setIsSubmitting(false);
    }
  };

  // 피부 타입 업데이트
  const updateSkinType = (value: string) => {
    setFormData({ ...formData, skinType: value });
  };

  // 피부 고민 업데이트 (다중 선택)
  const updateSkinConcerns = (concern: string, checked: boolean) => {
    if (checked) {
      setFormData({ ...formData, skinConcerns: [...formData.skinConcerns, concern] });
    } else {
      setFormData({ ...formData, skinConcerns: formData.skinConcerns.filter(c => c !== concern) });
    }
  };

  // 관심사 업데이트 (다중 선택)
  const updateInterests = (interest: string, checked: boolean) => {
    if (checked) {
      setFormData({ ...formData, interests: [...formData.interests, interest] });
    } else {
      setFormData({ ...formData, interests: formData.interests.filter(i => i !== interest) });
    }
  };

  // 단일 선택 업데이트
  const updateField = (field: keyof OnboardingData, value: string) => {
    setFormData({ ...formData, [field]: value });
  };

  // 현재 단계가 유효한지 확인
  const isStepValid = () => {
    const valid = (() => {
      switch (currentStep) {
        case 1: return formData.skinType !== '';
        case 2: return formData.skinConcerns.length > 0;
        case 3: return formData.interests.length > 0;
        case 4: return formData.experience !== '';
        case 5: return formData.age !== '';
        case 6: return formData.location !== '';
        default: return false;
      }
    })();
    
    console.log('🔍🔍🔍 [VALIDATION DEBUG] 단계 유효성 검사:', {
      currentStep,
      valid,
      isSubmitting,
      formData: {
        skinType: formData.skinType,
        skinConcerns: formData.skinConcerns,
        interests: formData.interests,
        experience: formData.experience,
        age: formData.age,
        location: formData.location
      },
      buttonDisabled: !valid || isSubmitting
    });
    
    return valid;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card/95 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <button 
              onClick={handleBackToHome}
              className="flex items-center space-x-2 text-foreground hover:text-primary transition-colors"
              data-testid="header-logo"
            >
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">V</span>
              </div>
              <span className="font-bold text-xl">VeriCrew</span>
            </button>

            <div className="flex items-center space-x-4">
              <span className="text-sm text-muted-foreground">단계 {currentStep}/6</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 py-12">
        <div className="max-w-2xl mx-auto px-4">
          {/* Progress Bar */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-muted-foreground">진행률</span>
              <span className="text-sm font-medium text-primary">{Math.round((currentStep / 6) * 100)}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-300"
                style={{ width: `${(currentStep / 6) * 100}%` }}
              />
            </div>
          </div>

          {/* Step Content */}
          <Card className="border-2">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold">
                {currentStep === 1 && "당신의 피부 타입은?"}
                {currentStep === 2 && "현재 피부 고민이 있나요?"}
                {currentStep === 3 && "어떤 제품에 관심이 있나요?"}
                {currentStep === 4 && "뷰티 제품 사용 경험은?"}
                {currentStep === 5 && "연령대를 알려주세요"}
                {currentStep === 6 && "거주 지역을 선택해주세요"}
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-6">
              {/* Step 1: 피부 타입 */}
              {currentStep === 1 && (
                <RadioGroup value={formData.skinType} onValueChange={updateSkinType}>
                  <div className="space-y-3">
                    {['지성', '건성', '복합성', '민감성', '정상'].map((type) => (
                      <div key={type} className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                        <RadioGroupItem value={type} id={type} />
                        <Label htmlFor={type} className="flex-1 cursor-pointer font-medium">{type}</Label>
                      </div>
                    ))}
                  </div>
                </RadioGroup>
              )}

              {/* Step 2: 피부 고민 */}
              {currentStep === 2 && (
                <div className="space-y-3">
                  {['여드름/트러블', '모공 관리', '색소침착/잡티', '주름/탄력', '건조함', '민감함', '특별한 고민 없음'].map((concern) => (
                    <div key={concern} className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                      <Checkbox 
                        id={concern}
                        checked={formData.skinConcerns.includes(concern)}
                        onCheckedChange={(checked) => updateSkinConcerns(concern, checked as boolean)}
                      />
                      <Label htmlFor={concern} className="flex-1 cursor-pointer font-medium">{concern}</Label>
                    </div>
                  ))}
                </div>
              )}

              {/* Step 3: 관심 제품 */}
              {currentStep === 3 && (
                <div className="space-y-3">
                  {['스킨케어', '메이크업', '헤어케어', '바디케어', '향수', '네일', '남성 뷰티'].map((interest) => (
                    <div key={interest} className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                      <Checkbox 
                        id={interest}
                        checked={formData.interests.includes(interest)}
                        onCheckedChange={(checked) => updateInterests(interest, checked as boolean)}
                      />
                      <Label htmlFor={interest} className="flex-1 cursor-pointer font-medium">{interest}</Label>
                    </div>
                  ))}
                </div>
              )}

              {/* Step 4: 사용 경험 */}
              {currentStep === 4 && (
                <RadioGroup value={formData.experience} onValueChange={(value) => updateField('experience', value)}>
                  <div className="space-y-3">
                    {['초보자 (1년 미만)', '일반 사용자 (1-3년)', '숙련자 (3-5년)', '전문가 (5년 이상)', '뷰티 업계 종사자'].map((exp) => (
                      <div key={exp} className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                        <RadioGroupItem value={exp} id={exp} />
                        <Label htmlFor={exp} className="flex-1 cursor-pointer font-medium">{exp}</Label>
                      </div>
                    ))}
                  </div>
                </RadioGroup>
              )}

              {/* Step 5: 연령대 */}
              {currentStep === 5 && (
                <RadioGroup value={formData.age} onValueChange={(value) => updateField('age', value)}>
                  <div className="space-y-3">
                    {['10대', '20대 초반', '20대 후반', '30대 초반', '30대 후반', '40대 이상'].map((age) => (
                      <div key={age} className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                        <RadioGroupItem value={age} id={age} />
                        <Label htmlFor={age} className="flex-1 cursor-pointer font-medium">{age}</Label>
                      </div>
                    ))}
                  </div>
                </RadioGroup>
              )}

              {/* Step 6: 거주 지역 */}
              {currentStep === 6 && (
                <RadioGroup value={formData.location} onValueChange={(value) => updateField('location', value)}>
                  <div className="space-y-3">
                    {['서울', '경기', '인천', '부산', '대구', '광주', '대전', '울산', '기타 지역'].map((location) => (
                      <div key={location} className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                        <RadioGroupItem value={location} id={location} />
                        <Label htmlFor={location} className="flex-1 cursor-pointer font-medium">{location}</Label>
                      </div>
                    ))}
                  </div>
                </RadioGroup>
              )}

              {/* Navigation Buttons */}
              <div className="flex justify-between pt-6">
                {currentStep > 1 && (
                  <Button
                    onClick={prevStep}
                    variant="outline"
                    className="flex items-center"
                    data-testid="button-prev"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    이전
                  </Button>
                )}

                {currentStep < 6 ? (
                  <Button
                    onClick={nextStep}
                    disabled={!isStepValid()}
                    className={`flex items-center ${currentStep === 1 ? 'ml-auto' : ''}`}
                    data-testid="button-next"
                  >
                    다음
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <div className="ml-auto space-y-3">
                    <p className="text-sm text-muted-foreground text-center mb-4">
                      설문이 완료되었습니다! 이제 계정을 만들어 VeriCrew에 합류하세요.
                    </p>
                    
                    <div className="space-y-2">
                      <Button
                        onClick={() => {
                          console.log('🚀🚀🚀 [GOOGLE BUTTON] 클릭 이벤트 시작!');
                          console.log('🚀🚀🚀 [GOOGLE BUTTON] isStepValid:', isStepValid());
                          console.log('🚀🚀🚀 [GOOGLE BUTTON] isSubmitting:', isSubmitting);
                          handleCompleteOnboarding('google');
                        }}
                        disabled={!isStepValid() || isSubmitting}
                        size="lg"
                        className="w-full"
                        data-testid="button-signup-google"
                      >
                        <div className="flex items-center justify-center w-5 h-5 bg-white rounded mr-3">
                          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                          </svg>
                        </div>
                        {isSubmitting ? '가입 중...' : 'Google로 크루 되기'}
                      </Button>

                      <Button
                        onClick={() => {
                          console.log('🚀🚀🚀 [APPLE BUTTON] 클릭 이벤트 시작!');
                          console.log('🚀🚀🚀 [APPLE BUTTON] isStepValid:', isStepValid());
                          console.log('🚀🚀🚀 [APPLE BUTTON] isSubmitting:', isSubmitting);
                          handleCompleteOnboarding('apple');
                        }}
                        disabled={!isStepValid() || isSubmitting}
                        size="lg"
                        variant="outline"
                        className="w-full"
                        data-testid="button-signup-apple"
                      >
                        <div className="flex items-center justify-center w-5 h-5 bg-black rounded mr-3">
                          <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                          </svg>
                        </div>
                        {isSubmitting ? '가입 중...' : 'Apple로 크루 되기'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Footer */}
          <div className="text-center mt-8">
            <p className="text-xs text-muted-foreground">
              계속 진행하면 <Link href="#" className="text-primary hover:underline">이용 약관</Link> 및{' '}
              <Link href="#" className="text-primary hover:underline">개인정보처리방침</Link>에{' '}
              동의하는 것으로 간주됩니다.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}