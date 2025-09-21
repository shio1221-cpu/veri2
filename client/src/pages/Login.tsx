import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";

export default function Login() {
  const { loginWithGoogle, loginWithApple } = useAuth();
  const [, setLocation] = useLocation();

  // Set page title
  useEffect(() => {
    document.title = 'VeriCrew 로그인 | 당신의 AI 워크스페이스';
    
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', 'VeriCrew 계정에 로그인하여 당신의 AI 워크스페이스에 접속하세요.');
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = 'VeriCrew 계정에 로그인하여 당신의 AI 워크스페이스에 접속하세요.';
      document.head.appendChild(meta);
    }
  }, []);

  const handleGoogleLogin = async () => {
    console.log('🔵 Google 로그인 시작');
    
    try {
      const result = await loginWithGoogle();
      console.log('🟢 Google 로그인 성공:', result);
      // Firebase onAuthStateChanged에서 자동으로 /app으로 리디렉션됨
    } catch (error) {
      console.error('🔴 Google 로그인 에러:', error);
      
      // 구글 로그인 에러 처리
      if (error instanceof Error) {
        if (error.message.includes('팝업이 차단')) {
          alert('팝업이 차단되었습니다.\n브라우저 설정에서 팝업 차단을 해제해주세요.');
        } else if (error.message.includes('취소')) {
          // 사용자가 취소한 경우 조용히 처리
          console.log('🟡 사용자가 로그인을 취소함');
        } else {
          alert('로그인 중 문제가 발생했습니다.\n' + error.message);
        }
      } else {
        alert('로그인 중 알 수 없는 문제가 발생했습니다.\n잠시 후 다시 시도해주세요.');
      }
    }
  };

  const handleAppleLogin = async () => {
    
    try {
      await loginWithApple();
      // Firebase onAuthStateChanged에서 자동으로 /app으로 리디렉션됨
    } catch (error) {
      // Apple 로그인 에러 처리
      if (error instanceof Error) {
        if (error.message.includes('팝업이 차단')) {
          alert('팝업이 차단되었습니다.\n브라우저 설정에서 팝업 차단을 해제해주세요.');
        } else if (error.message.includes('취소')) {
          // 사용자가 취소한 경우 조용히 처리
        } else {
          alert('로그인 중 문제가 발생했습니다.\n' + error.message);
        }
      } else {
        alert('로그인 중 알 수 없는 문제가 발생했습니다.\n잠시 후 다시 시도해주세요.');
      }
    }
  };

  const handleBackToHome = () => {
    setLocation('/');
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="bg-card/95 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <button 
              onClick={handleBackToHome}
              className="flex items-center space-x-2 text-foreground hover:text-primary transition-colors cursor-pointer"
              data-testid="header-logo"
            >
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">V</span>
              </div>
              <span className="font-bold text-xl hidden sm:block">VeriCrew</span>
            </button>

            {/* Language Selector placeholder */}
            <div className="flex items-center space-x-4">
              <span className="text-sm text-muted-foreground">한국어 (KR)</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-8">
          {/* Title Section */}
          <div className="text-center space-y-4">
            <h1 className="text-2xl font-semibold text-foreground">
              당신의 AI 워크스페이스.
            </h1>
            <p className="text-muted-foreground">
              VeriCrew 계정에 로그인하세요
            </p>
          </div>

          {/* Login Buttons */}
          <div className="space-y-3">
            <Button
              onClick={handleGoogleLogin}
              variant="outline"
              size="lg"
              className="w-full h-12 text-base font-normal justify-start pl-4 border-border hover:bg-muted/50"
              data-testid="login-google"
            >
              <div className="flex items-center justify-center w-6 h-6 bg-white rounded border mr-3 flex-shrink-0">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
              </div>
              Google로 계속하기
            </Button>

            <Button
              onClick={handleAppleLogin}
              variant="outline"
              size="lg"
              className="w-full h-12 text-base font-normal justify-start pl-4 border-border hover:bg-muted/50"
              data-testid="login-apple"
            >
              <div className="flex items-center justify-center w-6 h-6 bg-black rounded mr-3 flex-shrink-0">
                <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                </svg>
              </div>
              Apple로 계속하기
            </Button>
          </div>

          {/* Terms */}
          <div className="text-center">
            <p className="text-xs text-muted-foreground leading-relaxed">
              계속 진행하면 <a href="#" className="text-primary hover:underline">이용 약관</a> 및{' '}
              <a href="#" className="text-primary hover:underline">개인정보처리방침</a>에{' '}
              동의하는 것으로 간주됩니다.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}