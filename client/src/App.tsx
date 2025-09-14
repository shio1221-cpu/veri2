import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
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
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <Switch>
      {/* Public pages available to everyone */}
      <Route path="/about" component={About} />
      <Route path="/discover" component={CampaignDiscovery} />
      <Route path="/campaigns/:id" component={CampaignDetail} />
      <Route path="/qr/:code" component={QRCodeOnboarding} />
      
      {!isAuthenticated ? (
        <>
          <Route path="/" component={Landing} />
          <Route>{() => <Redirect to="/" />}</Route>
        </>
      ) : (
        <>
          {!user?.profileCompleted ? (
            <Route path="/" component={Onboarding} />
          ) : (
            <>
              <Route path="/" component={CrewDashboard} />
              <Route path="/onboarding" component={Onboarding} />
              <Route path="/admin" component={AdminDashboard} />
              <Route path="/admin/campaigns" component={CampaignDashboard} />
              <Route path="/crew" component={CrewDashboard} />
              {/* <Route path="/community" component={Community} /> */} {/* Hidden per PRD v3.0 */}
              <Route path="/review/:assignmentId" component={ReviewSystem} />
              <Route path="/localization-test" component={LocalizationTest} />
            </>
          )}
        </>
      )}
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
