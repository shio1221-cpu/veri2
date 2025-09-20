import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import LanguageToggle from "@/components/LanguageToggle";
import { queryClient } from "@/lib/queryClient";
import { logOut } from "@/lib/firebase";
import logoImage from "@assets/11_1757763754936.png";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Home, User, Settings, LogOut } from "lucide-react";

export function AppHeader() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  const handleLogout = async () => {
    try {
      console.log('🚀 [LOGOUT] 로그아웃 시작');
      
      // 1. Firebase 로그아웃
      await logOut();
      console.log('✅ [LOGOUT] Firebase 로그아웃 완료');
      
      // 2. 서버에 로그아웃 요청 (POST 방식으로 변경)
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        }
      });
      console.log('✅ [LOGOUT] 서버 로그아웃 완료');
      
      // 3. React Query 캐시 완전 정리
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      queryClient.removeQueries({ queryKey: ["/api/auth/user"] });
      queryClient.clear(); // 모든 캐시 정리
      console.log('✅ [LOGOUT] 캐시 정리 완료');
      
      // 4. React 라우터로 랜딩 페이지 이동
      setLocation("/");
      console.log('✅ [LOGOUT] 랜딩 페이지로 이동 완료');
      
    } catch (error) {
      console.error("❌ [LOGOUT] 로그아웃 오류:", error);
      
      // 오류 발생 시에도 클라이언트 상태 정리
      try {
        await logOut(); // Firebase 로그아웃 재시도
      } catch (firebaseError) {
        console.error("❌ [LOGOUT] Firebase 로그아웃 재시도 실패:", firebaseError);
      }
      
      queryClient.clear();
      setLocation("/");
      console.log('⚠️ [LOGOUT] 오류 발생했지만 클라이언트 정리 및 리디렉션 완료');
    }
  };

  return (
    <header className="bg-card/95 backdrop-blur-md border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <img 
              src={logoImage} 
              alt="VeriCrew" 
              className="h-8 cursor-pointer" 
              onClick={() => setLocation("/app")}
              data-testid="brand-logo" 
            />
            <div className="hidden sm:block">
              <span className="text-sm text-muted-foreground">
                {(t as any)('global.beautyProductPlatform')}
              </span>
            </div>
          </div>
          
          <div className="flex items-center space-x-1 sm:space-x-2 md:space-x-4">
            <LanguageToggle />
            
            {/* 관리자용 대시보드 링크 */}
            {user?.roles?.includes('admin') && (
              <Button
                variant="ghost"
                onClick={() => setLocation("/app/admin")}
                data-testid="button-admin-dashboard"
                className="flex items-center text-sm font-medium hover:bg-muted/50 px-2 sm:px-3 py-2"
              >
                <Settings className="h-4 w-4 mr-1" />
                {(t as any)('nav.admin', 'Admin')}
              </Button>
            )}
            
            {/* 사용자 프로필 드롭다운 */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  className="relative h-8 w-8 rounded-full"
                  data-testid="button-user-menu"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user?.profileImageUrl || ''} alt={`${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.email || ''} />
                    <AvatarFallback>
                      {user?.firstName?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <div className="flex items-center justify-start gap-2 p-2">
                  <div className="flex flex-col space-y-1 leading-none">
                    <p className="font-medium text-sm" data-testid="text-user-name">
                      {`${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.email}
                    </p>
                    <p className="w-[200px] truncate text-xs text-muted-foreground" data-testid="text-user-email">
                      {user?.email}
                    </p>
                  </div>
                </div>
                <DropdownMenuItem onClick={() => setLocation("/app")} data-testid="menu-dashboard">
                  <Home className="mr-2 h-4 w-4" />
                  <span>{(t as any)('nav.dashboard', 'Dashboard')}</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLocation("/app/crew")} data-testid="menu-profile">
                  <User className="mr-2 h-4 w-4" />
                  <span>{(t as any)('nav.profile', 'Profile')}</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout} data-testid="menu-logout">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>{(t as any)('nav.logout', 'Logout')}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}