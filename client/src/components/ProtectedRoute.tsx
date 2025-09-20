import { Redirect, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  // 모든 인증 로직은 App.tsx에서 중앙 처리
  return <>{children}</>;
}