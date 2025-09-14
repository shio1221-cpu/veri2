import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { apiRequest, queryClient } from "@/lib/queryClient";
import LanguageToggle from "@/components/LanguageToggle";
import {
  Calendar,
  Users,
  MapPin,
  Clock,
  Gift,
  Star,
  ChevronLeft,
  ArrowRight,
  Share2,
  Heart,
  CheckCircle,
  XCircle,
  AlertCircle,
  Eye,
  User,
  Package,
  Sparkles,
  Award,
  Timer,
  Target,
  Truck,
  MessageSquare,
  ExternalLink,
  Image as ImageIcon,
  ZoomIn,
  Check,
} from "lucide-react";
import { format, differenceInDays, differenceInHours, isAfter, isBefore, differenceInMinutes } from "date-fns";
import logoImage from "@assets/11_1757763754936.png";
import type { CampaignDTO, User as UserType } from "@shared/schema";


interface RelatedCampaign {
  id: string;
  name: string;
  brand: string;
  bannerImageUrl?: string;
  slotsRemaining: number;
  applicationEnd: string;
  perks?: string[];
}

interface ReviewData {
  id: string;
  userName: string;
  userAvatar?: string;
  rating: number;
  review: string;
  date: string;
  productName: string;
}

interface ApplicationFormData {
  acceptsTerms: boolean;
  marketingOptIn: boolean;
}

const MOCK_REVIEWS: ReviewData[] = [
  {
    id: "1",
    userName: "Sarah M.",
    userAvatar: undefined,
    rating: 5,
    review: "Amazing experience! The product exceeded my expectations and the testing process was so professional. Highly recommend joining VeriCrew campaigns!",
    date: "2024-01-15",
    productName: "Hydrating Essence"
  },
  {
    id: "2", 
    userName: "Lisa K.",
    userAvatar: undefined,
    rating: 4,
    review: "Great product for sensitive skin. The application process was smooth and I loved being part of the testing community.",
    date: "2024-01-10",
    productName: "Gentle Cleanser"
  }
];

