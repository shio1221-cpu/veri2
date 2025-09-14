import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { isUnauthorizedError } from "@/lib/authUtils";
import LanguageToggle from "@/components/LanguageToggle";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest } from "@/lib/queryClient";
import ShippingModal from "@/components/ShippingModal";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { profileSetupSchema, type ProfileSetup } from "@shared/schema";
import logoImage from "@assets/11_1757763754936.png";

export default function CrewDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [showShippingModal, setShowShippingModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<any>(null);
  const [showEditProfile, setShowEditProfile] = useState(false);
  
  const form = useForm<ProfileSetup>({
    resolver: zodResolver(profileSetupSchema),
    defaultValues: {
      skinType: user?.skinType || "normal",
      skinConcerns: user?.skinConcerns || [],
      birthYear: user?.birthYear || undefined,
      birthMonth: user?.birthMonth || undefined,
      country: user?.country || "",
      state: user?.state || "",
      city: user?.city || "",
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileSetup) => {
      const response = await fetch("/api/profile/setup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update profile");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: t('msg.profileUpdated', 'Profile Updated'),
        description: t('msg.profileUpdated', 'Your profile has been updated successfully!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setShowEditProfile(false);
    },
    onError: (error: any) => {
      toast({
        title: t('msg.profileUpdateFailed', 'Update Failed'), 
        description: error.message || t('msg.profileUpdateFailed', 'Failed to update profile'),
        variant: "destructive",
      });
    },
  });

  const { data: campaigns, isLoading } = useQuery({
    queryKey: ["/api/crew/campaigns"],
    retry: false,
  });

  const handleShippingConfirm = (assignmentId: string) => {
    setSelectedAssignment(assignmentId);
    setShowShippingModal(true);
  };

  const handleReviewSubmit = (assignmentId: string) => {
    setLocation(`/review/${assignmentId}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <nav className="bg-card border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/">
              <img src={logoImage} alt="VeriCrew" className="h-8 cursor-pointer" />
            </Link>
            <Skeleton className="h-8 w-24" />
          </div>
        </nav>
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Skeleton className="h-8 w-64 mb-4" />
          <Skeleton className="h-32 w-full mb-8" />
          <div className="space-y-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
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
              <Link href="/">
                <img src={logoImage} alt="VeriCrew" className="h-8 cursor-pointer" data-testid="brand-logo" />
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <LanguageToggle />
              {/* Hidden per PRD v3.0
              <Button 
                variant="outline"
                onClick={() => setLocation("/community")}
                data-testid="button-community"
              >
                <i className="fas fa-users mr-2"></i>
                {t('nav.community', 'Community')}
              </Button>
              */}
              <Button 
                variant="outline"
                onClick={() => setLocation("/rewards")}
                data-testid="button-rewards"
              >
                <i className="fas fa-trophy mr-2"></i>
                {t('nav.rewards', 'Rewards')}
              </Button>
              <Button 
                variant="outline" 
                onClick={async () => {
                  try {
                    await fetch("/api/logout", { 
                      method: "POST",
                      credentials: "include" 
                    });
                  } catch (error) {
                    console.log("Logout failed, redirecting anyway");
                  }
                  window.location.href = "/";
                }}
                data-testid="button-home"
              >
                <i className="fas fa-home mr-2"></i>
                {t('nav.home', 'Home')}
              </Button>
              {user?.isAdmin && (
                <Button 
                  variant="ghost" 
                  onClick={() => setLocation("/admin")}
                  data-testid="button-admin-dashboard"
                >
                  <i className="fas fa-cog mr-2"></i>
                  {t('nav.admin', 'Admin')}
                </Button>
              )}
              <Button 
                variant="ghost"
                onClick={() => {
                  // Redirect to logout endpoint (it handles the redirect)
                  window.location.href = "/api/logout";
                }}
                data-testid="button-logout"
              >
                <i className="fas fa-sign-out-alt mr-2"></i>
                {t('nav.logout', 'Logout')}
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-page-title">
            {t('crew.title', 'My Dashboard')}
          </h1>
          <p className="text-muted-foreground" data-testid="text-page-description">
            {t('crew.subtitle', 'Track your campaigns and submit reviews')}
          </p>
        </div>

        {/* Profile Summary Card */}
        <div className="bg-gradient-to-r from-primary/10 to-accent/10 rounded-lg p-6 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center mr-6">
                <span className="text-xl font-bold text-primary" data-testid="text-user-initials">
                  {user?.firstName?.[0]}{user?.lastName?.[0]}
                </span>
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-semibold text-foreground mb-1" data-testid="text-user-name">
                  {user?.firstName} {user?.lastName}
                </h2>
                <p className="text-muted-foreground mb-2" data-testid="text-user-location">
                  <i className="fas fa-map-marker-alt mr-2"></i>
                  {user?.city}, {user?.state}{user?.country && `, ${user?.country}`}
                </p>
                <div className="flex items-center space-x-4 text-sm">
                  <span className="inline-flex items-center px-2 py-1 rounded-full bg-accent/20 text-accent" data-testid="text-skin-type">
                    <i className="fas fa-leaf mr-1"></i>{user?.skinType} Skin
                  </span>
                  {user?.skinConcerns && user?.skinConcerns.length > 0 && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full bg-secondary/20 text-secondary" data-testid="text-skin-concerns">
                      <i className="fas fa-star mr-1"></i>{user?.skinConcerns.length} Concerns
                    </span>
                  )}
                </div>
              </div>
            </div>
            <Dialog open={showEditProfile} onOpenChange={setShowEditProfile}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" data-testid="button-edit-profile">
                  <i className="fas fa-edit mr-2"></i>
                  Edit Profile
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Edit Your Profile</DialogTitle>
                  <p className="text-sm text-muted-foreground">
                    <i className="fas fa-exclamation-triangle text-amber-500 mr-2"></i>
                    Please ensure your address is accurate - we'll ship product samples to this address!
                  </p>
                </DialogHeader>
                <form onSubmit={form.handleSubmit((data) => updateProfileMutation.mutate(data))} className="space-y-6 mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="country">Country *</Label>
                      <Input
                        id="country"
                        placeholder="South Korea, United States, Brazil..."
                        {...form.register("country")}
                        className={form.formState.errors.country ? "border-destructive" : ""}
                      />
                      {form.formState.errors.country && (
                        <p className="text-sm text-destructive mt-1">{form.formState.errors.country.message}</p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="state">Region / State / Province</Label>
                      <Input
                        id="state"
                        placeholder="Gyeonggi-do, California, São Paulo..."
                        {...form.register("state")}
                      />
                    </div>
                    <div>
                      <Label htmlFor="city">City *</Label>
                      <Input
                        id="city"
                        placeholder="Seoul, Los Angeles, São Paulo..."
                        {...form.register("city")}
                        className={form.formState.errors.city ? "border-destructive" : ""}
                      />
                      {form.formState.errors.city && (
                        <p className="text-sm text-destructive mt-1">{form.formState.errors.city.message}</p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="skinType">Skin Type</Label>
                      <select 
                        id="skinType"
                        {...form.register("skinType")}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      >
                        <option value="dry">Dry</option>
                        <option value="oily">Oily</option>
                        <option value="combination">Combination</option>
                        <option value="normal">Normal</option>
                        <option value="sensitive">Sensitive</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end space-x-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setShowEditProfile(false)}
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={updateProfileMutation.isPending}
                      data-testid="button-save-profile"
                    >
                      {updateProfileMutation.isPending ? (
                        <>
                          <i className="fas fa-spinner fa-spin mr-2"></i>
                          Saving...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-save mr-2"></i>
                          Save Changes
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Campaign Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-primary mb-2" data-testid="text-active-campaigns">
                {campaigns?.filter((c: any) => ['accepted', 'shipping_confirmed', 'in_progress'].includes(c.status)).length || 0}
              </div>
              <p className="text-muted-foreground">{t('crew.campaigns.active', 'Active Campaigns')}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-accent mb-2" data-testid="text-pending-reviews">
                {campaigns?.filter((c: any) => c.status === 'in_progress').length || 0}
              </div>
              <p className="text-muted-foreground">Pending Reviews</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-secondary mb-2" data-testid="text-completed-campaigns">
                {campaigns?.filter((c: any) => c.status === 'completed').length || 0}
              </div>
              <p className="text-muted-foreground">Completed</p>
            </CardContent>
          </Card>
        </div>

        {/* Active Campaigns */}
        <Card className="mb-8">
          <div className="p-6 border-b border-border">
            <h2 className="text-xl font-semibold text-foreground" data-testid="text-section-title">
              Active Campaigns
            </h2>
          </div>
          <div className="p-6">
            {!campaigns || campaigns.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground" data-testid="text-no-campaigns">
                  No campaigns assigned yet. Check back soon for new opportunities!
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {campaigns.map((campaign: any) => (
                  <div 
                    key={campaign.id} 
                    className="flex items-start space-x-4 p-4 border border-border rounded-lg"
                    data-testid={`campaign-card-${campaign.id}`}
                  >
                    <div className="w-20 h-20 bg-muted rounded-lg flex items-center justify-center">
                      <i className="fas fa-box text-2xl text-muted-foreground"></i>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground mb-2" data-testid={`campaign-name-${campaign.id}`}>
                        {campaign.name || "Beauty Product Campaign"}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-3" data-testid={`campaign-description-${campaign.id}`}>
                        Product testing campaign
                      </p>
                      <div className="flex items-center space-x-4 mb-3">
                        <span 
                          className="inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full bg-accent/20 text-accent"
                          data-testid={`campaign-status-${campaign.id}`}
                        >
                          <i className="fas fa-clock mr-1"></i>{campaign.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {campaign.status === 'invited' && (
                          <Button
                            onClick={() => handleShippingConfirm(campaign.id)}
                            className="bg-primary text-primary-foreground"
                            data-testid={`button-accept-${campaign.id}`}
                          >
                            Accept & Confirm Address
                          </Button>
                        )}
                        {campaign.status === 'in_progress' && (
                          <Button
                            onClick={() => handleReviewSubmit(campaign.id)}
                            className="bg-secondary text-secondary-foreground"
                            data-testid={`button-submit-review-${campaign.id}`}
                          >
                            Submit Review
                          </Button>
                        )}
                        {campaign.status === 'shipping_confirmed' && (
                          <span className="text-sm text-muted-foreground" data-testid={`status-shipping-${campaign.id}`}>
                            Product shipping soon...
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      <ShippingModal 
        isOpen={showShippingModal}
        onClose={() => setShowShippingModal(false)}
        assignmentId={selectedAssignment}
        data-testid="shipping-modal"
      />
    </div>
  );
}
