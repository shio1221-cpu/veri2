import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  CheckCircle, 
  Clock, 
  MapPin, 
  Users, 
  Calendar, 
  Package, 
  Gift,
  AlertCircle,
  ExternalLink,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Home,
  User,
  Mail
} from "lucide-react";
import type { CampaignInvitation } from "@shared/schema";
import { shippingAddressSchema } from "@shared/schema";
import { PublicHeader } from "@/components/PublicHeader";
import { z } from "zod";

// Multi-step invitation process
enum InvitationStep {
  CAMPAIGN_INFO = 'campaign_info',
  USER_INFO = 'user_info', 
  SHIPPING_ADDRESS = 'shipping_address',
  CONFIRMATION = 'confirmation'
}

// User info form schema
const userInfoSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  phoneNumber: z.string().min(10, "Valid phone number is required"),
  skinType: z.enum(["oily", "dry", "combination", "sensitive", "normal"]),
  skinConcerns: z.array(z.string()).min(1, "Please select at least one skin concern"),
  allergies: z.string().optional(),
  preferredLanguage: z.enum(["ko", "en"]).default("en"),
  agreeToTerms: z.boolean().refine((val) => val === true, "You must agree to the terms"),
  agreeToMarketing: z.boolean().default(false)
});

type UserInfoForm = z.infer<typeof userInfoSchema>;