export default function CampaignDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { t, language } = useTranslation();
  const [, setLocation] = useLocation();
  
  // State management
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showImageModal, setShowImageModal] = useState(false);
  const [applicationForm, setApplicationForm] = useState<ApplicationFormData>({
    acceptsTerms: false,
    marketingOptIn: false,
  });

  // Fetch campaign details
  const { data: campaign, isLoading, error } = useQuery<CampaignDTO>({
    queryKey: ["/api/campaigns", id],
    enabled: !!id,
    retry: false,
  });

  // Fetch related campaigns 
  const { data: relatedCampaigns = [] } = useQuery<RelatedCampaign[]>({
    queryKey: ["/api/campaigns", { limit: 4, offset: 0 }],
    select: (data: any) => {
      if (!data?.campaigns || !campaign) return [];
      return data.campaigns
        .filter((c: any) => c.id !== campaign.id && c.brand === campaign.brand)
        .slice(0, 3)
        .map((c: any) => ({
          id: c.id,
          name: c.name,
          brand: c.brand,
          bannerImageUrl: c.bannerImageUrl,
          slotsRemaining: c.slotsRemaining,
          applicationEnd: c.applicationEnd,
          perks: c.perks,
        }));
    },
    enabled: !!campaign,
  });

  // Application mutation
  const applyMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error(t('campaign.detail.idRequired'));
      return await apiRequest("POST", `/api/campaigns/${id}/apply`);
    },
    onSuccess: () => {
      toast({
        title: t('msg.applicationSubmitted.title', 'Application Submitted!'),
        description: t('msg.applicationSubmitted.desc', 'Your application has been submitted successfully.'),
      });
      // Invalidate and refetch campaign data
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/crew/campaigns"] });
      // Redirect to dashboard
      setTimeout(() => setLocation("/crew"), 2000);
    },
    onError: (error: any) => {
      toast({
        title: t('msg.applicationFailed.title', 'Application Failed'),
        description: error.message || t('msg.applicationFailed.desc', 'Failed to submit application. Please try again.'),
        variant: "destructive",
      });
    },
  });

  // Calculate time-based data and application status
  const timeData = campaign ? (() => {
    const applicationStart = new Date(campaign.applicationStart);
    const applicationEnd = new Date(campaign.applicationEnd);
    const now = new Date();
    const daysRemaining = differenceInDays(applicationEnd, now);
    const hoursRemaining = differenceInHours(applicationEnd, now);
    const minutesRemaining = differenceInMinutes(applicationEnd, now);
    const isUrgent = daysRemaining <= 3 && isAfter(applicationEnd, now);
    
    return {
      daysRemaining,
      hoursRemaining, 
      minutesRemaining,
      isUrgent,
      applicationStart,
      applicationEnd,
    };
  })() : null;

  // Compute application status client-side for reliability
  const applicationStatus = campaign && timeData ? (() => {
    const now = new Date();
    const applicationStart = timeData.applicationStart;
    const applicationEnd = timeData.applicationEnd;
    
    // Check if application window is open
    const isApplicationOpen = 
      campaign.status === 'active' &&
      isAfter(now, applicationStart) &&
      isBefore(now, applicationEnd);
    
    // Check if slots are available
    const hasAvailableSlots = campaign.slotsRemaining > 0;
    
    // Determine the status reason
    let statusReason: string;
    if (campaign.status !== 'active') {
      statusReason = 'campaign_inactive';
    } else if (isBefore(now, applicationStart)) {
      statusReason = 'not_started';
    } else if (isAfter(now, applicationEnd)) {
      statusReason = 'deadline_passed';
    } else if (!hasAvailableSlots) {
      statusReason = 'fully_booked';
    } else {
      statusReason = 'open';
    }
    
    return {
      isApplicationOpen,
      hasAvailableSlots,
      statusReason,
    };
  })() : null;

  // Check user eligibility
  const eligibilityCheck = campaign && user ? (() => {
    const typedUser = user as UserType;
    const checks = {
      profileCompleted: typedUser.profileCompleted || false,
      locationMatch: !campaign.region || campaign.region === 'global' || typedUser.country?.toLowerCase().includes(campaign.region.toLowerCase()),
      skinTypeMatch: !campaign.product?.targetSkinTypes || !typedUser.skinType || campaign.product.targetSkinTypes.includes(typedUser.skinType),
      concerns: campaign.product?.targetConcerns?.some(concern => typedUser.skinConcerns?.includes(concern)) || !campaign.product?.targetConcerns?.length,
    };
    
    const eligibleCount = Object.values(checks).filter(Boolean).length;
    const totalCount = Object.keys(checks).length;
    
    return {
      ...checks,
      isEligible: eligibleCount === totalCount,
      score: Math.round((eligibleCount / totalCount) * 100),
    };
  })() : null;

  // Compute whether user can apply
  const canApply = applicationStatus && eligibilityCheck && isAuthenticated ? (() => {
    return (
      applicationStatus.isApplicationOpen &&
      applicationStatus.hasAvailableSlots &&
      eligibilityCheck.isEligible
    );
  })() : false;

  // Image gallery data
  const imageGallery = campaign ? [
    ...(campaign.bannerImageUrl ? [{ url: campaign.bannerImageUrl, alt: campaign.name, type: 'banner' }] : []),
    ...(campaign.product?.imageUrl ? [{ url: campaign.product.imageUrl, alt: campaign.product.name, type: 'product' }] : []),
  ] : [];

  const handleApplication = () => {
    if (!isAuthenticated) {
      toast({
        title: t('msg.loginRequired.title', 'Authentication Required'),
        description: t('msg.loginRequired.desc', 'Please log in to apply for campaigns.'),
        variant: "destructive",
      });
      setLocation("/");
      return;
    }

    if (!applicationForm.acceptsTerms) {
      toast({
        title: t('detail.applicationForm.terms', 'Terms Required'),
        description: t('detail.applicationForm.terms', 'Please accept the terms and conditions to continue.'),
        variant: "destructive",
      });
      return;
    }

    if (!eligibilityCheck?.isEligible) {
      toast({
        title: t('msg.eligibilityRequired.title', 'Eligibility Requirements'),
        description: t('msg.eligibilityRequired.desc', 'Please complete your profile to meet all eligibility requirements.'),
        variant: "destructive",
      });
      return;
    }

    applyMutation.mutate();
  };

  const handleShare = async () => {
    if (navigator.share && campaign) {
      try {
        await navigator.share({
          title: campaign.name,
          text: `Check out this amazing beauty testing campaign by ${campaign.brand}!`,
          url: window.location.href,
        });
      } catch (error) {
        // Fallback to clipboard
        navigator.clipboard.writeText(window.location.href);
        toast({
          title: t('campaign.detail.linkCopied'),
          description: t('campaign.detail.linkCopiedDesc'),
        });
      }
    } else if (campaign) {
      navigator.clipboard.writeText(window.location.href);
      toast({
        title: t('campaign.detail.linkCopied'),
        description: t('campaign.detail.linkCopiedDesc'),
      });
    }
  };

  const getTimeLabel = (timeData: any) => {
    if (timeData.daysRemaining <= 0 && timeData.hoursRemaining <= 0) {
      return t('detail.closed', 'Applications Closed');
    } else if (timeData.daysRemaining <= 0) {
      return `${Math.max(0, timeData.hoursRemaining)}h ${Math.max(0, timeData.minutesRemaining % 60)}m ${t('discovery.hoursLeft', 'left')}`;
    } else if (timeData.daysRemaining === 1) {
      return t('discovery.daysLeft', '1 day left');
    } else {
      return `${timeData.daysRemaining} ${t('discovery.daysLeft', 'days left')}`;
    }
  };

  const getStatusMessage = (statusReason: string, slotsRemaining: number) => {
    switch (statusReason) {
      case 'campaign_inactive':
        return t('campaign.detail.inactive');
      case 'not_started':
        return t('campaign.detail.notStarted');
      case 'deadline_passed':
        return t('campaign.detail.closed');
      case 'fully_booked':
        return t('campaign.detail.fullyBooked');
      case 'open':
        return t('campaign.detail.applyNow');
      default:
        return t('campaign.detail.cannotApply');
    }
  };

  const getStatusDescription = (statusReason: string) => {
    switch (statusReason) {
      case 'campaign_inactive':
        return t('campaign.detail.inactiveDesc');
      case 'not_started':
        return t('campaign.detail.notStartedDesc');
      case 'deadline_passed':
        return t('campaign.detail.closedDesc');
      case 'fully_booked':
        return t('campaign.detail.fullyBookedDesc');
      case 'open':
        return t('campaign.detail.applyNowDesc');
      default:
        return t('campaign.detail.cannotApplyDesc');
    }
  };

  // SEO Meta tags
  useEffect(() => {
    if (campaign) {
      // Set localized page title and meta description
      const campaignTitle = t('seo.campaign.title', '{name} - Beauty Testing Campaign | VeriCrew')
        .replace('{name}', campaign.name);
      document.title = campaignTitle;
      
      // Set HTML lang attribute
      document.documentElement.lang = language === 'ko' ? 'ko' : 'en';
      
      // Set meta description
      const campaignDesc = t('seo.campaign.description', 'Join this exclusive {brand} product testing campaign. Apply now to test {name} and share your authentic review.')
        .replace('{brand}', campaign.brand)
        .replace('{name}', campaign.name);
      
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute('content', campaignDesc);
      } else {
        const meta = document.createElement('meta');
        meta.name = 'description';
        meta.content = campaignDesc;
        document.head.appendChild(meta);
      }

      // Set Open Graph tags
      const setOgTag = (property: string, content: string) => {
        let tag = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement;
        if (!tag) {
          tag = document.createElement('meta');
          tag.setAttribute('property', property);
          document.head.appendChild(tag);
        }
        tag.setAttribute('content', content);
      };

      setOgTag('og:title', campaignTitle);
      setOgTag('og:description', campaign.description || campaignDesc);
      setOgTag('og:url', window.location.href);
      setOgTag('og:type', 'website');
      if (campaign.bannerImageUrl) {
        setOgTag('og:image', campaign.bannerImageUrl);
      }
      
      // Twitter Card tags
      const setTwitterTag = (name: string, content: string) => {
        let tag = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement;
        if (!tag) {
          tag = document.createElement('meta');
          tag.name = name;
          document.head.appendChild(tag);
        }
        tag.content = content;
      };
      
      setTwitterTag('twitter:card', 'summary_large_image');
      setTwitterTag('twitter:title', campaignTitle);
      setTwitterTag('twitter:description', campaign.description || campaignDesc);
      if (campaign.bannerImageUrl) {
        setTwitterTag('twitter:image', campaign.bannerImageUrl);
      }
    }
  }, [campaign, language, t]);

  if (!id) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2">{t('campaign.detail.invalidCampaign')}</h3>
          <p className="text-muted-foreground mb-4">The campaign ID is missing or invalid.</p>
          <Button onClick={() => setLocation("/discover")} data-testid="button-back-to-discovery">
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back to Discovery
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        {/* Loading Navigation */}
        <nav className="bg-card border-b border-border sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center space-x-4">
                <Skeleton className="h-8 w-24" />
              </div>
              <Skeleton className="h-8 w-16" />
            </div>
          </div>
        </nav>

        {/* Loading Hero */}
        <div className="relative h-96">
          <Skeleton className="w-full h-full" />
          <div className="absolute inset-0 bg-black/50 flex items-end">
            <div className="max-w-7xl mx-auto px-4 pb-8 w-full">
              <Skeleton className="h-8 w-3/4 mb-4" />
              <Skeleton className="h-6 w-1/2" />
            </div>
          </div>
        </div>

        {/* Loading Content */}
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-6 w-1/3" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-4 w-full mb-2" />
                    <Skeleton className="h-4 w-2/3" />
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <Skeleton className="h-6 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-32 w-full" />
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2" data-testid="text-error-title">
            {t('campaign.detail.notFound')}
          </h3>
          <p className="text-muted-foreground mb-4" data-testid="text-error-description">
            The campaign you're looking for doesn't exist or has been removed.
          </p>
          <Button onClick={() => setLocation("/discover")} data-testid="button-back-to-discovery">
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back to Discovery
          </Button>
        </div>
      </div>
    );
  }

  const slotsProgress = ((campaign.slotsTotal - campaign.slotsRemaining) / campaign.slotsTotal) * 100;

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="bg-card border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                onClick={() => setLocation("/discover")}
                data-testid="button-back"
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <button onClick={() => setLocation("/")}>
                <img
                  src={logoImage}
                  alt="VeriCrew"
                  className="h-8 cursor-pointer"
                  data-testid="brand-logo"
                />
              </button>
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleShare}
                data-testid="button-share"
              >
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </Button>
              {isAuthenticated ? (
                <Button
                  variant="ghost"
                  onClick={() => setLocation("/crew")}
                  data-testid="button-dashboard"
                >
                  <User className="h-4 w-4 mr-2" />
                  Dashboard
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => setLocation("/")}
                  data-testid="button-login"
                >
                  Login
                </Button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative h-96 overflow-hidden">
        {campaign.bannerImageUrl ? (
          <img
            src={campaign.bannerImageUrl}
            alt={campaign.name}
            className="w-full h-full object-cover cursor-pointer"
            onClick={() => imageGallery.length > 0 && setShowImageModal(true)}
            data-testid="campaign-hero-image"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
            <div className="text-center">
              <Gift className="h-24 w-24 text-primary mx-auto mb-4" />
              <span className="text-2xl font-bold text-primary">{campaign.brand}</span>
            </div>
          </div>
        )}
        
        {/* Hero Overlay */}
        <div className="absolute inset-0 bg-black/50 flex items-end">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 w-full">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between">
              <div className="mb-4 lg:mb-0">
                <div className="flex items-center space-x-2 mb-2">
                  <Badge variant="secondary" data-testid="campaign-brand-badge">
                    {campaign.brand}
                  </Badge>
                  <Badge variant="outline" className="text-white border-white/30">
                    {campaign.product?.category}
                  </Badge>
                  {timeData?.isUrgent && (
                    <Badge variant="destructive" data-testid="badge-urgent">
                      <Clock className="h-3 w-3 mr-1" />
                      Urgent
                    </Badge>
                  )}
                </div>
                <h1 
                  className="text-3xl lg:text-4xl font-bold text-white mb-2"
                  data-testid="campaign-name"
                >
                  {campaign.name}
                </h1>
                <p 
                  className="text-white/90 text-lg max-w-2xl"
                  data-testid="campaign-description"
                >
                  {campaign.description}
                </p>
              </div>
              
              {/* Quick Stats */}
              <div className="flex space-x-6 text-white">
                <div className="text-center">
                  <div className="text-2xl font-bold" data-testid="slots-remaining">
                    {campaign.slotsRemaining}
                  </div>
                  <div className="text-sm text-white/80">Slots Left</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold" data-testid="application-deadline">
                    {timeData ? getTimeLabel(timeData) : 'Loading...'}
                  </div>
                  <div className="text-sm text-white/80">To Apply</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">{campaign.testingPeriodDays || 14}</div>
                  <div className="text-sm text-white/80">Days Testing</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* View Gallery Button */}
        {imageGallery.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="absolute top-4 right-4 bg-black/50 border-white/30 text-white hover:bg-white hover:text-black"
            onClick={() => setShowImageModal(true)}
            data-testid="button-view-gallery"
          >
            <ImageIcon className="h-4 w-4 mr-2" />
            View Gallery ({imageGallery.length})
          </Button>
        )}
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content Column */}
          <div className="lg:col-span-2">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
                <TabsTrigger value="product" data-testid="tab-product">Product</TabsTrigger>
                <TabsTrigger value="reviews" data-testid="tab-reviews">Reviews</TabsTrigger>
                <TabsTrigger value="timeline" data-testid="tab-timeline">Timeline</TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-6">
                {/* Campaign Details */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Sparkles className="h-5 w-5 mr-2" />
                      Campaign Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-center space-x-3">
                        <MapPin className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <div className="font-medium">Region</div>
                          <div className="text-sm text-muted-foreground" data-testid="campaign-region">
                            {campaign.region}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <div className="font-medium">Application Deadline</div>
                          <div className="text-sm text-muted-foreground" data-testid="campaign-deadline-full">
                            {format(new Date(campaign.applicationEnd), 'PPP')}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Users className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <div className="font-medium">Total Slots</div>
                          <div className="text-sm text-muted-foreground" data-testid="campaign-total-slots">
                            {campaign.slotsTotal} testers needed
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Timer className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <div className="font-medium">Testing Period</div>
                          <div className="text-sm text-muted-foreground">
                            {campaign.testingPeriodDays || 14} days
                          </div>
                        </div>
                      </div>
                    </div>

                    {campaign.perks && campaign.perks.length > 0 && (
                      <div>
                        <h4 className="font-medium mb-2 flex items-center">
                          <Gift className="h-4 w-4 mr-2" />
                          Campaign Perks
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {campaign.perks.map((perk, index) => (
                            <Badge key={index} variant="secondary" data-testid={`perk-${index}`}>
                              {perk}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Eligibility Check */}
                {isAuthenticated && eligibilityCheck && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <Target className="h-5 w-5 mr-2" />
                        Eligibility Check
                        <Badge 
                          variant={eligibilityCheck.isEligible ? "default" : "secondary"} 
                          className="ml-2"
                          data-testid="eligibility-score"
                        >
                          {eligibilityCheck.score}% Match
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid gap-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            {eligibilityCheck.profileCompleted ? (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            ) : (
                              <XCircle className="h-4 w-4 text-destructive" />
                            )}
                            <span>Profile Completed</span>
                          </div>
                          {!eligibilityCheck.profileCompleted && (
                            <Button variant="link" size="sm" onClick={() => setLocation("/onboarding")}>
                              Complete Profile
                            </Button>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          {eligibilityCheck.locationMatch ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-destructive" />
                          )}
                          <span>Location Match</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          {eligibilityCheck.skinTypeMatch ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-destructive" />
                          )}
                          <span>Skin Type Match</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          {eligibilityCheck.concerns ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-destructive" />
                          )}
                          <span>Skin Concerns Match</span>
                        </div>
                      </div>
                      {!eligibilityCheck.isEligible && (
                        <div className="p-3 bg-muted rounded-lg">
                          <p className="text-sm text-muted-foreground">
                            Complete your profile to improve your eligibility and apply to more campaigns.
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* Product Tab */}
              <TabsContent value="product" className="space-y-6">
                {campaign.product && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <Package className="h-5 w-5 mr-2" />
                        Product Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-start space-x-4">
                        {campaign.product.imageUrl && (
                          <img
                            src={campaign.product.imageUrl}
                            alt={campaign.product.name}
                            className="w-24 h-24 object-cover rounded-lg cursor-pointer"
                            onClick={() => imageGallery.length > 0 && setShowImageModal(true)}
                            data-testid="product-image"
                          />
                        )}
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold" data-testid="product-name">
                            {campaign.product.name}
                          </h3>
                          <Badge variant="outline" className="mt-1">
                            {campaign.product.category}
                          </Badge>
                        </div>
                      </div>

                      {campaign.product.targetSkinTypes && (
                        <div>
                          <h4 className="font-medium mb-2">Suitable for Skin Types:</h4>
                          <div className="flex flex-wrap gap-2">
                            {campaign.product.targetSkinTypes.map((type, index) => (
                              <Badge key={index} variant="secondary" data-testid={`skin-type-${index}`}>
                                {type.charAt(0).toUpperCase() + type.slice(1)}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {campaign.product.targetConcerns && (
                        <div>
                          <h4 className="font-medium mb-2">Addresses Concerns:</h4>
                          <div className="flex flex-wrap gap-2">
                            {campaign.product.targetConcerns.map((concern, index) => (
                              <Badge key={index} variant="secondary" data-testid={`concern-${index}`}>
                                {concern.charAt(0).toUpperCase() + concern.slice(1)}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* Reviews Tab */}
              <TabsContent value="reviews" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <MessageSquare className="h-5 w-5 mr-2" />
                      Community Reviews
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {MOCK_REVIEWS.length > 0 ? (
                      <div className="space-y-4">
                        {MOCK_REVIEWS.map((review) => (
                          <div key={review.id} className="border rounded-lg p-4">
                            <div className="flex items-start space-x-3">
                              <Avatar className="w-10 h-10">
                                <AvatarImage src={review.userAvatar || undefined} />
                                <AvatarFallback>{review.userName.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <div className="flex-1">
                                <div className="flex items-center space-x-2 mb-1">
                                  <span className="font-medium">{review.userName}</span>
                                  <div className="flex items-center">
                                    {Array.from({ length: 5 }).map((_, i) => (
                                      <Star
                                        key={i}
                                        className={`h-4 w-4 ${
                                          i < review.rating ? 'text-yellow-400 fill-current' : 'text-muted-foreground'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                  <span className="text-sm text-muted-foreground">
                                    {format(new Date(review.date), 'MMM dd, yyyy')}
                                  </span>
                                </div>
                                <p className="text-sm text-muted-foreground mb-2">{review.productName}</p>
                                <p className="text-sm">{review.review}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h4 className="text-lg font-semibold mb-2">No Reviews Yet</h4>
                        <p className="text-muted-foreground">Be the first to test and review this product!</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Timeline Tab */}
              <TabsContent value="timeline" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Clock className="h-5 w-5 mr-2" />
                      Campaign Timeline
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0 w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                          <Check className="h-4 w-4 text-primary-foreground" />
                        </div>
                        <div>
                          <h4 className="font-medium">Campaign Launch</h4>
                          <p className="text-sm text-muted-foreground">
                            {format(new Date(campaign.applicationStart), 'PPP')}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">Applications opened</p>
                        </div>
                      </div>

                      <div className="flex items-start space-x-4">
                        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                          canApply ? 'bg-primary' : 'bg-muted'
                        }`}>
                          <Clock className="h-4 w-4 text-primary-foreground" />
                        </div>
                        <div>
                          <h4 className="font-medium">Application Deadline</h4>
                          <p className="text-sm text-muted-foreground">
                            {format(new Date(campaign.applicationEnd), 'PPP')}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {timeData ? getTimeLabel(timeData) : 'Loading...'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0 w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                          <Truck className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div>
                          <h4 className="font-medium">Product Shipping</h4>
                          <p className="text-sm text-muted-foreground">
                            Products will be shipped to selected testers
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">After application review</p>
                        </div>
                      </div>

                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0 w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                          <Award className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div>
                          <h4 className="font-medium">Testing & Review</h4>
                          <p className="text-sm text-muted-foreground">
                            {campaign.testingPeriodDays || 14} days testing period
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">Submit detailed reviews and earn rewards</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Application Card */}
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="h-5 w-5 mr-2" />
                  Application Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Slots Progress */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Slot Availability</span>
                    <span className="text-sm text-muted-foreground" data-testid="slots-progress-text">
                      {campaign.slotsTotal - campaign.slotsRemaining} of {campaign.slotsTotal} filled
                    </span>
                  </div>
                  <Progress value={slotsProgress} className="h-2" data-testid="slots-progress-bar" />
                  <p className="text-xs text-muted-foreground mt-1">
                    {campaign.slotsRemaining} slots remaining
                  </p>
                </div>

                {/* Status Information */}
                {applicationStatus && (
                  <div className={`p-3 rounded-lg border ${
                    canApply 
                      ? 'bg-primary/5 border-primary/20' 
                      : 'bg-muted/5 border-muted'
                  }`}>
                    <div className="text-center">
                      {canApply ? (
                        <>
                          <div className="text-2xl font-bold text-primary" data-testid="countdown-timer">
                            {timeData ? getTimeLabel(timeData) : 'Loading...'}
                          </div>
                          <div className="text-sm text-muted-foreground">to apply</div>
                        </>
                      ) : (
                        <>
                          <div className="text-lg font-semibold text-muted-foreground" data-testid="application-status">
                            {getStatusMessage(applicationStatus.statusReason, campaign.slotsRemaining)}
                          </div>
                          <div className="text-sm text-muted-foreground mt-1">
                            {getStatusDescription(applicationStatus.statusReason)}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* Application Form */}
                {isAuthenticated ? (
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={applicationForm.acceptsTerms}
                          onChange={(e) => setApplicationForm(prev => ({
                            ...prev,
                            acceptsTerms: e.target.checked
                          }))}
                          className="rounded"
                          data-testid="checkbox-accept-terms"
                        />
                        <span className="text-sm">I accept the terms and conditions</span>
                      </label>
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={applicationForm.marketingOptIn}
                          onChange={(e) => setApplicationForm(prev => ({
                            ...prev,
                            marketingOptIn: e.target.checked
                          }))}
                          className="rounded"
                          data-testid="checkbox-marketing-opt-in"
                        />
                        <span className="text-sm">I'd like to receive marketing updates (optional)</span>
                      </label>
                    </div>

                    <Button
                      className="w-full"
                      onClick={handleApplication}
                      disabled={!canApply || !applicationForm.acceptsTerms || applyMutation.isPending}
                      data-testid="button-apply"
                    >
                      {applyMutation.isPending ? (
                        <div className="flex items-center">
                          <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2" />
                          Submitting...
                        </div>
                      ) : !canApply ? (
                        applicationStatus ? getStatusMessage(applicationStatus.statusReason, campaign.slotsRemaining) : "Cannot Apply"
                      ) : (
                        <>
                          Apply Now
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </>
                      )}
                    </Button>

                    <p className="text-xs text-muted-foreground text-center">
                      By applying, you agree to our terms of service and privacy policy.
                    </p>
                  </div>
                ) : (
                  <div className="text-center">
                    <Button onClick={() => setLocation("/")} className="w-full" data-testid="button-login-to-apply">
                      Login to Apply
                    </Button>
                    <p className="text-xs text-muted-foreground mt-2">
                      Create a free account to join this campaign
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Related Campaigns */}
            {relatedCampaigns.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Eye className="h-5 w-5 mr-2" />
                    Related Campaigns
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {relatedCampaigns.map((related) => (
                      <div
                        key={related.id}
                        className="p-3 border rounded-lg hover:shadow-md transition-shadow cursor-pointer"
                        onClick={() => setLocation(`/campaigns/${related.id}`)}
                        data-testid={`related-campaign-${related.id}`}
                      >
                        <div className="flex items-start space-x-3">
                          {related.bannerImageUrl && (
                            <img
                              src={related.bannerImageUrl}
                              alt={related.name}
                              className="w-12 h-12 object-cover rounded"
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-sm line-clamp-1">{related.name}</h4>
                            <p className="text-xs text-muted-foreground">{related.brand}</p>
                            <div className="flex items-center space-x-2 mt-1">
                              <Badge variant="outline" className="text-xs">
                                {related.slotsRemaining} slots
                              </Badge>
                              {related.perks && (
                                <Badge variant="secondary" className="text-xs">
                                  {related.perks.length} perks
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Button 
                    variant="outline" 
                    className="w-full mt-4"
                    onClick={() => setLocation("/discover")}
                    data-testid="button-explore-more"
                  >
                    Explore More Campaigns
                    <ExternalLink className="h-4 w-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Image Gallery Modal */}
      <Dialog open={showImageModal} onOpenChange={setShowImageModal}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Campaign Gallery</DialogTitle>
            <DialogDescription>
              View all images for {campaign.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {imageGallery.length > 0 && (
              <div className="relative">
                <img
                  src={imageGallery[selectedImageIndex].url}
                  alt={imageGallery[selectedImageIndex].alt}
                  className="w-full h-96 object-cover rounded-lg"
                  data-testid="modal-main-image"
                />
                {imageGallery.length > 1 && (
                  <div className="flex justify-center mt-4 space-x-2">
                    {imageGallery.map((image, index) => (
                      <button
                        key={index}
                        onClick={() => setSelectedImageIndex(index)}
                        className={`relative w-16 h-16 rounded overflow-hidden border-2 ${
                          selectedImageIndex === index ? 'border-primary' : 'border-transparent'
                        }`}
                        data-testid={`gallery-thumbnail-${index}`}
                      >
                        <img
                          src={image.url}
                          alt={image.alt}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}