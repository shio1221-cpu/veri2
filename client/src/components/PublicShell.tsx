import { Redirect } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { PublicHeader } from "@/components/PublicHeader";

interface PublicShellProps {
  children: React.ReactNode;
}

export function PublicShell({ children }: PublicShellProps) {
  const { isAuthenticated, user } = useAuth();
  
  console.log("🏠 PublicShell 렌더링:", { isAuthenticated, user: user ? "존재함" : "null" });
  
  // 로그인한 사용자는 메인 앱으로 리디렉트
  if (isAuthenticated) {
    console.log("🔄 인증된 사용자 리디렉트...");
    if (!user?.profileCompleted) {
      return <Redirect to="/app/onboarding" />;
    }
    return <Redirect to="/app" />;
  }
  
  console.log("✅ PublicShell 정상 렌더링");
  return (
    <div className="min-h-screen" style={{ backgroundColor: '#ffffff' }}>
      <PublicHeader />
      <main>{children}</main>
    </div>
  );
}