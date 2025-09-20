import { Switch, Route } from "wouter";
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
  const { isLoading } = useAuth();
  
  // 🚨 사용자 요청: 인증 상태 확인 중 로딩 화면 먼저 표시
  // "Firebase 문지기"의 확인을 기다리는 동안 로딩 화면 표시
  if (isLoading) {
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
