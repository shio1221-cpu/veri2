import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useEffect } from "react";
import LanguageToggle from "@/components/LanguageToggle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest } from "@/lib/queryClient";
import ShippingModal from "@/components/ShippingModal";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { profileSetupSchema, type ProfileSetup } from "@shared/schema";
import logoImage from "@assets/11_1757763754936.png";
import { validateCompleteAddress, validatePostalCode, getAddressHints, type AddressData } from "@/lib/addressValidation";
import PersonalizedRecommendations from "@/components/PersonalizedRecommendations";
import { 
  Info, 
  Settings, 
  LogOut, 
  MapPin, 
  Leaf, 
  Star, 
  Edit, 
  AlertTriangle, 
  Loader2, 
  Save, 
  Trophy, 
  ArrowRight, 
  Medal, 
  Flame, 
  Package, 
  Clock, 
  History,
  CheckCircle2,
  AlertCircle,
  Home,
  Heart,
  Sparkles,
  TrendingUp
} from "lucide-react";

// Gamification interfaces
interface GamificationStatus {
  totalPoints: number;
  currentTier: string;
  tierInfo: {
    min: number;
    max: number | null;
    name: string;
    color: string;
    icon: string;
  };
  nextTier: string | null;
  nextTierInfo: {
    min: number;
    max: number | null;
    name: string;
    color: string;
    icon: string;
  } | null;
  progressToNextTier: number;
  currentStreak: number;
  longestStreak: number;
  achievements: Array<{
    achievement: {
      id: string;
      key: string;
      name: string;
      description: string;
      icon: string;
      color: string;
      points: number;
      category: string;
    };
    earnedAt: string;
  }>;
  recentTransactions: Array<{
    id: string;
    points: number;
    reason: string;
    referenceType: string;
    createdAt: string;
  }>;
}

