import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/Landing";
import Onboarding from "@/pages/Onboarding";
import AdminDashboard from "@/pages/AdminDashboard";
import CrewDashboard from "@/pages/CrewDashboard";
import ReviewSystem from "@/pages/ReviewSystem";
import Community from "@/pages/Community";
import GamificationDashboard from "@/pages/GamificationDashboard";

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
              <Route path="/crew" component={CrewDashboard} />
              <Route path="/community" component={Community} />
              <Route path="/rewards" component={GamificationDashboard} />
              <Route path="/review/:assignmentId" component={ReviewSystem} />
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
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
