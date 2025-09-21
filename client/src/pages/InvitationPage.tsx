import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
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
  Loader2
} from "lucide-react";
import type { CampaignInvitation } from "@shared/schema";
import { PublicHeader } from "@/components/PublicHeader";

export default function InvitationPage() {
  const { invitationId } = useParams<{ invitationId: string }>();
  const [, setLocation] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [hasAccepted, setHasAccepted] = useState(false);

  // Fetch invitation details
  const { data: invitation, isLoading, error } = useQuery<CampaignInvitation & { campaign?: any }>({
    queryKey: ["/api/invitations", invitationId],
    queryFn: () => apiRequest("GET", `/api/invitations/${invitationId}`),
    enabled: !!invitationId,
    retry: false,
  });

  // Accept invitation mutation
  const acceptInvitationMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", `/api/invitations/${invitationId}/accept`);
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

  const handleAcceptInvitation = () => {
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