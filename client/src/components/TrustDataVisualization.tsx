import { useState } from 'react';
import { Star, Award, TrendingUp, Users, Eye } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  BasicBarChart, 
  BasicLineChart, 
  BasicPieChart,
  RatingDistributionChart
} from '@/components/charts';
import { 
  useTopReviews,
  useInfluentialCrew,
  useDashboardSummary 
} from '@/hooks/useMetricsApi';
import { useTranslation } from '@/lib/i18n';

export function TrustDataVisualization() {
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useState<'overview' | 'reviews' | 'crew'>('overview');
  
  const { data: topReviews, isLoading: reviewsLoading } = useTopReviews();
  const { data: influentialCrew, isLoading: crewLoading } = useInfluentialCrew();
  const { data: summaryData, isLoading: summaryLoading } = useDashboardSummary();

  return (
    <div className="space-y-6" data-testid="trust-data-visualization">
      {/* 섹션 헤더 */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-xl font-semibold">
            {t('trust.title', {}, 'Trust & Credibility Insights')}
          </h3>
          <p className="text-muted-foreground">
            {t('trust.description', {}, 'Analyze user credibility, review quality, and community trust indicators')}
          </p>
        </div>
        
        {/* 뷰 모드 선택 */}
        <Select value={viewMode} onValueChange={(value: any) => setViewMode(value)}>
          <SelectTrigger className="w-[160px]" data-testid="select-view-mode">
            <SelectValue placeholder="View mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="overview">{t('trust.viewMode.overview', {}, 'Overview')}</SelectItem>
            <SelectItem value="reviews">{t('trust.viewMode.reviews', {}, 'Review Trust')}</SelectItem>
            <SelectItem value="crew">{t('trust.viewMode.crew', {}, 'Crew Influence')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* 신뢰도 KPI 카드들 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <TrustMetricCard
          title={t('trust.metrics.verifiedReviews', {}, 'Verified Reviews')}
          value={summaryData?.totalReviews || 0}
          percentage={85}
          icon={<Star className="h-4 w-4" />}
          trend={5.2}
          testId="metric-verified-reviews"
        />
        <TrustMetricCard
          title={t('trust.metrics.highQualityCrew', {}, 'High-Quality Crew')}
          value={influentialCrew?.data?.length || 0}
          percentage={92}
          icon={<Award className="h-4 w-4" />}
          trend={3.1}
          testId="metric-high-quality-crew"
        />
        <TrustMetricCard
          title={t('trust.metrics.helpfulVotes', {}, 'Helpful Votes')}
          value={summaryData?.totalVotes || 0}
          percentage={78}
          icon={<TrendingUp className="h-4 w-4" />}
          trend={7.8}
          testId="metric-helpful-votes"
        />
        <TrustMetricCard
          title={t('trust.metrics.trustScore', {}, 'Trust Score')}
          value={4.6}
          percentage={96}
          icon={<Eye className="h-4 w-4" />}
          trend={2.3}
          suffix="/5"
          testId="metric-trust-score"
        />
      </div>

      {/* 조건부 콘텐츠 렌더링 */}
      {viewMode === 'overview' && <TrustOverviewCharts />}
      {viewMode === 'reviews' && <ReviewTrustCharts />}
      {viewMode === 'crew' && <CrewInfluenceCharts />}
    </div>
  );
}

// 신뢰도 메트릭 카드 컴포넌트
interface TrustMetricCardProps {
  title: string;
  value: number;
  percentage: number;
  icon: React.ReactNode;
  trend: number;
  suffix?: string;
  testId: string;
}

function TrustMetricCard({ title, value, percentage, icon, trend, suffix = '', testId }: TrustMetricCardProps) {
  return (
    <Card data-testid={testId}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">
          {typeof value === 'number' && value % 1 !== 0 ? value.toFixed(1) : value.toLocaleString()}{suffix}
        </div>
        <div className="flex items-center justify-between mt-2">
          <Progress value={percentage} className="w-full mr-2" />
          <span className="text-xs text-muted-foreground">{percentage}%</span>
        </div>
        <p className={`text-xs mt-1 ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
          {trend > 0 ? '+' : ''}{trend.toFixed(1)}% from last month
        </p>
      </CardContent>
    </Card>
  );
}

// 신뢰도 개요 차트들
function TrustOverviewCharts() {
  const { t } = useTranslation();
  const { data: topReviews, isLoading: reviewsLoading } = useTopReviews();
  const { data: influentialCrew, isLoading: crewLoading } = useInfluentialCrew();

  // 평점 분포 데이터 생성 (모의 데이터)
  const ratingDistribution = [
    { rating: 5, count: 450, percentage: 45 },
    { rating: 4, count: 320, percentage: 32 },
    { rating: 3, count: 150, percentage: 15 },
    { rating: 2, count: 60, percentage: 6 },
    { rating: 1, count: 20, percentage: 2 }
  ];

  // 신뢰도 트렌드 데이터 생성 (모의 데이터)
  const trustTrends = [
    { date: '2024-09-01', trustScore: 4.2, verifiedReviews: 120 },
    { date: '2024-09-08', trustScore: 4.3, verifiedReviews: 145 },
    { date: '2024-09-15', trustScore: 4.5, verifiedReviews: 168 },
    { date: '2024-09-22', trustScore: 4.6, verifiedReviews: 192 },
    { date: '2024-09-29', trustScore: 4.6, verifiedReviews: 210 }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 평점 분포 차트 */}
      <RatingDistributionChart
        data={ratingDistribution}
        isLoading={reviewsLoading}
        title={t('trust.charts.ratingDistribution', {}, 'Review Rating Distribution')}
        totalReviews={1000}
        averageRating={4.3}
      />

      {/* 신뢰도 트렌드 차트 */}
      <BasicLineChart
        data={trustTrends}
        lines={[
          {
            dataKey: "trustScore",
            name: t('trust.charts.trustScore', {}, 'Trust Score'),
            color: "hsl(142, 76%, 36%)"
          },
          {
            dataKey: "verifiedReviews",
            name: t('trust.charts.verifiedReviews', {}, 'Verified Reviews'),
            color: "hsl(221, 83%, 53%)"
          }
        ]}
        title={t('trust.charts.trustTrend', {}, 'Trust Trend Analysis')}
        description={t('trust.charts.trustTrendDesc', {}, 'Trust score and verified review trends over time')}
        height={300}
        isLoading={reviewsLoading}
      />
    </div>
  );
}

// 리뷰 신뢰도 차트들
function ReviewTrustCharts() {
  const { t } = useTranslation();
  const { data: topReviews, isLoading: reviewsLoading } = useTopReviews();

  // 리뷰 품질 분포 데이터
  const reviewQuality = [
    { name: t('trust.quality.excellent', {}, 'Excellent'), value: 340, color: 'hsl(142, 76%, 36%)' },
    { name: t('trust.quality.good', {}, 'Good'), value: 280, color: 'hsl(45, 100%, 51%)' },
    { name: t('trust.quality.average', {}, 'Average'), value: 120, color: 'hsl(48, 96%, 53%)' },
    { name: t('trust.quality.poor', {}, 'Poor'), value: 30, color: 'hsl(0, 84%, 60%)' }
  ];

  // 유용함 투표 트렌드
  const helpfulnessData = topReviews?.data?.slice(0, 10).map((review, index) => ({
    name: `Review ${index + 1}`,
    helpful: review.helpfulVotes,
    rating: review.rating
  })) || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 리뷰 품질 분포 */}
        <BasicPieChart
          data={reviewQuality}
          title={t('trust.charts.reviewQuality', {}, 'Review Quality Distribution')}
          description={t('trust.charts.reviewQualityDesc', {}, 'Classification of review quality based on helpfulness and content')}
          isLoading={reviewsLoading}
          showLabels={true}
          showLegend={true}
        />

        {/* 유용함 투표 차트 */}
        <BasicBarChart
          data={helpfulnessData}
          bars={[
            {
              dataKey: "helpful",
              name: t('trust.charts.helpfulVotes', {}, 'Helpful Votes'),
              color: "hsl(173, 58%, 39%)"
            }
          ]}
          title={t('trust.charts.topReviewsHelpful', {}, 'Top Reviews by Helpfulness')}
          description={t('trust.charts.topReviewsHelpfulDesc', {}, 'Most helpful reviews ranked by community votes')}
          isLoading={reviewsLoading}
        />
      </div>

      {/* 상세 리뷰 목록 */}
      <TopReviewsDetailSection />
    </div>
  );
}

// 크루 영향력 차트들
function CrewInfluenceCharts() {
  const { t } = useTranslation();
  const { data: influentialCrew, isLoading: crewLoading } = useInfluentialCrew();

  // 크루 티어 분포
  const crewTiers = influentialCrew?.data?.reduce((acc, member) => {
    const tier = member.tier || 'Bronze';
    acc[tier] = (acc[tier] || 0) + 1;
    return acc;
  }, {} as Record<string, number>) || {};

  const tierDistribution = Object.entries(crewTiers).map(([tier, count]) => ({
    name: tier,
    value: count,
    color: getTierColor(tier)
  }));

  // 영향력 점수 분포
  const influenceScores = influentialCrew?.data?.slice(0, 10).map((member, index) => ({
    name: member.userName.slice(0, 10) + '...',
    score: member.influenceScore || (member.totalReviews * 2 + member.totalHelpfulVotes * 0.5),
    reviews: member.totalReviews,
    votes: member.totalHelpfulVotes
  })) || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 크루 티어 분포 */}
        <BasicPieChart
          data={tierDistribution}
          title={t('trust.charts.crewTierDist', {}, 'Crew Tier Distribution')}
          description={t('trust.charts.crewTierDistDesc', {}, 'Distribution of crew members across different tiers')}
          isLoading={crewLoading}
          showLabels={true}
          showLegend={true}
        />

        {/* 영향력 점수 차트 */}
        <BasicBarChart
          data={influenceScores}
          bars={[
            {
              dataKey: "score",
              name: t('trust.charts.influenceScore', {}, 'Influence Score'),
              color: "hsl(262, 83%, 58%)"
            }
          ]}
          title={t('trust.charts.topCrewInfluence', {}, 'Top Crew Influence Scores')}
          description={t('trust.charts.topCrewInfluenceDesc', {}, 'Most influential crew members by combined metrics')}
          isLoading={crewLoading}
        />
      </div>

      {/* 상세 크루 목록 */}
      <InfluentialCrewDetailSection />
    </div>
  );
}

// 상세 Top Reviews 섹션
function TopReviewsDetailSection() {
  const { t } = useTranslation();
  const { data: topReviews, isLoading } = useTopReviews();

  return (
    <Card data-testid="top-reviews-detail">
      <CardHeader>
        <CardTitle>{t('trust.sections.topReviews', {}, 'Top Rated Reviews')}</CardTitle>
        <CardDescription>
          {t('trust.sections.topReviewsDesc', {}, 'Most helpful and highly-rated product reviews with detailed metrics')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p>{t('common.loading', {}, 'Loading top reviews...')}</p>
        ) : (
          <div className="space-y-4">
            {topReviews?.data?.slice(0, 8).map((review, index) => (
              <div key={review.reviewId} className="flex items-start gap-4 p-4 rounded-lg border bg-card hover:bg-accent transition-colors" data-testid={`review-item-${index}`}>
                <div className="flex flex-col items-center gap-1">
                  <Badge variant="outline" className="text-xs">
                    #{index + 1}
                  </Badge>
                  <div className="text-lg font-bold text-primary">
                    {review.rating}⭐
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="font-medium" data-testid={`text-product-name-${index}`}>{review.productName}</h4>
                    <Badge variant="secondary" className="text-xs" data-testid={`badge-helpful-votes-${index}`}>
                      {review.helpfulVotes} helpful
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2" data-testid={`text-user-info-${index}`}>
                    By {review.userName} • {new Date(review.createdAt).toLocaleDateString()}
                  </p>
                  <p className="text-sm line-clamp-2" data-testid={`text-review-content-${index}`}>
                    {review.reviewText?.slice(0, 150)}...
                  </p>
                </div>
              </div>
            )) || (
              <p className="text-muted-foreground">{t('common.noData', {}, 'No reviews available')}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// 상세 Influential Crew 섹션
function InfluentialCrewDetailSection() {
  const { t } = useTranslation();
  const { data: influentialCrew, isLoading } = useInfluentialCrew();

  return (
    <Card data-testid="influential-crew-detail">
      <CardHeader>
        <CardTitle>{t('trust.sections.influentialCrew', {}, 'Most Influential Crew Members')}</CardTitle>
        <CardDescription>
          {t('trust.sections.influentialCrewDesc', {}, 'Top contributors by review helpfulness, engagement, and community impact')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p>{t('common.loading', {}, 'Loading influential crew...')}</p>
        ) : (
          <div className="space-y-4">
            {influentialCrew?.data?.slice(0, 8).map((member, index) => (
              <div key={member.userId} className="flex items-center gap-4 p-4 rounded-lg border bg-card hover:bg-accent transition-colors" data-testid={`crew-member-${index}`}>
                <div className="flex flex-col items-center gap-1">
                  <Badge variant="outline" className="text-xs">
                    #{index + 1}
                  </Badge>
                  <Badge variant={getTierVariant(member.tier)} className="text-xs" data-testid={`badge-tier-${index}`}>
                    {member.tier}
                  </Badge>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-medium" data-testid={`text-username-${index}`}>{member.userName}</h4>
                    <Badge variant="secondary" className="text-xs" data-testid={`badge-verry-points-${index}`}>
                      {member.verryPoints || 0} VP
                    </Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-sm text-muted-foreground">
                    <span data-testid={`text-reviews-count-${index}`}>{member.totalReviews} reviews</span>
                    <span data-testid={`text-helpful-votes-${index}`}>{member.totalHelpfulVotes} helpful votes</span>
                    <span data-testid={`text-avg-rating-${index}`}>{member.averageRating?.toFixed(1)}⭐ avg</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{t('trust.labels.influenceScore', {}, 'Influence Score')}</p>
                  <p className="text-2xl font-bold text-primary" data-testid={`text-influence-score-${index}`}>
                    {(member.influenceScore || (member.totalReviews * 2 + member.totalHelpfulVotes * 0.5)).toFixed(1)}
                  </p>
                </div>
              </div>
            )) || (
              <p className="text-muted-foreground">{t('common.noData', {}, 'No crew data available')}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// 유틸리티 함수들
function getTierColor(tier: string): string {
  switch (tier.toLowerCase()) {
    case 'bronze': return "hsl(40, 100%, 50%)";
    case 'silver': return "hsl(0, 0%, 75%)";
    case 'gold': return "hsl(45, 100%, 51%)";
    case 'platinum': return "hsl(265, 89%, 78%)";
    case 'diamond': return "hsl(0, 100%, 67%)";
    default: return "hsl(220, 70%, 50%)";
  }
}

function getTierVariant(tier: string): "default" | "secondary" | "destructive" | "outline" {
  switch (tier?.toLowerCase()) {
    case 'diamond': return "default";
    case 'platinum': return "secondary";
    case 'gold': return "outline";
    default: return "outline";
  }
}