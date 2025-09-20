import { Redirect, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, isAuthenticated } = useAuth();
  const [location] = useLocation();
  
  // 🔥 로딩 로직 제거: App.tsx에서 중앙 처리
  
  if (!isAuthenticated) {
    return <Redirect to="/" />;
  }
  
  // Profile incomplete → onboarding (but allow onboarding page to render)
  if (!user?.profileCompleted && location !== '/app/onboarding') {
    return <Redirect to="/app/onboarding" />;
  }
  
  return <>{children}</>;
}