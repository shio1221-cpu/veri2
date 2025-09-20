import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";
import { useLocation } from "wouter";
import LanguageToggle from "@/components/LanguageToggle";
import logoImage from "@assets/11_1757763754936.png";
import { useFirebaseAuth } from "@/hooks/useFirebaseAuth";
import { useState, useRef, useEffect } from "react";

export function PublicHeader() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const { loginWithGoogle, loginWithApple } = useFirebaseAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 외부 클릭 시 드롭다운 닫기
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleGoogleLogin = async () => {
    setIsDropdownOpen(false);
    try {
      await loginWithGoogle();
      // 리디렉션 방식이므로 여기서는 페이지가 이동됨
    } catch (error) {
      console.error('Google 로그인 오류:', error);
    }
  };

  const handleAppleLogin = async () => {
    setIsDropdownOpen(false);
    try {
      await loginWithApple();
      // 리디렉션 방식이므로 여기서는 페이지가 이동됨
    } catch (error) {
      console.error('Apple 로그인 오류:', error);
    }
  };

  // 외부에서 드롭다운을 열 수 있는 함수 (전역으로 노출)
  useEffect(() => {
    (window as any).openLoginDropdown = () => setIsDropdownOpen(true);
    return () => {
      delete (window as any).openLoginDropdown;
    };
  }, []);

  return (
    <header className="bg-card/95 backdrop-blur-md border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <img src={logoImage} alt="VeriCrew" className="h-8" data-testid="brand-logo" />
            <div className="hidden sm:block">
              <span className="text-sm text-muted-foreground">{(t as any)('global.beautyProductPlatform')}</span>
            </div>
          </div>
          <div className="flex items-center space-x-1 sm:space-x-2 md:space-x-4">
            <LanguageToggle />
            <Button
              variant="ghost"
              onClick={() => setLocation("/about")}
              data-testid="button-about"
              className="flex items-center text-sm font-medium hover:bg-muted/50 px-2 sm:px-3 py-2"
            >
              {(t as any)('nav.about', 'About')}
            </Button>
            <Button
              variant="ghost"
              onClick={() => setLocation("/discover")}
              className="hidden md:inline-flex text-sm font-medium hover:bg-muted/50 px-2 sm:px-3 py-2"
              data-testid="button-view-campaigns"
            >
              {(t as any)('nav.discover', 'View Campaigns')}
            </Button>
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="text-sm font-medium text-foreground hover:text-primary transition-colors cursor-pointer px-3 py-2 rounded-md hover:bg-muted/50"
                data-testid="button-login-dropdown"
              >
                로그인
              </button>

              {/* 드롭다운 메뉴 */}
              {isDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-card border border-border rounded-lg shadow-lg z-50 overflow-hidden">
                  <div className="py-2">
                    <button
                      onClick={handleGoogleLogin}
                      className="w-full flex items-center px-4 py-3 text-left hover:bg-muted/50 transition-colors group"
                      data-testid="dropdown-google-login"
                    >
                      <div className="flex items-center justify-center w-8 h-8 bg-white rounded border mr-3 flex-shrink-0">
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                        </svg>
                      </div>
                      <span className="text-sm font-medium text-foreground group-hover:text-primary">Google로 계속하기</span>
                    </button>
                    
                    <button
                      onClick={handleAppleLogin}
                      className="w-full flex items-center px-4 py-3 text-left hover:bg-muted/50 transition-colors group"
                      data-testid="dropdown-apple-login"
                    >
                      <div className="flex items-center justify-center w-8 h-8 bg-black rounded mr-3 flex-shrink-0">
                        <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                        </svg>
                      </div>
                      <span className="text-sm font-medium text-foreground group-hover:text-primary">Apple로 계속하기</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}