export default function InvitationPage() {
  const { invitationId } = useParams<{ invitationId: string }>();
  const [, setLocation] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [hasAccepted, setHasAccepted] = useState(false);
  const [currentStep, setCurrentStep] = useState<InvitationStep>(InvitationStep.CAMPAIGN_INFO);
  const [userInfoData, setUserInfoData] = useState<UserInfoForm | null>(null);
  const [shippingData, setShippingData] = useState<z.infer<typeof shippingAddressSchema> | null>(null);

  // Form setup
  const userInfoForm = useForm<UserInfoForm>({
    resolver: zodResolver(userInfoSchema),
    defaultValues: {
      fullName: user?.fullName || "",
      phoneNumber: "",
      skinType: "normal",
      skinConcerns: [],
      allergies: "",
      preferredLanguage: "en",
      agreeToTerms: false,
      agreeToMarketing: false
    }
  });

  const shippingForm = useForm<z.infer<typeof shippingAddressSchema>>({
    resolver: zodResolver(shippingAddressSchema),
    defaultValues: {
      fullName: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "",
      postalCode: "",
      country: "US",
      phoneNumber: ""
    }
  });

  // Fetch invitation details
  const { data: invitation, isLoading, error } = useQuery<CampaignInvitation & { campaign?: any }>({
    queryKey: ["/api/invitations", invitationId],
    queryFn: () => apiRequest("GET", `/api/invitations/${invitationId}`),
    enabled: !!invitationId,
    retry: false,
  });

  // Accept invitation mutation (with user info and shipping)
  const acceptInvitationMutation = useMutation({
    mutationFn: async () => {
      // Send invitation acceptance with collected data
      const payload: any = {};
      if (userInfoData) {
        payload.userInfo = userInfoData;
      }
      if (shippingData) {
        payload.shippingAddress = shippingData;
      }
      
      return await apiRequest("POST", `/api/invitations/${invitationId}/accept`, payload);
    },
    onSuccess: () => {
      setHasAccepted(true);
      toast({
        title: t('msg.success.title', {}, 'Success'),
        description: t('msg.invitationAccepted.desc', {}, 'Campaign invitation accepted successfully!'),
      });
      
      // Redirect to dashboard after a short delay
      setTimeout(() => {
        setLocation('/app');
      }, 2000);
    },
    onError: (error: any) => {
      console.error("Accept invitation error:", error);
      
      if (error.status === 401) {
        toast({
          title: t('msg.unauthorized.title', {}, 'Authentication Required'),
          description: t('msg.loginRequired.desc', {}, 'Please log in to accept this invitation.'),
          variant: "destructive",
        });
        setLocation('/login');
        return;
      }
      
      if (error.status === 404) {
        toast({
          title: t('msg.error.title', {}, 'Error'),
          description: t('msg.invitationNotFound.desc', {}, 'This invitation could not be found.'),
          variant: "destructive",
        });
        return;
      }
      
      if (error.status === 410) {
        toast({
          title: t('msg.error.title', {}, 'Error'),
          description: t('msg.invitationExpired.desc', {}, 'This invitation has expired.'),
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: t('msg.error.title', {}, 'Error'),
        description: t('msg.invitationError.desc', {}, 'Failed to accept invitation. Please try again.'),
        variant: "destructive",
      });
    },
  });

  // Step navigation functions
  const nextStep = () => {
    if (currentStep === InvitationStep.CAMPAIGN_INFO) {
      setCurrentStep(InvitationStep.USER_INFO);
    } else if (currentStep === InvitationStep.USER_INFO) {
      setCurrentStep(InvitationStep.SHIPPING_ADDRESS);
    } else if (currentStep === InvitationStep.SHIPPING_ADDRESS) {
      setCurrentStep(InvitationStep.CONFIRMATION);
    }
  };

  const prevStep = () => {
    if (currentStep === InvitationStep.USER_INFO) {
      setCurrentStep(InvitationStep.CAMPAIGN_INFO);
    } else if (currentStep === InvitationStep.SHIPPING_ADDRESS) {
      setCurrentStep(InvitationStep.USER_INFO);
    } else if (currentStep === InvitationStep.CONFIRMATION) {
      setCurrentStep(InvitationStep.SHIPPING_ADDRESS);
    }
  };

  // Form submit handlers
  const onUserInfoSubmit = (data: UserInfoForm) => {
    setUserInfoData(data);
    nextStep();
  };

  const onShippingSubmit = (data: z.infer<typeof shippingAddressSchema>) => {
    setShippingData(data);
    nextStep();
  };

  const handleFinalAccept = () => {
    if (!isAuthenticated) {
      toast({
        title: t('msg.loginRequired.title', {}, 'Login Required'),
        description: t('msg.loginRequired.desc', {}, 'Please log in to accept this invitation.'),
        variant: "destructive",
      });
      setLocation('/login');
      return;
    }
    
    acceptInvitationMutation.mutate();
  };

  const handleLoginRedirect = () => {
    setLocation('/login');
  };

  // Step progress helper
  const getStepProgress = () => {
    const steps = Object.values(InvitationStep);
    const currentIndex = steps.indexOf(currentStep);
    return ((currentIndex + 1) / steps.length) * 100;
  };

  // Render step indicator
  const renderStepIndicator = () => {
    const steps = [
      { key: InvitationStep.CAMPAIGN_INFO, label: 'Campaign Info', icon: Package },
      { key: InvitationStep.USER_INFO, label: 'Your Info', icon: User },
      { key: InvitationStep.SHIPPING_ADDRESS, label: 'Shipping', icon: Home },
      { key: InvitationStep.CONFIRMATION, label: 'Confirm', icon: CheckCircle }
    ];

    return (
      <div className="flex items-center justify-between mb-8">
        {steps.map((step, index) => {
          const isActive = currentStep === step.key;
          const isCompleted = Object.values(InvitationStep).indexOf(currentStep) > index;
          const Icon = step.icon;

          return (
            <div key={step.key} className="flex items-center">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                isActive ? 'border-blue-500 bg-blue-500 text-white' :
                isCompleted ? 'border-green-500 bg-green-500 text-white' :
                'border-gray-300 bg-gray-100 text-gray-400'
              }`}>
                <Icon className="h-5 w-5" />
              </div>
              <span className={`ml-2 text-sm font-medium ${
                isActive ? 'text-blue-600' :
                isCompleted ? 'text-green-600' :
                'text-gray-400'
              }`}>
                {step.label}
              </span>
              {index < steps.length - 1 && (
                <div className={`w-16 h-0.5 mx-4 ${
                  isCompleted ? 'bg-green-500' : 'bg-gray-300'
                }`} />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // Render User Info Step
  const renderUserInfoStep = () => {
    const skinConcernOptions = [
      "acne", "aging", "hyperpigmentation", "dryness", "sensitivity", 
      "large-pores", "dullness", "uneven-texture", "oiliness", "dark-circles"
    ];

    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-6 w-6" />
            {t('invitation.userInfo.title', {}, 'Tell Us About Yourself')}
          </CardTitle>
          <CardDescription>
            {t('invitation.userInfo.description', {}, 'This information helps us match you with the right products.')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...userInfoForm}>
            <form onSubmit={userInfoForm.handleSubmit(onUserInfoSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={userInfoForm.control}
                  name="fullName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('form.fullName', {}, 'Full Name')}</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} data-testid="input-full-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={userInfoForm.control}
                  name="phoneNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('form.phoneNumber', {}, 'Phone Number')}</FormLabel>
                      <FormControl>
                        <Input placeholder="+1 (555) 123-4567" {...field} data-testid="input-phone" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={userInfoForm.control}
                name="skinType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('form.skinType', {}, 'Skin Type')}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-skin-type">
                          <SelectValue placeholder="Select your skin type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="oily">Oily</SelectItem>
                        <SelectItem value="dry">Dry</SelectItem>
                        <SelectItem value="combination">Combination</SelectItem>
                        <SelectItem value="sensitive">Sensitive</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={userInfoForm.control}
                name="skinConcerns"
                render={() => (
                  <FormItem>
                    <div className="mb-4">
                      <FormLabel className="text-base">{t('form.skinConcerns', {}, 'Skin Concerns')}</FormLabel>
                      <p className="text-sm text-muted-foreground">
                        {t('form.skinConcerns.description', {}, 'Select all that apply to you')}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {skinConcernOptions.map((concern) => (
                        <FormField
                          key={concern}
                          control={userInfoForm.control}
                          name="skinConcerns"
                          render={({ field }) => {
                            return (
                              <FormItem
                                key={concern}
                                className="flex flex-row items-start space-x-3 space-y-0"
                              >
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(concern)}
                                    onCheckedChange={(checked) => {
                                      return checked
                                        ? field.onChange([...field.value, concern])
                                        : field.onChange(
                                            field.value?.filter(
                                              (value) => value !== concern
                                            )
                                          )
                                    }}
                                    data-testid={`checkbox-concern-${concern}`}
                                  />
                                </FormControl>
                                <FormLabel className="text-sm font-normal capitalize">
                                  {concern.replace('-', ' ')}
                                </FormLabel>
                              </FormItem>
                            )
                          }}
                        />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-between pt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={prevStep}
                  data-testid="button-prev-step"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  {t('button.back', {}, 'Back')}
                </Button>
                
                <Button
                  type="submit"
                  data-testid="button-next-step"
                >
                  {t('button.continue', {}, 'Continue')}
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    );
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
        <PublicHeader />
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardContent className="p-8">
                <div className="flex items-center justify-center space-x-4">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="text-lg font-medium">
                    {t('invitation.loading', {}, 'Loading invitation...')}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !invitation) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-100 dark:from-gray-900 dark:to-gray-800">
        <PublicHeader />
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-2xl mx-auto">
            <Card className="border-red-200">
              <CardContent className="p-8 text-center">
                <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-red-800 mb-2">
                  {t('invitation.error.title', {}, 'Invitation Not Found')}
                </h2>
                <p className="text-red-600 mb-6">
                  {t('invitation.error.description', {}, 'This invitation link is invalid, expired, or has already been used.')}
                </p>
                <Button 
                  onClick={() => setLocation('/')}
                  data-testid="button-go-home"
                >
                  {t('invitation.goHome', {}, 'Go to Home')}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // Check if invitation has expired
  const isExpired = invitation.expiresAt && new Date() > new Date(invitation.expiresAt);
  const isProcessed = invitation.status !== 'pending';

  // Success state (after accepting)
  if (hasAccepted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 dark:from-gray-900 dark:to-gray-800">
        <PublicHeader />
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-2xl mx-auto">
            <Card className="border-green-200">
              <CardContent className="p-8 text-center">
                <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-green-800 mb-2">
                  {t('invitation.success.title', {}, 'Invitation Accepted!')}
                </h2>
                <p className="text-green-600 mb-6">
                  {t('invitation.success.description', {}, 'You have successfully joined the campaign. Redirecting to your dashboard...')}
                </p>
                <div className="flex items-center justify-center space-x-2 text-green-600">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">{t('invitation.redirecting', {}, 'Redirecting...')}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <PublicHeader />
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              {t('invitation.title', {}, 'You\'re Invited!')}
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-300">
              {t('invitation.subtitle', {}, 'Join an exclusive K-beauty product testing campaign')}
            </p>
          </div>

          {/* Campaign Information */}
          {invitation.campaign && (
            <Card className="mb-8">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl" data-testid="campaign-name">
                      {invitation.campaign.name}
                    </CardTitle>
                    <CardDescription className="mt-2">
                      {invitation.campaign.description}
                    </CardDescription>
                  </div>
                  <Badge variant="secondary" className="text-sm">
                    {invitation.campaign.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Campaign Details */}
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <MapPin className="h-5 w-5 text-blue-500" />
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">Region</p>
                        <p className="text-gray-600 dark:text-gray-300" data-testid="campaign-region">
                          {invitation.campaign.region}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-3">
                      <Users className="h-5 w-5 text-green-500" />
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">Available Spots</p>
                        <p className="text-gray-600 dark:text-gray-300" data-testid="campaign-slots">
                          {invitation.campaign.slotsRemaining} / {invitation.campaign.slotsTotal}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-3">
                      <Calendar className="h-5 w-5 text-purple-500" />
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">Testing Period</p>
                        <p className="text-gray-600 dark:text-gray-300" data-testid="campaign-period">
                          {invitation.campaign.testingPeriodDays} days
                        </p>
                      </div>
                    </div>
                    
                    {invitation.campaign.perks && invitation.campaign.perks.length > 0 && (
                      <div className="flex items-start space-x-3">
                        <Gift className="h-5 w-5 text-pink-500 mt-1" />
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">Campaign Perks</p>
                          <ul className="list-disc list-inside text-gray-600 dark:text-gray-300 text-sm">
                            {invitation.campaign.perks.map((perk: string, index: number) => (
                              <li key={index} data-testid={`campaign-perk-${index}`}>{perk}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Product Information */}
                  {invitation.campaign.product && (
                    <div className="space-y-4">
                      <div className="flex items-center space-x-3">
                        <Package className="h-5 w-5 text-orange-500" />
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">Product</p>
                          <p className="text-gray-600 dark:text-gray-300" data-testid="product-name">
                            {invitation.campaign.product.name}
                          </p>
                        </div>
                      </div>
                      
                      {invitation.campaign.product.category && (
                        <div className="flex items-center space-x-3">
                          <div className="h-5 w-5" />
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">Category</p>
                            <p className="text-gray-600 dark:text-gray-300" data-testid="product-category">
                              {invitation.campaign.product.category}
                            </p>
                          </div>
                        </div>
                      )}
                      
                      {invitation.campaign.product.targetSkinTypes && invitation.campaign.product.targetSkinTypes.length > 0 && (
                        <div className="flex items-start space-x-3">
                          <div className="h-5 w-5" />
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">Target Skin Types</p>
                            <div className="flex flex-wrap gap-2 mt-1">
                              {invitation.campaign.product.targetSkinTypes.map((type: string, index: number) => (
                                <Badge key={index} variant="outline" className="text-xs" data-testid={`skin-type-${index}`}>
                                  {type}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Invitation Status & Actions */}
          <Card>
            <CardContent className="p-8">
              {isExpired ? (
                <div className="text-center">
                  <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-red-800 mb-2">
                    {t('invitation.expired.title', {}, 'Invitation Expired')}
                  </h3>
                  <p className="text-red-600 mb-6">
                    {t('invitation.expired.description', {}, 'This invitation has expired and can no longer be used.')}
                  </p>
                  <Button variant="outline" onClick={() => setLocation('/')}>
                    {t('invitation.goHome', {}, 'Go to Home')}
                  </Button>
                </div>
              ) : isProcessed ? (
                <div className="text-center">
                  <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-green-800 mb-2">
                    {t('invitation.alreadyProcessed.title', {}, 'Invitation Already Used')}
                  </h3>
                  <p className="text-green-600 mb-6">
                    {t('invitation.alreadyProcessed.description', {}, 'This invitation has already been accepted.')}
                  </p>
                  <Button onClick={() => setLocation('/app')} data-testid="button-go-to-dashboard">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    {t('invitation.goToDashboard', {}, 'Go to Dashboard')}
                  </Button>
                </div>
              ) : (
                <div className="text-center">
                  <div className="mb-6">
                    <Clock className="h-16 w-16 text-blue-500 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                      {t('invitation.ready.title', {}, 'Ready to Join?')}
                    </h3>
                    <p className="text-gray-600 dark:text-gray-300">
                      {t('invitation.ready.description', {}, 'Click the button below to accept this invitation and join the campaign.')}
                    </p>
                  </div>

                  <Separator className="my-6" />

                  <div className="space-y-4">
                    {!isAuthenticated ? (
                      <div className="space-y-4">
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          {t('invitation.loginRequired', {}, 'You need to be logged in to accept this invitation.')}
                        </p>
                        <Button 
                          onClick={handleLoginRedirect}
                          className="w-full"
                          data-testid="button-login-to-accept"
                        >
                          {t('invitation.loginToAccept', {}, 'Log In to Accept Invitation')}
                        </Button>
                      </div>
                    ) : (
                      <Button 
                        onClick={handleAcceptInvitation}
                        disabled={acceptInvitationMutation.isPending}
                        className="w-full"
                        size="lg"
                        data-testid="button-accept-invitation"
                      >
                        {acceptInvitationMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            {t('invitation.accepting', {}, 'Accepting...')}
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            {t('invitation.acceptInvitation', {}, 'Accept Invitation')}
                          </>
                        )}
                      </Button>
                    )}
                    
                    {invitation.expiresAt && (
                      <p className="text-xs text-gray-500">
                        {t('invitation.expiresAt', {}, 'This invitation expires on')} {new Date(invitation.expiresAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}