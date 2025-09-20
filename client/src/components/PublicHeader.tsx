import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";
import { useLocation } from "wouter";
import LanguageToggle from "@/components/LanguageToggle";
import logoImage from "@assets/11_1757763754936.png";

export function PublicHeader() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();

  const handleLogin = async () => {
    try {
      const { useFirebaseAuth } = await import('@/hooks/useFirebaseAuth');
      const { login } = useFirebaseAuth();
      await login();
      // After successful login, redirect to app
      setLocation('/app');
    } catch (error) {
      console.error('로그인 오류:', error);
    }
  };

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
            <Button 
              onClick={handleLogin}
              className="bg-primary text-primary-foreground hover:opacity-90 text-sm font-medium px-3 py-2 flex-shrink-0"
              data-testid="button-login"
            >
              {(t as any)('nav.login', 'Sign In')}
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}