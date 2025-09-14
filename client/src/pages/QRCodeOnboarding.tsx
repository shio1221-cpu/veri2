import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import OnboardingSteps from "@/components/OnboardingSteps";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import {
  Users,
  Gift,
  Star,
  CheckCircle,
  AlertCircle,
  Sparkles,
  Heart,
  ArrowRight,
} from "lucide-react";
import logoImage from "@assets/11_1757763754936.png";
import heroImage from "@assets/Artboard 1@2x_1757763465590.png";

// Standard error codes from server
const QR_CODE_ERROR_CODES = {
  SUCCESS: 'SUCCESS',
  NOT_FOUND: 'NOT_FOUND',
  EXPIRED: 'EXPIRED',
  INACTIVE: 'INACTIVE',
  LIMIT_EXCEEDED: 'LIMIT_EXCEEDED',
  ALREADY_USED: 'ALREADY_USED',
  UNAUTHORIZED: 'UNAUTHORIZED',
} as const;

type QRCodeErrorCode = typeof QR_CODE_ERROR_CODES[keyof typeof QR_CODE_ERROR_CODES];

interface QRCodeConsumeResponse {
  success: boolean;
  code: QRCodeErrorCode;
  message?: string;
  qrCode?: {
    id: string;
    type: string;
    title?: string;
    description?: string;
    data?: any;
  };
  usage?: {
    id: string;
    qrCodeId: string;
    userId?: string;
    scannedAt: string;
  };
}

