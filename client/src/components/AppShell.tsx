interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen">
      {/* 애플리케이션 전용 레이아웃 */}
      <main>{children}</main>
    </div>
  );
}