import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
import { useEffect } from "react";
import { AppHeader } from "@/components/AppHeader";
import { PublicHeader } from "@/components/PublicHeader";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/Landing";
import About from "@/pages/About";
import Login from "@/pages/Login";
import PublicOnboarding from "@/pages/PublicOnboarding";
import Onboarding from "@/pages/Onboarding";
import QRCodeOnboarding from "@/pages/QRCodeOnboarding";
import AdminDashboard from "@/pages/AdminDashboard";
import CampaignDashboard from "@/pages/CampaignDashboard";
import CrewDashboard from "@/pages/CrewDashboard";
import ReviewSystem from "@/pages/ReviewSystem";
import SkinQuiz from "@/pages/SkinQuiz";
// import Community from "@/pages/Community"; // Hidden per PRD v3.0
import CampaignDiscovery from "@/pages/CampaignDiscovery";
import CampaignDetail from "@/pages/CampaignDetail";
import InvitationPage from "@/pages/InvitationPage";
import { LocalizationTest } from "@/pages/LocalizationTest";

// 🎯 LoadingSpinner 컴포넌트
function LoadingSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center space-y-6">
        <div className="animate-spin rounded-full h-20 w-20 border-4 border-primary border-t-transparent"></div>
        <div className="text-center">
          <p className="text-xl font-medium text-foreground mb-2">사용자 정보를 확인 중입니다...</p>
          <p className="text-sm text-muted-foreground">잠시만 기다려주세요</p>
        </div>
      </div>
    </div>
  );
}

// 🎯 React 지휘자: 모든 인증 상태를 중앙 관리
function Router() {
  const { user, isLoading, userDataLoading, isAuthenticated, isUserDataReady } = useAuth();
  const [location, setLocation] = useLocation();
  const currentPath = location;
  
  // 🔧 디버깅: Router 상태 로깅
  console.log('🎯 [ROUTER DEBUG] 상태 확인:', {
    timestamp: new Date().toISOString(),
    currentPath,
    user: !!user,
    isLoading,
    userDataLoading,
    isAuthenticated,
    isUserDataReady,
    userId: (user as any)?.id || 'none'
  });

  // 🔧 리디렉션 로직을 useEffect로 이동 (React Warning 방지)
  useEffect(() => {
    if (isAuthenticated && isUserDataReady && !currentPath.startsWith('/app')) {
      console.log('🔧 [ROUTER] 비앱 경로에서 /app으로 리디렉트 - useEffect');
      setLocation('/app');
    } else if (!isAuthenticated && currentPath.startsWith('/app')) {
      console.log('🔧 [ROUTER] 앱 경로에서 랜딩으로 리디렉트 - useEffect');
      setLocation('/');
    }
  }, [isAuthenticated, isUserDataReady, currentPath, setLocation]);
  
  // 🎯 1. Firebase 로딩 상태 → LoadingSpinner 컴포넌트
  if (isLoading) {
    console.log('🔧 [ROUTER] LoadingSpinner 표시 (isLoading=true)');
    return <LoadingSpinner />;
  }
  
  // 🎯 2. 인증된 사용자 처리
  if (isAuthenticated) {
    console.log('🔧 [ROUTER] 인증된 사용자 분기 진입');
    
    // 사용자 데이터 로딩 중이면 LoadingSpinner 표시
    if (userDataLoading) {
      console.log('🔧 [ROUTER] 사용자 데이터 로딩 중 - LoadingSpinner 표시');
      return <LoadingSpinner />;
    }
    
    // 사용자 데이터가 준비되면 MainDashboard 표시
    if (isUserDataReady) {
      console.log('🔧 [ROUTER] MainDashboard 표시');
      return <MainDashboard />;
    }
    
    // 사용자 데이터 로딩 완료됐는데 데이터가 없으면 로딩 표시
    console.log('🔧 [ROUTER] 사용자 데이터 없음 - LoadingSpinner 표시');
    return <LoadingSpinner />;
  } else {
    console.log('🔧 [ROUTER] 비인증 사용자 분기 진입');
  }
  
  // 🎯 3. loggedOut 상태 → LandingPage 컴포넌트  
  console.log('🔧 [ROUTER] LandingPage 표시');
  return <LandingPage />;
}

// 🎯 MainDashboard 컴포넌트 - 로그인 사용자용
function MainDashboard() {
  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main>
        <Switch>
          <Route path="/app">
            <CrewDashboard />
          </Route>
          <Route path="/app/onboarding">
            <Onboarding />
          </Route>
          <Route path="/app/admin">
            <AdminDashboard />
          </Route>
          <Route path="/app/admin/campaigns">
            <CampaignDashboard />
          </Route>
          <Route path="/app/crew">
            <CrewDashboard />
          </Route>
          <Route path="/app/review/:assignmentId">
            <ReviewSystem />
          </Route>
          <Route path="/app/skin-quiz">
            <SkinQuiz />
          </Route>
          <Route path="/app/localization-test">
            <LocalizationTest />
          </Route>
          <Route component={NotFound} />
        </Switch>
      </main>
    </div>
  );
}

// 🎯 LandingPage 컴포넌트 - 비로그인 사용자용
function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* 헤더 제거: 각 페이지가 자체 PublicShell에서 헤더 관리 */}
      <main>
        <Switch>
          <Route path="/">
            <Landing />
          </Route>
          <Route path="/login">
            <Login />
          </Route>
          <Route path="/onboarding">
            <PublicOnboarding />
          </Route>
          <Route path="/about">
            <About />
          </Route>
          <Route path="/discover">
            <CampaignDiscovery />
          </Route>
          <Route path="/campaigns/:id">
            <CampaignDetail />
          </Route>
          <Route path="/invitations/:invitationId">
            <InvitationPage />
          </Route>
          <Route path="/qr/:code" component={QRCodeOnboarding} />
          <Route component={NotFound} />
        </Switch>
      </main>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