export default function QRCodeOnboarding() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const { isAuthenticated, user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [currentStep, setCurrentStep] = useState(1);
  const [consumeError, setConsumeError] = useState<string | null>(null);
  const [qrCodeData, setQrCodeData] = useState<QRCodeConsumeResponse | null>(null);
  const [isConsumed, setIsConsumed] = useState(false);

  const code = params.code as string;

  // SECURE: Atomic QR code consume - validation + tracking in single transaction
  const { data: consumeData, error: consumeQueryError, isLoading: consumeLoading } = useQuery({
    queryKey: ['/api/qr-codes/consume', code, user?.id],
    queryFn: async () => {
      if (!code) throw new Error("No QR code provided");
      const response = await fetch('/api/qr-codes/consume', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          code,
          userId: user?.id // Include authenticated user ID if available
        }),
      });
      
      const result = await response.json() as QRCodeConsumeResponse;
      
      // Handle non-200 responses with standardized error codes
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'QR code consumption failed');
      }
      
      return result;
    },
    enabled: !!code,
    retry: false, // Don't retry to avoid double consumption
  });

  // SECURE: Mark QR code usage as registration completed
  const markRegistrationCompleteMutation = useMutation({
    mutationFn: async (usageId: string) => {
      if (!user?.id || !usageId) {
        throw new Error('User ID and usage ID required for registration completion');
      }
      return await apiRequest("POST", "/api/qr-codes/complete-registration", {
        usageId,
        userId: user.id,
      });
    },
    onSuccess: () => {
      console.log("QR code registration marked as complete");
    },
    onError: (error) => {
      console.error("Failed to mark registration complete:", error);
      // Don't block user flow for tracking update failures
    },
  });

  // Profile setup mutation
  const profileMutation = useMutation({
    mutationFn: async (profileData: any) => {
      return await apiRequest("POST", "/api/profile/setup", profileData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setCurrentStep(3);
      toast({
        title: t('msg.profileUpdated.title', undefined, 'Profile Updated'),
        description: t('msg.profileUpdated.desc', undefined, 'Your profile has been completed successfully!'),
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', undefined, 'Unauthorized'),
          description: t('msg.unauthorized.desc', undefined, 'You are logged out. Logging in again...'),
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: t('msg.profileUpdateFailed.title', undefined, 'Update Failed'),
        description: t('msg.profileUpdateFailed.desc', undefined, 'Failed to update profile. Please try again.'),
        variant: "destructive",
      });
    },
  });

  // Handle secure consume result with standardized error codes
  useEffect(() => {
    if (consumeData) {
      if (consumeData.success && consumeData.code === QR_CODE_ERROR_CODES.SUCCESS) {
        setIsConsumed(true);
        setQrCodeData(consumeData);
        setConsumeError(null);
      }
    } else if (consumeQueryError) {
      setIsConsumed(false);
      // Parse error to get standardized error code if available
      const errorMessage = consumeQueryError.message;
      if (errorMessage.includes('expired')) {
        setConsumeError(t('qr.validation.expired', undefined, 'This QR code has expired and can no longer be used.'));
      } else if (errorMessage.includes('limit exceeded')) {
        setConsumeError(t('qr.validation.limitExceeded', undefined, 'This QR code has reached its usage limit and can no longer be used.'));
      } else if (errorMessage.includes('deactivated') || errorMessage.includes('inactive')) {
        setConsumeError(t('qr.validation.deactivated', undefined, 'This QR code has been deactivated.'));
      } else if (errorMessage.includes('already used')) {
        setConsumeError(t('qr.validation.alreadyUsed', undefined, 'You have already used this QR code to join VeriCrew.'));
      } else if (errorMessage.includes('not found')) {
        setConsumeError(t('qr.validation.notFound', undefined, 'This QR code was not found. Please check the code and try again.'));
      } else {
        setConsumeError(t('qr.validation.genericError', undefined, 'Unable to process this QR code. Please try again or contact support.'));
      }
    }
  }, [consumeData, consumeQueryError, t]);

  // Set page title and meta tags
  useEffect(() => {
    document.title = t('seo.qr.title', undefined, 'Join VeriCrew - K-Beauty Product Testing');
    
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', t('seo.qr.description', undefined, 'Welcome to VeriCrew! Join our community of beauty product testers and help validate the next generation of K-beauty products.'));
    }
  }, [t]);

  // Handle authentication flow
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      if (!user?.profileCompleted) {
        setCurrentStep(2); // Go to profile setup
      } else {
        setCurrentStep(3); // Go to completion
      }
    }
  }, [isAuthenticated, user?.profileCompleted, authLoading]);

  const handleGoogleLogin = () => {
    // Store QR code in session storage to persist through auth flow
    if (code) {
      sessionStorage.setItem('qr_code_entry', code);
    }
    window.location.href = "/api/login";
  };

  const handleProfileSetup = (profileData: any) => {
    profileMutation.mutate(profileData);
  };

  const handleGoToDashboard = () => {
    // Mark registration as complete if we have usage data
    if (qrCodeData?.usage?.id && user?.id) {
      markRegistrationCompleteMutation.mutate(qrCodeData.usage.id);
    }
    
    // Clear the QR code from session storage
    sessionStorage.removeItem('qr_code_entry');
    setLocation('/');
  };

  // Show loading state
  if (consumeLoading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground" data-testid="text-loading">Loading...</p>
        </div>
      </div>
    );
  }

  // Show consume error state
  if (consumeError || !isConsumed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <AlertCircle className="h-16 w-16 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2" data-testid="text-consume-error-title">
              {t('qr.consume.errorTitle', undefined, 'QR Code Processing Failed')}
            </h2>
            <p className="text-muted-foreground mb-6" data-testid="text-consume-error-description">
              {consumeError || t('qr.consume.genericError', undefined, 'Unable to process this QR code. Please try again or contact support.')}
            </p>
            <Button onClick={() => setLocation('/')} data-testid="button-go-home">
              {t('qr.validation.goHome', undefined, 'Go to Home')}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show fallback error state (should rarely be reached with new structure)
  if (!qrCodeData?.qrCode) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <AlertCircle className="h-16 w-16 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2" data-testid="text-error-title">
              {t('qr.error.title', undefined, 'Invalid QR Code')}
            </h2>
            <p className="text-muted-foreground mb-6" data-testid="text-error-description">
              {t('qr.error.description', undefined, 'This QR code is invalid or has expired. Please try scanning a different QR code or contact support.')}
            </p>
            <Button onClick={() => setLocation('/')} data-testid="button-go-home">
              {t('qr.error.goHome', undefined, 'Go to Home')}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Note: Inactive/expired checks are now handled by validation above

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10">
      {/* Header */}
      <div className="bg-card/80 backdrop-blur-sm border-b border-border/50 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <img src={logoImage} alt="VeriCrew" className="h-8 cursor-pointer" onClick={() => window.location.href = "/discover"} data-testid="brand-logo" />
              <Badge variant="secondary" className="bg-primary/10 text-primary" data-testid="badge-qr-entry">
                {t('qr.badge', undefined, 'QR Code Entry')}
              </Badge>
            </div>
            {qrCodeData?.qrCode?.title && (
              <div className="text-sm text-muted-foreground" data-testid="text-qr-title">
                {qrCodeData.qrCode.title}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Welcome Section - Step 1 */}
        {currentStep === 1 && (
          <div className="space-y-8">
            {/* Hero Section */}
            <div className="text-center mb-12">
              <div className="relative mb-8">
                <img
                  src={heroImage}
                  alt="VeriCrew Beauty Testing"
                  className="mx-auto rounded-2xl shadow-2xl max-w-sm"
                  data-testid="img-hero"
                />
                <div className="absolute -top-4 -right-4 bg-accent text-accent-foreground rounded-full p-3">
                  <Sparkles className="h-6 w-6" />
                </div>
              </div>
              
              <h1 className="text-4xl font-bold text-foreground mb-4" data-testid="text-welcome-title">
                {t('qr.welcome.title', undefined, 'Welcome to VeriCrew!')}
              </h1>
              
              <p className="text-xl text-muted-foreground mb-8" data-testid="text-welcome-subtitle">
                {t('qr.welcome.subtitle', undefined, 'Join our community of beauty enthusiasts and help validate the next generation of K-beauty products')}
              </p>

              {qrCodeData?.qrCode?.description && (
                <Alert className="mb-8">
                  <Gift className="h-4 w-4" />
                  <AlertDescription data-testid="text-qr-description">
                    {qrCodeData.qrCode.description}
                  </AlertDescription>
                </Alert>
              )}
            </div>

            {/* Benefits Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
              <Card className="text-center p-6 hover:shadow-lg transition-shadow">
                <div className="bg-primary/10 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                  <Gift className="h-8 w-8 text-primary" />
                </div>
                <h3 className="font-semibold mb-2" data-testid="text-benefit-free-title">
                  {t('qr.benefits.free.title', undefined, 'Free Products')}
                </h3>
                <p className="text-sm text-muted-foreground" data-testid="text-benefit-free-description">
                  {t('qr.benefits.free.description', undefined, 'Receive premium K-beauty products to test for free')}
                </p>
              </Card>

              <Card className="text-center p-6 hover:shadow-lg transition-shadow">
                <div className="bg-primary/10 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                  <Users className="h-8 w-8 text-primary" />
                </div>
                <h3 className="font-semibold mb-2" data-testid="text-benefit-community-title">
                  {t('qr.benefits.community.title', undefined, 'Expert Community')}
                </h3>
                <p className="text-sm text-muted-foreground" data-testid="text-benefit-community-description">
                  {t('qr.benefits.community.description', undefined, 'Connect with beauty experts and share your insights')}
                </p>
              </Card>

              <Card className="text-center p-6 hover:shadow-lg transition-shadow">
                <div className="bg-primary/10 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                  <Star className="h-8 w-8 text-primary" />
                </div>
                <h3 className="font-semibold mb-2" data-testid="text-benefit-rewards-title">
                  {t('qr.benefits.rewards.title', undefined, 'Earn Rewards')}
                </h3>
                <p className="text-sm text-muted-foreground" data-testid="text-benefit-rewards-description">
                  {t('qr.benefits.rewards.description', undefined, 'Get points and perks for your honest reviews')}
                </p>
              </Card>
            </div>

            {/* CTA Section */}
            <Card>
              <CardContent className="p-8 text-center">
                <Heart className="h-12 w-12 text-primary mx-auto mb-4" />
                <h2 className="text-2xl font-semibold mb-4" data-testid="text-cta-title">
                  {t('qr.cta.title', undefined, 'Ready to Start Your Beauty Journey?')}
                </h2>
                <p className="text-muted-foreground mb-6" data-testid="text-cta-description">
                  {t('qr.cta.description', undefined, 'Create your account and complete your profile to get matched with the perfect campaigns for you.')}
                </p>
                
                <div className="space-y-4">
                  <Button 
                    size="lg" 
                    className="w-full bg-primary text-primary-foreground"
                    onClick={handleGoogleLogin}
                    data-testid="button-get-started"
                  >
                    {t('qr.cta.getStarted', undefined, 'Get Started with Google')}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                  
                  <p className="text-xs text-muted-foreground" data-testid="text-terms">
                    {t('qr.terms', undefined, 'By continuing, you agree to our Terms & Privacy Policy')}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Profile Setup - Step 2 */}
        {currentStep === 2 && (
          <OnboardingSteps
            currentStep={2}
            onProfileSetup={handleProfileSetup}
            onGoogleLogin={handleGoogleLogin}
            onGoToDashboard={handleGoToDashboard}
            isLoading={profileMutation.isPending}
            data-testid="onboarding-steps"
          />
        )}

        {/* Success - Step 3 */}
        {currentStep === 3 && (
          <Card>
            <CardContent className="p-8 text-center">
              <CheckCircle className="h-16 w-16 text-primary mx-auto mb-6" />
              <h2 className="text-2xl font-semibold mb-4" data-testid="text-success-title">
                {t('qr.success.title', undefined, 'Welcome to VeriCrew!')}
              </h2>
              <p className="text-muted-foreground mb-8" data-testid="text-success-description">
                {t('qr.success.description', undefined, 'Your profile is complete! You can now browse available campaigns and apply to test amazing K-beauty products.')}
              </p>
              
              <div className="space-y-4">
                <Button 
                  size="lg" 
                  className="w-full"
                  onClick={handleGoToDashboard}
                  data-testid="button-dashboard"
                >
                  {t('qr.success.goToDashboard', undefined, 'Go to Dashboard')}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
                
                <Button 
                  variant="outline"
                  size="lg" 
                  className="w-full"
                  onClick={() => setLocation('/discover')}
                  data-testid="button-discover"
                >
                  {t('qr.success.discoverCampaigns', undefined, 'Discover Campaigns')}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}