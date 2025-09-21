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
  Loader2
} from "lucide-react";

export default function PersonalizedRecommendations() {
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