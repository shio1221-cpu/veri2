import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/lib/i18n";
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
import { AuthDebugger } from "@/components/AuthDebugger";

function Router() {
  return (
    <Switch>
      {/* 🚨 임시: 인증 디버거 (라우팅 로직 격리 테스트) */}
      <Route path="/auth-debug">
        <AuthDebugger />
      </Route>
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