// Personalized Recommendations Component
function PersonalizedRecommendations() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch brand-based recommendations
  const { data: recommendationsData, isLoading: isLoadingRecommendations } = useQuery({
    queryKey: ['/api/crew/recommendations'],
    retry: false,
  });

  // Fetch satisfied brands for display
  const { data: satisfiedBrandsData } = useQuery({
    queryKey: ['/api/crew/satisfied-brands'],
    retry: false,
  });

  // Apply to campaign mutation
  const applyToCampaignMutation = useMutation({
    mutationFn: async (campaignId: string) => {
      return apiRequest(`/api/campaigns/${campaignId}/apply`, {
        method: 'POST',
      });
    },
    onSuccess: () => {
      toast({
        title: "캠페인 신청 완료!",
        description: "캠페인 신청이 성공적으로 완료되었습니다.",
      });
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/crew/campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['/api/crew/recommendations'] });
    },
    onError: (error: any) => {
      const message = error?.message || "캠페인 신청 중 오류가 발생했습니다.";
      toast({
        title: "신청 실패",
        description: message,
        variant: "destructive",
      });
    },
  });

  const recommendations = recommendationsData?.recommendations || [];
  const satisfiedBrands = satisfiedBrandsData?.brands || [];

  if (isLoadingRecommendations) {
    return (
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Sparkles className="h-5 w-5 text-primary animate-pulse" />
            <span>나만을 위한 추천</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map(i => (
              <div key={i} className="space-y-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-20 w-full" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mb-8" data-testid="card-recommendations">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2" data-testid="text-recommendations-title">
          <Sparkles className="h-5 w-5 text-primary" />
          <span>나만을 위한 추천</span>
          <Badge variant="secondary" className="bg-gradient-to-r from-purple-100 to-pink-100 text-purple-800 border-purple-200">
            <Heart className="h-3 w-3 mr-1" />
            개인화됨
          </Badge>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          당신이 만족했던 브랜드의 새로운 캠페인을 추천드려요
        </p>
      </CardHeader>
      <CardContent>
        {satisfiedBrands.length > 0 && (
          <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 rounded-lg border border-purple-200/50 dark:border-purple-800/30">
            <div className="flex items-center space-x-2 mb-2">
              <TrendingUp className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-800 dark:text-purple-200">
                만족도 높은 브랜드: {satisfiedBrands.length}개
              </span>
            </div>
            <p className="text-xs text-purple-700 dark:text-purple-300">
              만족도 4점 이상으로 평가한 브랜드들의 새로운 캠페인을 우선 추천합니다
            </p>
          </div>
        )}

        {recommendations.length > 0 ? (
          <div className="space-y-4">
            {recommendations.map((campaign: any) => (
              <div
                key={campaign.id}
                className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                data-testid={`card-recommendation-${campaign.id}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <Badge variant="outline" className="text-xs">
                        {campaign.brandName}
                      </Badge>
                      {campaign.isPremium && (
                        <Badge className="bg-gradient-to-r from-amber-400 to-orange-500 text-white text-xs">
                          Premium
                        </Badge>
                      )}
                    </div>
                    <h3 className="font-semibold text-base mb-2" data-testid={`text-campaign-title-${campaign.id}`}>
                      {campaign.title}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                      {campaign.description}
                    </p>
                    <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                      <span>제품: {campaign.productName}</span>
                      <span>남은 자리: {campaign.slotsRemaining}개</span>
                    </div>
                  </div>
                  <div className="ml-4 flex flex-col items-end space-y-2">
                    {campaign.productImageUrl && (
                      <img 
                        src={campaign.productImageUrl} 
                        alt={campaign.productName}
                        className="w-16 h-16 rounded-lg object-cover"
                      />
                    )}
                    <Button
                      size="sm"
                      onClick={() => applyToCampaignMutation.mutate(campaign.id)}
                      disabled={applyToCampaignMutation.isPending}
                      className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
                      data-testid={`button-apply-${campaign.id}`}
                    >
                      {applyToCampaignMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Heart className="h-4 w-4 mr-1" />
                          신청하기
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="mb-4">
              <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-r from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 flex items-center justify-center">
                <Sparkles className="h-8 w-8 text-purple-500" />
              </div>
            </div>
            <h3 className="text-lg font-semibold mb-2" data-testid="text-no-recommendations">
              추천할 캠페인이 없어요
            </h3>
            <p className="text-muted-foreground text-sm mb-4">
              더 많은 리뷰를 작성하면 맞춤 추천을 받을 수 있어요
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.href = '/campaigns'}
              data-testid="button-browse-campaigns"
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              캠페인 둘러보기
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function CrewDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, language } = useTranslation();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [showShippingModal, setShowShippingModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<any>(null);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [addressValidation, setAddressValidation] = useState<{
    isValid: boolean;
    errors: Record<string, string>;
    score: number;
  }>({ isValid: false, errors: {}, score: 0 });
  
  
  // Set SEO meta tags
  useEffect(() => {
    // Set localized page title and meta description
    document.title = (t as any)('seo.crew.title', 'Crew Dashboard | VeriCrew');
    
    // Set HTML lang attribute
    document.documentElement.lang = language === 'ko' ? 'ko' : 'en';
    
    // Set meta description
    const pageDesc = (t as any)('seo.crew.description', 'Track your testing campaigns, submit reviews, and manage your VeriCrew activities from your personal dashboard.');
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', pageDesc);
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = pageDesc;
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

    setOgTag('og:title', (t as any)('seo.crew.title', 'Crew Dashboard | VeriCrew'));
    setOgTag('og:description', pageDesc);
    setOgTag('og:url', window.location.href);
    setOgTag('og:type', 'website');
    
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
    setTwitterTag('twitter:title', (t as any)('seo.crew.title', 'Crew Dashboard | VeriCrew'));
    setTwitterTag('twitter:description', pageDesc);
    setTwitterTag('twitter:image', logoImage);
  }, [language, t]);
  
  const form = useForm<ProfileSetup>({
    resolver: zodResolver(profileSetupSchema),
    defaultValues: {
      skinType: (user?.skinType as "dry" | "oily" | "combination" | "normal" | "sensitive") || "normal",
      skinConcerns: (user?.skinConcerns as ("acne" | "pores" | "wrinkles" | "firmness" | "pigmentation" | "redness" | "dullness" | "texture" | "dehydration")[]) || [],
      birthYear: user?.birthYear || undefined,
      birthMonth: user?.birthMonth || undefined,
      country: user?.country || "",
      state: user?.state || "",
      city: user?.city || "",
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileSetup) => {
      const response = await apiRequest("POST", "/api/profile/setup", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Profile Updated',
        description: '프로필이 성공적으로 업데이트되었습니다!',
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setShowEditProfile(false);
      // 대시보드로 리디렉션 (이미 대시보드에 있으므로 모달만 닫음)
    },
    onError: (error: any) => {
      toast({
        title: (t as any)('msg.profileUpdateFailed', 'Update Failed'), 
        description: error.message || (t as any)('msg.profileUpdateFailed', 'Failed to update profile'),
        variant: "destructive",
      });
    },
  });

  const { data: campaigns, isLoading } = useQuery({
    queryKey: ["/api/crew/campaigns"],
    retry: false,
  });

  const { data: gamificationStatus, isLoading: gamificationLoading } = useQuery<GamificationStatus>({
    queryKey: ["/api/gamification/status"],
    retry: false,
  });

  const handleShippingConfirm = (assignmentId: string) => {
    setSelectedAssignment(assignmentId);
    setShowShippingModal(true);
  };

  const handleReviewSubmit = (assignmentId: string) => {
    setLocation(`/review/${assignmentId}`);
  };

  const handleStartSkinQuiz = () => {
    setLocation('/app/skin-quiz');
  };

  // Helper functions for gamification
  const getTierColor = (tier: string) => {
    const colors: { [key: string]: string } = {
      bronze: "bg-amber-100 text-amber-800 border-amber-300",
      silver: "bg-gray-100 text-gray-800 border-gray-300",
      gold: "bg-yellow-100 text-yellow-800 border-yellow-300",
      platinum: "bg-slate-100 text-slate-800 border-slate-300",
      diamond: "bg-blue-100 text-blue-800 border-blue-300",
    };
    return colors[tier] || colors.bronze;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getPointReasonText = (reason: string) => {
    const reasons: { [key: string]: string } = {
      PROFILE_COMPLETED: (t as any)('gamification.points.profileCompleted'),
      REVIEW_SUBMITTED: (t as any)('gamification.points.reviewSubmitted'),
      COMMUNITY_POST: (t as any)('gamification.points.communityPost'),
      COMMUNITY_COMMENT: (t as any)('gamification.points.communityComment'),
      DAILY_LOGIN: (t as any)('gamification.points.dailyLogin'),
      ACHIEVEMENT_EARNED: (t as any)('gamification.points.achievementEarned'),
    };
    return reasons[reason] || reason;
  };

  if (isLoading || gamificationLoading) {
    return (
      <div className="min-h-screen bg-background">
        {/* 🚨 사용자 제안: 로딩 중에도 중복 헤더 제거 - AppShell에서 통합 헤더 제공 */}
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
      {/* 🚨 사용자 제안: 중복 헤더 제거 - AppShell에서 통합 헤더 제공 */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-page-title">
            {(t as any)('crew.title', 'My Dashboard')}
          </h1>
          <p className="text-muted-foreground" data-testid="text-page-description">
            {(t as any)('crew.subtitle')}
          </p>
        </div>

        {/* Profile Summary Card - 온보딩 설문 정보 상세 표시 */}
        <div className="bg-gradient-to-r from-primary/10 to-accent/10 rounded-lg p-6 mb-8">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-6 flex-1">
              <div className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center">
                <span className="text-xl font-bold text-primary" data-testid="text-user-initials">
                  {user?.firstName?.[0]}{user?.lastName?.[0]}
                </span>
              </div>
              
              <div className="flex-1 space-y-4">
                {/* 기본 정보 */}
                <div>
                  <h2 className="text-xl font-semibold text-foreground mb-1" data-testid="text-user-name">
                    {user?.firstName} {user?.lastName}
                  </h2>
                  {user?.birthYear && user?.birthMonth && (
                    <p className="text-sm text-muted-foreground mb-2">
                      생년월일: {user.birthYear}년 {user.birthMonth}월
                    </p>
                  )}
                </div>

                {/* 배송 주소 정보 */}
                <div className="bg-white/50 dark:bg-gray-800/30 rounded-md p-3 border border-blue-200/30">
                  <div className="flex items-center mb-2">
                    <MapPin className="h-4 w-4 mr-2 text-blue-600" />
                    <span className="font-medium text-foreground">배송 주소</span>
                  </div>
                  <div className="space-y-1">
                    {user?.streetAddress && (
                      <p className="text-foreground font-medium text-sm">{user.streetAddress}</p>
                    )}
                    <p className="text-foreground" data-testid="text-user-location">
                      {user?.city}{user?.state ? `, ${user.state}` : ''}{user?.country ? `, ${user.country}` : ''}
                    </p>
                    {user?.postalCode && (
                      <p className="text-sm text-muted-foreground">{user.postalCode}</p>
                    )}
                    <div className="flex items-center text-xs mt-1">
                      {user?.addressVerified ? (
                        <div className="flex items-center text-green-600">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          주소 인증 완료
                        </div>
                      ) : (
                        <div className="flex items-center text-amber-600">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          주소 인증 필요
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 피부 정보 */}
                <div className="bg-white/50 dark:bg-gray-800/30 rounded-md p-3 border border-green-200/30">
                  <div className="flex items-center mb-2">
                    <Leaf className="h-4 w-4 mr-2 text-green-600" />
                    <span className="font-medium text-foreground">피부 정보</span>
                  </div>
                  <div className="space-y-2">
                    {/* 피부 타입 */}
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-muted-foreground">피부 타입:</span>
                      <span className="inline-flex items-center px-2 py-1 rounded-full bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 text-sm font-medium" data-testid="text-skin-type">
                        {user?.skinType && t(`crew.skinType.${user.skinType}`)} 피부
                      </span>
                    </div>
                    
                    {/* 피부 고민 */}
                    {user?.skinConcerns && user?.skinConcerns.length > 0 && (
                      <div>
                        <span className="text-sm text-muted-foreground">피부 고민:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {user.skinConcerns.map((concern, index) => (
                            <span 
                              key={concern}
                              className="inline-flex items-center px-2 py-1 rounded-full bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200 text-xs"
                              data-testid={`skin-concern-${index}`}
                            >
                              {concern === 'acne' && '여드름/트러블'}
                              {concern === 'pores' && '모공'}
                              {concern === 'wrinkles' && '주름/잔주름'}
                              {concern === 'firmness' && '탄력'}
                              {concern === 'pigmentation' && '색소침착/기미'}
                              {concern === 'redness' && '홍조/민감함'}
                              {concern === 'dullness' && '칙칙함'}
                              {concern === 'texture' && '피부결'}
                              {concern === 'dehydration' && '수분부족'}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <Dialog open={showEditProfile} onOpenChange={setShowEditProfile}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" data-testid="button-edit-profile">
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Edit Profile</DialogTitle>
                  <DialogDescription className="text-sm text-muted-foreground flex items-center">
                    <AlertTriangle className="h-4 w-4 text-amber-500 mr-2" />
                    Update your information to ensure accurate product delivery
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={form.handleSubmit((data) => updateProfileMutation.mutate(data as ProfileSetup))} className="space-y-6 mt-4">
                  {/* 주소 확인 섹션 - 강조된 UI */}
                  <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
                    <h3 className="text-lg font-semibold text-foreground mb-3 flex items-center">
                      <MapPin className="h-5 w-5 mr-2 text-blue-600" />
                      Shipping Address
                    </h3>
                    
                    {/* 현재 주소 표시 - 상세 정보 포함 */}
                    <div className="bg-white dark:bg-gray-900 border rounded-md p-3 mb-4">
                      <p className="text-sm font-medium text-muted-foreground mb-2">Current Shipping Address:</p>
                      <div className="space-y-1">
                        {user?.streetAddress && (
                          <p className="text-foreground font-medium">{user.streetAddress}</p>
                        )}
                        <p className="text-foreground">
                          {user?.city}{user?.state ? `, ${user.state}` : ''}{user?.country ? `, ${user.country}` : ''}
                        </p>
                        {user?.postalCode && (
                          <p className="text-sm text-muted-foreground">{user.postalCode}</p>
                        )}
                        {user?.addressVerified ? (
                          <div className="flex items-center text-green-600 text-xs mt-2">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            주소 인증 완료
                          </div>
                        ) : (
                          <div className="flex items-center text-amber-600 text-xs mt-2">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            주소 인증 필요
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* 배송 안내 문구 */}
                    <div className="flex items-start space-x-2 text-sm text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/30 p-3 rounded-md">
                      <div className="text-lg">📦</div>
                      <p className="font-medium">
                        배송을 위해 정확한 주소가 맞는지 꼭 확인해주세요
                      </p>
                    </div>
                  </div>
                  
                  {/* 주소 검증 시스템 - 새로운 구현 */}
                  <div className="space-y-6">
                    {/* 주소 완성도 표시 */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-2">
                        <div className={`h-3 w-3 rounded-full ${addressValidation.score >= 80 ? 'bg-green-500' : addressValidation.score >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}></div>
                        <span className="text-sm font-medium">Address Completeness: {addressValidation.score}%</span>
                      </div>
                      {addressValidation.isValid && (
                        <div className="flex items-center text-green-600 text-sm">
                          <CheckCircle2 className="h-4 w-4 mr-1" />
                          Address Verified
                        </div>
                      )}
                    </div>

                    {/* 국가 입력 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="country" className="flex items-center">
                          Country *
                          {addressValidation.errors.country && <AlertCircle className="h-3 w-3 ml-1 text-destructive" />}
                        </Label>
                        <Input
                          id="country"
                          placeholder="e.g., South Korea, United States"
                          {...form.register("country", {
                            onChange: (e) => {
                              const country = e.target.value;
                              const currentFormData = form.getValues();
                              const addressData: AddressData = {
                                country,
                                state: currentFormData.state || '',
                                city: currentFormData.city || '',
                                streetAddress: currentFormData.streetAddress || '',
                                postalCode: currentFormData.postalCode || ''
                              };
                              const validation = validateCompleteAddress(addressData);
                              setAddressValidation(validation);
                            }
                          })}
                          className={addressValidation.errors.country ? "border-destructive" : ""}
                        />
                        {addressValidation.errors.country && (
                          <p className="text-sm text-destructive mt-1">{addressValidation.errors.country}</p>
                        )}
                      </div>
                      
                      {/* 주/도 입력 */}
                      <div>
                        <Label htmlFor="state">
                          {form.watch('country') ? getAddressHints(form.watch('country')).stateLabel : 'State/Province'}
                        </Label>
                        <Input
                          id="state"
                          placeholder={form.watch('country') ? getAddressHints(form.watch('country')).statePlaceholder : "Enter state or province"}
                          {...form.register("state", {
                            onChange: (e) => {
                              const currentFormData = form.getValues();
                              const addressData: AddressData = {
                                country: currentFormData.country || '',
                                state: e.target.value,
                                city: currentFormData.city || '',
                                streetAddress: currentFormData.streetAddress || '',
                                postalCode: currentFormData.postalCode || ''
                              };
                              const validation = validateCompleteAddress(addressData);
                              setAddressValidation(validation);
                            }
                          })}
                        />
                      </div>
                    </div>

                    {/* 도시 및 상세 주소 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="city" className="flex items-center">
                          City *
                          {addressValidation.errors.city && <AlertCircle className="h-3 w-3 ml-1 text-destructive" />}
                        </Label>
                        <Input
                          id="city"
                          placeholder="Enter your city"
                          {...form.register("city", {
                            onChange: (e) => {
                              const currentFormData = form.getValues();
                              const addressData: AddressData = {
                                country: currentFormData.country || '',
                                state: currentFormData.state || '',
                                city: e.target.value,
                                streetAddress: currentFormData.streetAddress || '',
                                postalCode: currentFormData.postalCode || ''
                              };
                              const validation = validateCompleteAddress(addressData);
                              setAddressValidation(validation);
                            }
                          })}
                          className={addressValidation.errors.city ? "border-destructive" : ""}
                        />
                        {addressValidation.errors.city && (
                          <p className="text-sm text-destructive mt-1">{addressValidation.errors.city}</p>
                        )}
                      </div>

                      {/* 우편번호 */}
                      <div>
                        <Label htmlFor="postalCode" className="flex items-center">
                          {form.watch('country') ? getAddressHints(form.watch('country')).postalCodeLabel : 'Postal Code'} *
                          {addressValidation.errors.postalCode && <AlertCircle className="h-3 w-3 ml-1 text-destructive" />}
                        </Label>
                        <Input
                          id="postalCode"
                          placeholder={form.watch('country') ? getAddressHints(form.watch('country')).postalCodePlaceholder : "Enter postal code"}
                          {...form.register("postalCode", {
                            onChange: (e) => {
                              const currentFormData = form.getValues();
                              const addressData: AddressData = {
                                country: currentFormData.country || '',
                                state: currentFormData.state || '',
                                city: currentFormData.city || '',
                                streetAddress: currentFormData.streetAddress || '',
                                postalCode: e.target.value
                              };
                              const validation = validateCompleteAddress(addressData);
                              setAddressValidation(validation);
                              
                              // 우편번호 실시간 검증
                              if (currentFormData.country && e.target.value) {
                                const postalValidation = validatePostalCode(currentFormData.country, e.target.value);
                                if (!postalValidation.isValid && postalValidation.suggestion) {
                                  // 우편번호 형식 힌트 표시 (toast 대신 inline으로)
                                }
                              }
                            }
                          })}
                          className={addressValidation.errors.postalCode ? "border-destructive" : ""}
                        />
                        {addressValidation.errors.postalCode && (
                          <p className="text-sm text-destructive mt-1">{addressValidation.errors.postalCode}</p>
                        )}
                        {form.watch('country') && form.watch('postalCode') && (() => {
                          const postalValidation = validatePostalCode(form.watch('country'), form.watch('postalCode'));
                          return !postalValidation.isValid && postalValidation.suggestion ? (
                            <p className="text-xs text-amber-600 mt-1">{postalValidation.suggestion}</p>
                          ) : null;
                        })()}
                      </div>
                    </div>

                    {/* 상세 주소 */}
                    <div>
                      <Label htmlFor="streetAddress" className="flex items-center">
                        <Home className="h-4 w-4 mr-1" />
                        Street Address *
                        {addressValidation.errors.streetAddress && <AlertCircle className="h-3 w-3 ml-1 text-destructive" />}
                      </Label>
                      <Input
                        id="streetAddress"
                        placeholder={form.watch('country') ? getAddressHints(form.watch('country')).streetAddressPlaceholder : "Enter complete street address with building number"}
                        {...form.register("streetAddress", {
                          onChange: (e) => {
                            const currentFormData = form.getValues();
                            const addressData: AddressData = {
                              country: currentFormData.country || '',
                              state: currentFormData.state || '',
                              city: currentFormData.city || '',
                              streetAddress: e.target.value,
                              postalCode: currentFormData.postalCode || ''
                            };
                            const validation = validateCompleteAddress(addressData);
                            setAddressValidation(validation);
                          }
                        })}
                        className={addressValidation.errors.streetAddress ? "border-destructive" : ""}
                      />
                      {addressValidation.errors.streetAddress && (
                        <p className="text-sm text-destructive mt-1">{addressValidation.errors.streetAddress}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        Include building number, street name, apartment/unit number if applicable
                      </p>
                    </div>

                    {/* 피부 타입 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  </div>
                  
                  {/* 피부 고민 선택 필드 */}
                  <div>
                    <Label>Skin Concerns (Select up to 3)</Label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                      {[
                        { value: "acne", label: "Acne/Blemishes" },
                        { value: "pores", label: "Large Pores" },
                        { value: "wrinkles", label: "Fine Lines/Wrinkles" },
                        { value: "firmness", label: "Loss of Firmness" },
                        { value: "pigmentation", label: "Dark Spots" },
                        { value: "redness", label: "Redness/Irritation" },
                        { value: "dullness", label: "Dullness" },
                        { value: "texture", label: "Uneven Texture" },
                        { value: "dehydration", label: "Dehydration" }
                      ].map((concern) => (
                        <label key={concern.value} className="flex items-center space-x-2 text-sm">
                          <input
                            type="checkbox"
                            value={concern.value}
                            {...form.register("skinConcerns")}
                            className="rounded border-input"
                          />
                          <span>{concern.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  
                  {/* 생년월일 필드 */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="birthYear">Birth Year</Label>
                      <Input
                        id="birthYear"
                        type="number"
                        placeholder="1990"
                        {...form.register("birthYear", { valueAsNumber: true })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="birthMonth">Birth Month</Label>
                      <select 
                        id="birthMonth"
                        {...form.register("birthMonth", { valueAsNumber: true })}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      >
                        <option value="">Select month</option>
                        {Array.from({ length: 12 }, (_, i) => (
                          <option key={i + 1} value={i + 1}>
                            {new Date(0, i).toLocaleString('en', { month: 'long' })}
                          </option>
                        ))}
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
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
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

        {/* Monthly Skin Quiz Section */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2" data-testid="text-skin-quiz-title">
              <div className="h-8 w-8 rounded-full bg-gradient-to-r from-pink-500 to-violet-500 flex items-center justify-center">
                <span className="text-white text-sm">🧴</span>
              </div>
              <span>이달의 스킨 퀴즈</span>
              <Badge variant="secondary" className="bg-pink-100 text-pink-800 border-pink-200">
                +50 포인트
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-gradient-to-r from-pink-50 to-violet-50 dark:from-pink-950/20 dark:to-violet-950/20 rounded-lg p-6 border border-pink-200/50 dark:border-pink-800/30">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-quiz-description">
                    피부 상태를 체크하고 맞춤 제품을 추천받아보세요
                  </h3>
                  <p className="text-muted-foreground text-sm mb-4" data-testid="text-quiz-benefits">
                    간단한 질문들에 답하면서 현재 피부 상태를 파악하고, AI가 분석한 맞춤형 제품 추천을 받아보세요. 
                    퀴즈 완료 시 50 포인트를 획득하며, 더 정확한 캠페인 매칭이 가능해집니다.
                  </p>
                  
                  {/* Quiz Status Indicator */}
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="flex items-center space-x-2">
                      <div className="h-3 w-3 rounded-full bg-green-500 animate-pulse"></div>
                      <span className="text-sm font-medium text-green-700 dark:text-green-300" data-testid="status-quiz-available">
                        참여 가능
                      </span>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      예상 소요 시간: 3-5분
                    </div>
                  </div>
                  
                  {/* Progress for returning users */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-muted-foreground">이번 달 참여 현황</span>
                      <span className="font-medium">0/1 완료</span>
                    </div>
                    <Progress value={0} className="h-2" />
                  </div>
                </div>
                
                <div className="ml-6 flex flex-col items-center space-y-3">
                  <div className="text-6xl opacity-70">🌟</div>
                  <Button 
                    onClick={handleStartSkinQuiz}
                    className="bg-gradient-to-r from-pink-500 to-violet-500 hover:from-pink-600 hover:to-violet-600 text-white font-medium"
                    data-testid="button-start-quiz"
                  >
                    <ArrowRight className="h-4 w-4 mr-2" />
                    퀴즈 시작하기
                  </Button>
                </div>
              </div>
              
              {/* Additional Information */}
              <div className="mt-6 pt-4 border-t border-pink-200/50 dark:border-pink-800/30">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                  <div className="flex flex-col items-center space-y-1">
                    <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                      <Info className="h-4 w-4 text-blue-600" />
                    </div>
                    <span className="text-xs font-medium text-foreground">맞춤 분석</span>
                    <span className="text-xs text-muted-foreground">AI 기반 피부 분석</span>
                  </div>
                  <div className="flex flex-col items-center space-y-1">
                    <div className="h-8 w-8 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                      <Star className="h-4 w-4 text-purple-600" />
                    </div>
                    <span className="text-xs font-medium text-foreground">매칭 향상</span>
                    <span className="text-xs text-muted-foreground">더 정확한 제품 추천</span>
                  </div>
                  <div className="flex flex-col items-center space-y-1">
                    <div className="h-8 w-8 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                      <Trophy className="h-4 w-4 text-green-600" />
                    </div>
                    <span className="text-xs font-medium text-foreground">포인트 적립</span>
                    <span className="text-xs text-muted-foreground">완료 시 50pt 획득</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Personalized Recommendations Section */}
        <PersonalizedRecommendations />

        {/* Rewards Summary */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2" data-testid="text-rewards-title">
              <Trophy className="h-5 w-5 text-primary" />
              <span>{(t as any)('gamification.title', 'Rewards & Progress')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Points & Tier */}
              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-2xl font-bold text-foreground mb-2" data-testid="text-total-points">
                      {gamificationStatus?.totalPoints?.toLocaleString() || 0} {(t as any)('gamification.totalPoints', 'Points')}
                    </h3>
                    <div className="flex items-center space-x-2">
                      <Badge className={getTierColor(gamificationStatus?.currentTier || "bronze")} data-testid="badge-current-tier">
                        <Medal className="h-4 w-4 mr-2" />
                        {gamificationStatus?.tierInfo?.name || (t as any)('gamification.tier.bronze', 'Bronze Explorer')}
                      </Badge>
                      {gamificationStatus?.nextTierInfo && (
                        <>
                          <ArrowRight className="h-4 w-4 text-muted-foreground" />
                          <Badge variant="outline" className="text-muted-foreground" data-testid="badge-next-tier">
                            <Medal className="h-4 w-4 mr-2" />
                            {gamificationStatus.nextTierInfo.name}
                          </Badge>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-center">
                    <Medal 
                      className="h-16 w-16"
                      style={{ color: gamificationStatus?.tierInfo?.color || '#cd7f32' }}
                    />
                  </div>
                </div>
                
                {gamificationStatus?.nextTierInfo && (
                  <div className="mb-4">
                    <div className="flex justify-between text-sm text-muted-foreground mb-2">
                      <span>{(t as any)('gamification.progressTo', 'Progress to')} {gamificationStatus.nextTierInfo.name}</span>
                      <span data-testid="text-tier-progress">
                        {gamificationStatus.totalPoints}/{gamificationStatus.nextTierInfo.min}
                      </span>
                    </div>
                    <Progress 
                      value={gamificationStatus.progressToNextTier} 
                      className="h-3" 
                      data-testid="progress-tier"
                    />
                    <div className="text-xs text-muted-foreground mt-2">
                      {Math.max(0, gamificationStatus.nextTierInfo.min - gamificationStatus.totalPoints)} {(t as any)('gamification.pointsToGo', 'points to go')}
                    </div>
                  </div>
                )}
              </div>

              {/* Streak */}
              <div className="text-center">
                <div className="mb-4">
                  <Flame className="h-16 w-16 text-orange-500" />
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-1" data-testid="text-current-streak">
                  {gamificationStatus?.currentStreak || 0} Days
                </h3>
                <p className="text-sm text-muted-foreground mb-3">{(t as any)('gamification.currentStreak', 'Current Streak')}</p>
                <div className="text-xs text-muted-foreground">
                  {(t as any)('gamification.bestStreak', 'Best')}: {gamificationStatus?.longestStreak || 0} {(t as any)('gamification.days', 'days')}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Campaign Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-primary mb-2" data-testid="text-active-campaigns">
                {Array.isArray(campaigns) ? campaigns.filter((c: any) => ['accepted', 'shipping_confirmed', 'in_progress'].includes(c.status)).length : 0}
              </div>
              <p className="text-muted-foreground">{(t as any)('crew.campaigns.active')}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-accent mb-2" data-testid="text-pending-reviews">
                {Array.isArray(campaigns) ? campaigns.filter((c: any) => c.status === 'in_progress').length : 0}
              </div>
              <p className="text-muted-foreground">{(t as any)('crew.cards.pendingReviews')}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-secondary mb-2" data-testid="text-completed-campaigns">
                {Array.isArray(campaigns) ? campaigns.filter((c: any) => c.status === 'completed').length : 0}
              </div>
              <p className="text-muted-foreground">{(t as any)('crew.cards.completed')}</p>
            </CardContent>
          </Card>
        </div>

        {/* Active Campaigns */}
        <Card className="mb-8">
          <div className="p-6 border-b border-border">
            <h2 className="text-xl font-semibold text-foreground" data-testid="text-section-title">
              {(t as any)('crew.campaigns.active')}
            </h2>
          </div>
          <div className="p-6">
            {!campaigns || !Array.isArray(campaigns) || campaigns.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground" data-testid="text-no-campaigns">
                  {(t as any)('crew.campaigns.empty')}
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {Array.isArray(campaigns) && campaigns.map((campaign: any) => (
                  <div 
                    key={campaign.id} 
                    className="flex items-start space-x-4 p-4 border border-border rounded-lg"
                    data-testid={`campaign-card-${campaign.id}`}
                  >
                    <div className="w-20 h-20 bg-muted rounded-lg flex items-center justify-center">
                      <Package className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground mb-2" data-testid={`campaign-name-${campaign.id}`}>
                        {campaign.name || (t as any)('crew.campaigns.defaultName')}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-3" data-testid={`campaign-description-${campaign.id}`}>
                        {(t as any)('crew.campaigns.defaultDesc')}
                      </p>
                      <div className="flex items-center space-x-4 mb-3">
                        <span 
                          className="inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full bg-accent/20 text-accent"
                          data-testid={`campaign-status-${campaign.id}`}
                        >
                          <Clock className="h-3 w-3 mr-1" />{campaign.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {campaign.status === 'invited' && (
                          <Button
                            onClick={() => handleShippingConfirm(campaign.id)}
                            className="bg-primary text-primary-foreground"
                            data-testid={`button-accept-${campaign.id}`}
                          >
                            {(t as any)('crew.actions.acceptConfirm')}
                          </Button>
                        )}
                        {campaign.status === 'in_progress' && (
                          <Button
                            onClick={() => handleReviewSubmit(campaign.id)}
                            className="bg-secondary text-secondary-foreground"
                            data-testid={`button-submit-review-${campaign.id}`}
                          >
                            {(t as any)('common.submit.review')}
                          </Button>
                        )}
                        {campaign.status === 'shipping_confirmed' && (
                          <span className="text-sm text-muted-foreground" data-testid={`status-shipping-${campaign.id}`}>
                            {(t as any)('crew.status.shipping')}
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

        {/* Achievements & Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2" data-testid="text-achievements-title">
              <Star className="h-5 w-5 text-secondary" />
              <span>{(t as any)('gamification.achievements', 'Achievements & Activity')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="achievements" className="space-y-6">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="achievements">{(t as any)('gamification.achievements', 'Achievements')}</TabsTrigger>
                <TabsTrigger value="activity">{(t as any)('gamification.recentActivity', 'Recent Activity')}</TabsTrigger>
              </TabsList>

              {/* Achievements Tab */}
              <TabsContent value="achievements" className="space-y-4">
                {gamificationStatus?.achievements && gamificationStatus.achievements.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {gamificationStatus.achievements.slice(0, 6).map((userAchievement) => (
                      <div key={userAchievement.achievement.id} className="flex items-center space-x-3 p-4 border border-border rounded-lg hover:shadow-md transition-shadow" data-testid={`achievement-${userAchievement.achievement.key}`}>
                        <div 
                          className="w-12 h-12 rounded-full flex items-center justify-center text-white"
                          style={{ backgroundColor: userAchievement.achievement.color }}
                        >
                          <Star className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-foreground" data-testid={`achievement-name-${userAchievement.achievement.key}`}>
                            {userAchievement.achievement.name}
                          </h4>
                          <p className="text-sm text-muted-foreground mb-1">
                            {userAchievement.achievement.description}
                          </p>
                          <div className="flex items-center space-x-2">
                            <Badge variant="secondary" className="text-xs">
                              +{userAchievement.achievement.points} pts
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(userAchievement.earnedAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Trophy className="h-16 w-16 text-muted-foreground mb-4" />
                    <h3 className="text-xl font-semibold text-foreground mb-2">{(t as any)('gamification.noAchievements', 'No Achievements Yet')}</h3>
                    <p className="text-muted-foreground mb-4" data-testid="text-no-achievements">
                      {(t as any)('gamification.achievementsDesc', 'Complete campaigns and engage with the community to earn achievements!')}
                    </p>
                  </div>
                )}
              </TabsContent>

              {/* Recent Activity Tab */}
              <TabsContent value="activity" className="space-y-4">
                {gamificationStatus?.recentTransactions && gamificationStatus.recentTransactions.length > 0 ? (
                  <div className="space-y-3">
                    {gamificationStatus.recentTransactions.slice(0, 8).map((transaction) => (
                      <div key={transaction.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg" data-testid={`transaction-${transaction.id}`}>
                        <div>
                          <p className="font-medium text-foreground" data-testid={`transaction-reason-${transaction.id}`}>
                            {getPointReasonText(transaction.reason)}
                          </p>
                          <p className="text-sm text-muted-foreground" data-testid={`transaction-date-${transaction.id}`}>
                            {formatDate(transaction.createdAt)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className={`font-bold ${transaction.points > 0 ? 'text-green-600' : 'text-red-600'}`} data-testid={`transaction-points-${transaction.id}`}>
                            {transaction.points > 0 ? '+' : ''}{transaction.points} pts
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <History className="h-16 w-16 text-muted-foreground mb-4" />
                    <h3 className="text-xl font-semibold text-foreground mb-2">{(t as any)('gamification.noActivity', 'No Recent Activity')}</h3>
                    <p className="text-muted-foreground" data-testid="text-no-activity">
                      {(t as any)('gamification.activityDesc', 'Your recent point activities will appear here.')}
                    </p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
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

export default CrewDashboard;
  const queryClient = useQueryClient();

  // Fetch brand-based recommendations
  const { data: recommendationsData, isLoading: isLoadingRecommendations } = useQuery({
    queryKey: ['/api/crew/recommendations'],
    retry: false,
  });

  // Fetch satisfied brands for display
  const { data: satisfiedBrandsData } = useQuery({
    queryKey: ['/api/crew/satisfied-brands'],
    retry: false,
  });

  // Apply to campaign mutation
  const applyToCampaignMutation = useMutation({
    mutationFn: async (campaignId: string) => {
      return apiRequest(`/api/campaigns/${campaignId}/apply`, {
        method: 'POST',
      });
    },
    onSuccess: () => {
      toast({
        title: "캠페인 신청 완료!",
        description: "캠페인 신청이 성공적으로 완료되었습니다.",
      });
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/crew/campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['/api/crew/recommendations'] });
    },
    onError: (error: any) => {
      const message = error?.message || "캠페인 신청 중 오류가 발생했습니다.";
      toast({
        title: "신청 실패",
        description: message,
        variant: "destructive",
      });
    },
  });

  const recommendations = recommendationsData?.recommendations || [];
  const satisfiedBrands = satisfiedBrandsData?.brands || [];

  if (isLoadingRecommendations) {
    return (
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Sparkles className="h-5 w-5 text-primary animate-pulse" />
            <span>나만을 위한 추천</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map(i => (
              <div key={i} className="space-y-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-20 w-full" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mb-8" data-testid="card-recommendations">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2" data-testid="text-recommendations-title">
          <Sparkles className="h-5 w-5 text-primary" />
          <span>나만을 위한 추천</span>
          <Badge variant="secondary" className="bg-gradient-to-r from-purple-100 to-pink-100 text-purple-800 border-purple-200">
            <Heart className="h-3 w-3 mr-1" />
            개인화됨
          </Badge>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          당신이 만족했던 브랜드의 새로운 캠페인을 추천드려요
        </p>
      </CardHeader>
      <CardContent>
        {satisfiedBrands.length > 0 && (
          <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 rounded-lg border border-purple-200/50 dark:border-purple-800/30">
            <div className="flex items-center space-x-2 mb-2">
              <TrendingUp className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-800 dark:text-purple-200">
                만족도 높은 브랜드: {satisfiedBrands.length}개
              </span>
            </div>
            <p className="text-xs text-purple-700 dark:text-purple-300">
              만족도 4점 이상으로 평가한 브랜드들의 새로운 캠페인을 우선 추천합니다
            </p>
          </div>
        )}

        {recommendations.length > 0 ? (
          <div className="space-y-4">
            {recommendations.map((campaign: any) => (
              <div
                key={campaign.id}
                className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                data-testid={`card-recommendation-${campaign.id}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <Badge variant="outline" className="text-xs">
                        {campaign.brandName}
                      </Badge>
                      {campaign.isPremium && (
                        <Badge className="bg-gradient-to-r from-amber-400 to-orange-500 text-white text-xs">
                          Premium
                        </Badge>
                      )}
                    </div>
                    <h3 className="font-semibold text-base mb-2" data-testid={`text-campaign-title-${campaign.id}`}>
                      {campaign.title}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                      {campaign.description}
                    </p>
                    <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                      <span>제품: {campaign.productName}</span>
                      <span>남은 자리: {campaign.slotsRemaining}개</span>
                    </div>
                  </div>
                  <div className="ml-4 flex flex-col items-end space-y-2">
                    {campaign.productImageUrl && (
                      <img 
                        src={campaign.productImageUrl} 
                        alt={campaign.productName}
                        className="w-16 h-16 rounded-lg object-cover"
                      />
                    )}
                    <Button
                      size="sm"
                      onClick={() => applyToCampaignMutation.mutate(campaign.id)}
                      disabled={applyToCampaignMutation.isPending}
                      className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
                      data-testid={`button-apply-${campaign.id}`}
                    >
                      {applyToCampaignMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Heart className="h-4 w-4 mr-1" />
                          신청하기
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="mb-4">
              <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-r from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 flex items-center justify-center">
                <Sparkles className="h-8 w-8 text-purple-500" />
              </div>
            </div>
            <h3 className="text-lg font-semibold mb-2" data-testid="text-no-recommendations">
              추천할 캠페인이 없어요
            </h3>
            <p className="text-muted-foreground text-sm mb-4">
              더 많은 리뷰를 작성하면 맞춤 추천을 받을 수 있어요
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.href = '/campaigns'}
              data-testid="button-browse-campaigns"
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              캠페인 둘러보기
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
