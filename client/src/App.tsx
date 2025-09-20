import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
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
// import Community from "@/pages/Community"; // Hidden per PRD v3.0
import CampaignDiscovery from "@/pages/CampaignDiscovery";
import CampaignDetail from "@/pages/CampaignDetail";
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
  const { user, isLoading, isAuthenticated } = useAuth();
  const currentPath = window.location.pathname;
  
  // 🎯 1. loading 상태 → LoadingSpinner 컴포넌트
  if (isLoading) {
    return <LoadingSpinner />;
  }
  
  // 인증 상태 확인 완료 후 적절한 페이지로 라우팅
  if (isAuthenticated && user) {
    // Firebase User 타입에는 profileCompleted가 없으므로 임시로 주석 처리
    // 실제로는 백엔드에서 사용자 정보를 가져와야 함
    // if (!user.profileCompleted && currentPath !== '/app/onboarding') {
    //   return <Redirect to="/app/onboarding" />;
    // }
    
    // 비앱 경로에 있으면 메인 앱으로 리디렉트
    if (!currentPath.startsWith('/app')) {
      return <Redirect to="/app" />;
    }
  } else {
    // 앱 경로에 있으면 랜딩으로 리디렉트
    if (currentPath.startsWith('/app')) {
      return <Redirect to="/" />;
    }
  }
  
  // 🎯 2. loggedIn 상태 → MainDashboard 컴포넌트
  if (isAuthenticated && user) {
    return <MainDashboard />;
  }
  
  // 🎯 3. loggedOut 상태 → LandingPage 컴포넌트  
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
