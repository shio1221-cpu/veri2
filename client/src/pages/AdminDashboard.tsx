import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import AdminTabs from "@/components/AdminTabs";
// 🚨 사용자 제안: 임포트 정리 - 중복 헤더 제거로 인한 불필요한 임포트

export default function AdminDashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();

  useEffect(() => {
    if (!isLoading && (!user || !user.isAdmin)) {
      toast({
        title: (t as any)('msg.accessDenied.title', 'Access Denied'),
        description: (t as any)('msg.accessDenied.desc', 'Admin access required. Redirecting...'),
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 1500);
    }
  }, [user, isLoading, toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user?.isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">Access Denied</h1>
          <p className="text-muted-foreground">Admin access required</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* 🚨 사용자 제안: 중복 헤더 제거 - AppShell에서 통합 헤더 제공 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-page-title">
            Admin Dashboard
          </h1>
          <p className="text-muted-foreground" data-testid="text-page-description">
            Manage crew members, products, and campaign assignments
          </p>
        </div>

        <AdminTabs data-testid="admin-tabs" />
      </div>
    </div>
  );
}
