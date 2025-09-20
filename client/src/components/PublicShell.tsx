import { Redirect } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { PublicHeader } from "@/components/PublicHeader";

interface PublicShellProps {
  children: React.ReactNode;
}

export function PublicShell({ children }: PublicShellProps) {
  const { isAuthenticated, user, isLoading } = useAuth();
  
  // 로딩 중일 때는 스피너 표시
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
        <p className="ml-4 text-lg">Loading...</p>
      </div>
    );
  }
  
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