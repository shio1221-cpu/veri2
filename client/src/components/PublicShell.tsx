import { Redirect } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { PublicHeader } from "@/components/PublicHeader";

interface PublicShellProps {
  children: React.ReactNode;
}

export function PublicShell({ children }: PublicShellProps) {
  // 🚨 사용자 제안 로직: 모든 인증 및 리디렉트 로직을 App.tsx에서 중앙 처리
  // PublicShell은 단순히 공개 페이지 레이아웃만 제공
  console.log("✅ PublicShell: 중앙 처리된 인증 상태로 렌더링");
  return (
    <div className="min-h-screen" style={{ backgroundColor: '#ffffff' }}>
      <PublicHeader />
      <main>{children}</main>
    </div>
  );
}