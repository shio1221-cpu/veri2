import { Redirect } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { PublicHeader } from "@/components/PublicHeader";

interface PublicShellProps {
  children: React.ReactNode;
}

export function PublicShell({ children }: PublicShellProps) {
  const { isAuthenticated, user } = useAuth();
  
  // 🔥 로딩 로직 제거: App.tsx에서 중앙 처리
  // 로그인한 사용자는 메인 앱으로 리디렉트
  if (isAuthenticated) {
    if (!user?.profileCompleted) {
      return <Redirect to="/app/onboarding" />;
    }
    return <Redirect to="/app" />;
  }
  
  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main>{children}</main>
    </div>
  );
}