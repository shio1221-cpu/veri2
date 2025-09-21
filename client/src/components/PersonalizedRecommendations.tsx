import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/queryClient";
import { 
  Heart,
  Sparkles,
  TrendingUp,
  Loader2,
  Brain,
  Target,
  Star,
  Award
} from "lucide-react";

interface AIRecommendation {
  id: string;
  title: string;
  description: string;
  brandName: string;
  productName: string;
  productImageUrl?: string;
  slotsRemaining: number;
  isPremium: boolean;
  aiScore: number;
  scoreReasons: Array<{ reason: string; points: number; }>;
}

interface AIRecommendationsResponse {
  success: boolean;
  recommendations: AIRecommendation[];
  totalScanned: number;
  message: string;
}

export default function PersonalizedRecommendations() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // 🧠 AI 추천 시스템으로 업그레이드
  const { data: aiRecommendationsData, isLoading: isLoadingAIRecommendations } = useQuery<AIRecommendationsResponse>({
    queryKey: ['/api/crew/ai-recommendations'],
    retry: false,
  });

  // Fallback: 기존 브랜드 기반 추천 (필요시 사용)
  const { data: fallbackRecommendationsData } = useQuery({
    queryKey: ['/api/crew/recommendations'],
    retry: false,
    enabled: !aiRecommendationsData?.recommendations?.length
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
      queryClient.invalidateQueries({ queryKey: ['/api/crew/ai-recommendations'] });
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

  // AI 추천 데이터 또는 fallback 데이터 사용
  const recommendations = aiRecommendationsData?.recommendations || fallbackRecommendationsData?.recommendations || [];
  const isAIRecommendations = !!aiRecommendationsData?.recommendations?.length;
  const totalScanned = aiRecommendationsData?.totalScanned || 0;

  if (isLoadingAIRecommendations) {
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
    <Card className="mb-8" data-testid="card-ai-recommendations">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2" data-testid="text-ai-recommendations-title">
          <Brain className="h-5 w-5 text-primary animate-pulse" />
          <span>{isAIRecommendations ? 'VeriCrew AI 맞춤 추천' : '나만을 위한 추천'}</span>
          <Badge variant="secondary" className="bg-gradient-to-r from-blue-100 to-purple-100 text-blue-800 border-blue-200">
            <Target className="h-3 w-3 mr-1" />
            {isAIRecommendations ? 'AI 분석' : '개인화됨'}
          </Badge>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {isAIRecommendations 
            ? `${totalScanned}개 캠페인을 분석해 당신에게 가장 적합한 캠페인을 찾았어요`
            : '당신이 만족했던 브랜드의 새로운 캠페인을 추천드려요'
          }
        </p>
      </CardHeader>
      <CardContent>
        {isAIRecommendations && totalScanned > 0 && (
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 rounded-lg border border-blue-200/50 dark:border-blue-800/30">
            <div className="flex items-center space-x-2 mb-2">
              <Brain className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                AI 매칭 엔진 분석 완료
              </span>
            </div>
            <p className="text-xs text-blue-700 dark:text-blue-300">
              프로필 일치도, 브랜드 만족도, 크루 등급을 종합적으로 분석하여 가장 적합한 캠페인을 선별했습니다
            </p>
          </div>
        )}

        {recommendations.length > 0 ? (
          <div className="space-y-6">
            {recommendations.map((campaign: any) => (
              <div
                key={campaign.id}
                className="border rounded-lg p-5 hover:bg-muted/50 transition-all duration-200 hover:shadow-md"
                data-testid={`card-ai-recommendation-${campaign.id}`}
              >
                {/* AI 스코어 헤더 */}
                {isAIRecommendations && campaign.aiScore && (
                  <div className="flex items-center justify-between mb-4 p-3 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/20 rounded-lg border border-emerald-200/50">
                    <div className="flex items-center space-x-2">
                      <Star className="h-4 w-4 text-emerald-600" />
                      <span className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
                        AI 매칭 점수: {campaign.aiScore}점
                      </span>
                    </div>
                    <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300">
                      <Award className="h-3 w-3 mr-1" />
                      추천
                    </Badge>
                  </div>
                )}

                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-3">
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
                    
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                      {campaign.description}
                    </p>

                    {/* 🎯 AI 추천 이유 (핵심 기능!) */}
                    {isAIRecommendations && campaign.scoreReasons && campaign.scoreReasons.length > 0 && (
                      <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200/50">
                        <div className="flex items-center space-x-2 mb-2">
                          <Target className="h-4 w-4 text-blue-600" />
                          <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                            추천 이유
                          </span>
                        </div>
                        <div className="space-y-1">
                          {campaign.scoreReasons.slice(0, 3).map((reason: any, index: number) => (
                            <div key={index} className="flex items-center justify-between text-xs">
                              <span className="text-blue-700 dark:text-blue-300 flex items-center">
                                <span className="w-1 h-1 bg-blue-500 rounded-full mr-2"></span>
                                {reason.reason}
                              </span>
                              <Badge variant="secondary" className="text-[10px] bg-blue-100 text-blue-800">
                                +{reason.points}점
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                      <span>제품: {campaign.productName}</span>
                      <span>남은 자리: {campaign.slotsRemaining}개</span>
                    </div>
                  </div>
                  
                  <div className="ml-4 flex flex-col items-end space-y-3">
                    {campaign.productImageUrl && (
                      <img 
                        src={campaign.productImageUrl} 
                        alt={campaign.productName}
                        className="w-20 h-20 rounded-lg object-cover shadow-sm"
                      />
                    )}
                    
                    <Button
                      size="sm"
                      onClick={() => applyToCampaignMutation.mutate(campaign.id)}
                      disabled={applyToCampaignMutation.isPending}
                      className={`${
                        isAIRecommendations && campaign.aiScore > 50
                          ? "bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600"
                          : "bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                      } text-white font-medium`}
                      data-testid={`button-apply-${campaign.id}`}
                    >
                      {applyToCampaignMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Heart className="h-4 w-4 mr-2" />
                          {isAIRecommendations && campaign.aiScore > 70 ? '완벽 매칭!' : '신청하기'}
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