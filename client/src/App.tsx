import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PublicShell } from "@/components/PublicShell";
import { AppShell } from "@/components/AppShell";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/Landing";
import About from "@/pages/About";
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

function Router() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const currentPath = window.location.pathname;
  
  // 🚨 사용자 제안 로직: 1단계 - 로딩 화면 먼저 보여주기
  if (isLoading) {
    console.log("✅ [1단계] 로딩 화면 표시 중...");
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#f8f9fa' }}>
        <div className="flex flex-col items-center space-y-6">
          <div className="animate-spin rounded-full h-20 w-20 border-4 border-blue-500 border-t-transparent"></div>
          <div className="text-center">
            <p className="text-xl font-medium text-gray-900 mb-2">사용자 정보를 확인 중입니다...</p>
            <p className="text-sm text-gray-600">잠시만 기다려주세요</p>
          </div>
        </div>
      </div>
    );
  }
  
  // 🚨 사용자 제안 로직: 2단계 - 인증 상태 확인 완료
  console.log("✅ [2단계] 인증 상태 확인 완료:", { 
    isAuthenticated, 
    user: user ? "존재함" : "null", 
    currentPath 
  });
  
  // 🚨 사용자 제안 로직: 3단계 - 확인 후 정확한 페이지로 한 번만 이동
  if (isAuthenticated && user) {
    console.log("✅ [3단계] 로그인된 사용자 → 메인 애플리케이션으로 이동");
    
    // 프로필 미완성인 경우 온보딩으로
    if (!user.profileCompleted && currentPath !== '/app/onboarding') {
      console.log("🔄 프로필 미완성 → 온보딩으로 리디렉트");
      return <Redirect to="/app/onboarding" />;
    }
    
    // 이미 올바른 앱 경로에 있으면 그대로 진행
    if (currentPath.startsWith('/app')) {
      console.log("✅ 이미 올바른 앱 경로에 있음");
    } else {
      console.log("🔄 메인 앱으로 리디렉트");
      return <Redirect to="/app" />;
    }
  } else {
    console.log("✅ [3단계] 비로그인 사용자 → 랜딩 페이지로 이동");
    
    // 앱 경로에 있으면 랜딩으로 리디렉트
    if (currentPath.startsWith('/app')) {
      console.log("🔄 비인증 사용자가 앱 경로에 있음 → 랜딩으로 리디렉트");
      return <Redirect to="/" />;
    }
  }
  
  return (
    <Switch>
      {/* App Shell - 로그인 사용자 전용 (우선순위 보장) */}
      <Route path="/app" nest>
        <ProtectedRoute>
          <AppShell>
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
          </AppShell>
        </ProtectedRoute>
      </Route>
      
      {/* Public Shell - 비로그인 사용자 전용 */}
      <Route path="/" nest>
        <PublicShell>
          <Route path="/">
            <Landing />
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
        </PublicShell>
      </Route>
      
      {/* QR Code - 특별 처리 */}
      <Route path="/qr/:code" component={QRCodeOnboarding} />
      
      {/* 404 */}
      <Route component={NotFound} />
    </Switch>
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
