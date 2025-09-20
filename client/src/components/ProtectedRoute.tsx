import { Redirect, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  // 🚨 사용자 제안 로직: 모든 인증 및 리디렉트 로직을 App.tsx에서 중앙 처리
  // ProtectedRoute는 단순히 children을 렌더링만 함
  console.log("✅ ProtectedRoute: 중앙 처리된 인증 상태로 렌더링");
  return <>{children}</>;
}