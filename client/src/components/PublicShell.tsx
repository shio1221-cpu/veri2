import { Redirect } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { PublicHeader } from "@/components/PublicHeader";

interface PublicShellProps {
  children: React.ReactNode;
}

export function PublicShell({ children }: PublicShellProps) {
  // 모든 인증 로직은 App.tsx에서 중앙 처리
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main>{children}</main>
    </div>
  );
}