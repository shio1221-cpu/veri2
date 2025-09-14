import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import AdminTabs from "@/components/AdminTabs";
import { Home, LogOut } from "lucide-react";
import logoImage from "@assets/11_1757763754936.png";

export default function AdminDashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();

  useEffect(() => {
    if (!isLoading && (!user || !user.isAdmin)) {
      toast({
        title: t('msg.accessDenied.title', 'Access Denied'),
        description: t('msg.accessDenied.desc', 'Admin access required. Redirecting...'),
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
      {/* Navigation */}
      <nav className="bg-card border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <img src={logoImage} alt="VeriCrew" className="h-8 cursor-pointer" onClick={() => window.location.href = "/discover"} data-testid="brand-logo" />
              <span className="text-sm text-muted-foreground">Admin Dashboard</span>
            </div>
            <div className="flex items-center space-x-4">
              <button 
                onClick={() => window.location.href = "/"}
                className="text-muted-foreground hover:text-foreground"
                data-testid="button-crew-dashboard"
              >
                <Home className="h-4 w-4 mr-2" />
                Crew View
              </button>
              <button 
                onClick={() => window.location.href = "/api/logout"}
                className="text-muted-foreground hover:text-foreground"
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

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
