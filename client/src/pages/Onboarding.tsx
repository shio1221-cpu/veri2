import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { isUnauthorizedError } from "@/lib/authUtils";
import OnboardingSteps from "@/components/OnboardingSteps";

export default function Onboarding() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [currentStep, setCurrentStep] = useState(user?.profileCompleted ? 3 : 2);

  const profileMutation = useMutation({
    mutationFn: async (profileData: any) => {
      return await apiRequest("POST", "/api/profile/setup", profileData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setCurrentStep(3);
      toast({
        title: t('msg.profileUpdated.title', 'Profile Updated'),
        description: t('msg.profileUpdated.desc', 'Your profile has been completed successfully!'),
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', 'Unauthorized'),
          description: t('msg.unauthorized.desc', 'You are logged out. Logging in again...'),
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: t('msg.profileUpdateFailed.title', 'Update Failed'),
        description: t('msg.profileUpdateFailed.desc', 'Failed to update profile. Please try again.'),
        variant: "destructive",
      });
    },
  });

  const handleProfileSetup = (profileData: any) => {
    profileMutation.mutate(profileData);
  };

  const handleGoogleLogin = () => {
    window.location.href = "/api/login";
  };

  const handleGoToDashboard = () => {
    window.location.href = "/";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10 py-12">
      <div className="max-w-md mx-auto px-4">
        <OnboardingSteps
          currentStep={currentStep}
          onProfileSetup={handleProfileSetup}
          onGoogleLogin={handleGoogleLogin}
          onGoToDashboard={handleGoToDashboard}
          isLoading={profileMutation.isPending}
          data-testid="onboarding-container"
        />
      </div>
    </div>
  );
}
