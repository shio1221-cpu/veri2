import { useState } from 'react';
import { Calendar, TrendingUp, Users, MessageSquare, BarChart3 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  BasicLineChart, 
  BasicPieChart, 
  BasicBarChart,
  UserGrowthChart,
  ReviewSubmissionsChart,
  RatingDistributionChart,
  CampaignCreationChart
} from '@/components/charts';
import { 
  useTimeSeriesMetrics, 
  useUserTierDistribution, 
  useCampaignPerformance,
  useTopReviews,
  useInfluentialCrew,
  useDashboardSummary,
  useDashboardOverview
} from '@/hooks/useMetricsApi';
import { useTranslation } from '@/lib/i18n';
import { TrustDataVisualization } from './TrustDataVisualization';

// Define user tier colors
const TIER_COLORS = [
  "hsl(40, 100%, 50%)", // Bronze - Gold
  "hsl(0, 0%, 75%)", // Silver - Light gray
  "hsl(45, 100%, 51%)", // Gold - Yellow gold
  "hsl(265, 89%, 78%)", // Platinum - Light purple
  "hsl(0, 100%, 67%)", // Diamond - Light red
];

const getTierColor = (tier: string): string => {
  switch (tier.toLowerCase()) {
    case 'bronze': return "hsl(40, 100%, 50%)";
    case 'silver': return "hsl(0, 0%, 75%)";
    case 'gold': return "hsl(45, 100%, 51%)";
    case 'platinum': return "hsl(265, 89%, 78%)";
    case 'diamond': return "hsl(0, 100%, 67%)";
    default: return "hsl(220, 70%, 50%)"; // Default blue
  }
};

export function AnalyticsDashboard() {
  const { t } = useTranslation();
  const [timeFilter, setTimeFilter] = useState<'7d' | '30d' | '90d'>('30d');
  
  // Calculate date range based on time filter
  const getDateRange = (filter: '7d' | '30d' | '90d') => {
    const endDate = new Date();
    const startDate = new Date();
    
    switch (filter) {
      case '7d':
        startDate.setDate(endDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(endDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(endDate.getDate() - 90);
        break;
    }
    
    return {
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0]
    };
  };

  const { startDate, endDate } = getDateRange(timeFilter);
  
  // Use dashboard overview hook for comprehensive data
  const dashboardData = useDashboardOverview(startDate, endDate, 'day');

  // Additional specific data hooks
  const { data: campaignPerformanceData, isLoading: campaignPerformanceLoading, error: campaignPerformanceError } = useCampaignPerformance(startDate, endDate);

  return (
    <div className="space-y-6" data-testid="analytics-dashboard">
      {/* Dashboard Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight" data-testid="text-dashboard-title">
            {t('admin.analytics.title', {}, 'Analytics Dashboard')}
          </h2>
          <p className="text-muted-foreground" data-testid="text-dashboard-description">
            {t('admin.analytics.description', {}, 'Comprehensive insights into VeriCrew platform performance and user engagement')}
          </p>
        </div>
        
        {/* Filter Controls */}
        <div className="flex items-center gap-4">
          <Select value={timeFilter} onValueChange={(value: '7d' | '30d' | '90d') => setTimeFilter(value)}>
            <SelectTrigger className="w-[140px]" data-testid="select-time-filter">
              <SelectValue placeholder="Time period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">{t('admin.analytics.filters.7days', {}, 'Last 7 days')}</SelectItem>
              <SelectItem value="30d">{t('admin.analytics.filters.30days', {}, 'Last 30 days')}</SelectItem>
              <SelectItem value="90d">{t('admin.analytics.filters.90days', {}, 'Last 90 days')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Summary Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title={t('admin.analytics.metrics.totalUsers', {}, 'Total Users')}
          value={dashboardData.summary?.data?.totalUsers || 0}
          icon={<Users className="h-4 w-4" />}
          trend={dashboardData.summary?.data?.trends?.usersGrowth || 0}
          isLoading={dashboardData.summary?.isLoading || false}
          testId="metric-card-users"
        />
        <MetricCard
          title={t('admin.analytics.metrics.totalReviews', {}, 'Total Reviews')}
          value={dashboardData.summary?.data?.totalReviews || 0}
          icon={<MessageSquare className="h-4 w-4" />}
          trend={dashboardData.summary?.data?.trends?.reviewsGrowth || 0}
          isLoading={dashboardData.summary?.isLoading || false}
          testId="metric-card-reviews"
        />
        <MetricCard
          title={t('admin.analytics.metrics.helpfulVotes', {}, 'Helpful Votes')}
          value={dashboardData.summary?.data?.totalVotes || 0}
          icon={<TrendingUp className="h-4 w-4" />}
          trend={dashboardData.summary?.data?.trends?.votesGrowth || 0}
          isLoading={dashboardData.summary?.isLoading || false}
          testId="metric-card-votes"
        />
        <MetricCard
          title={t('admin.analytics.metrics.activeCampaigns', {}, 'Active Campaigns')}
          value={dashboardData.summary?.data?.activeCampaigns || 0}
          icon={<Calendar className="h-4 w-4" />}
          trend={0} // No trend for active campaigns
          isLoading={dashboardData.summary?.isLoading || false}
          testId="metric-card-campaigns"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Growth Chart */}
        <UserGrowthChart
          data={dashboardData.timeSeries?.data?.data?.map(item => ({
            date: item.date,
            users: item.userCount,
            cumulative: item.userCount // You might want to calculate actual cumulative values
          })) || []}
          isLoading={dashboardData.timeSeries?.isLoading}
          error={dashboardData.timeSeries?.error?.message}
          title={t('admin.analytics.charts.userGrowth', {}, 'User Growth Trends')}
          dateRange={{ startDate, endDate }}
          showCumulative={false}
        />

        {/* User Tier Distribution */}
        <BasicPieChart
          data={dashboardData.tierDistribution?.data?.data?.map(item => ({
            name: item.tier.charAt(0).toUpperCase() + item.tier.slice(1),
            value: item.count,
            color: getTierColor(item.tier)
          })) || []}
          title={t('admin.analytics.charts.userTiers', {}, 'User Tier Distribution')}
          description={t('admin.analytics.charts.userTiersDesc', {}, 'Distribution of users across credibility tiers')}
          isLoading={dashboardData.tierDistribution?.isLoading}
          error={dashboardData.tierDistribution?.error?.message}
          colors={TIER_COLORS}
          showLabels={true}
          showLegend={true}
          className=""
        />

        {/* Campaign Performance */}
        <BasicBarChart
          data={campaignPerformanceData?.data?.map(campaign => ({
            name: campaign.campaignName,
            reviews: campaign.reviewsCount,
            applications: campaign.applicationsCount,
            rating: campaign.averageRating
          })) || []}
          bars={[
            {
              dataKey: "reviews",
              name: t('admin.analytics.labels.reviews', {}, 'Reviews'),
              color: "hsl(173, 58%, 39%)"
            },
            {
              dataKey: "applications",
              name: t('admin.analytics.labels.applications', {}, 'Applications'),
              color: "hsl(221, 83%, 53%)"
            }
          ]}
          title={t('admin.analytics.charts.campaignPerformance', {}, 'Campaign Performance')}
          description={t('admin.analytics.charts.campaignPerformanceDesc', {}, 'Review and application counts by campaign')}
          isLoading={campaignPerformanceLoading}
          error={campaignPerformanceError?.message}
          showLegend={true}
        />

        {/* Review Submissions Over Time */}
        <BasicLineChart
          data={dashboardData.timeSeries?.data?.data?.map(item => ({
            date: item.date,
            reviews: item.reviewCount,
            votes: item.voteCount
          })) || []}
          lines={[
            {
              dataKey: "reviews",
              name: t('admin.analytics.labels.reviews', {}, 'Reviews'),
              color: "hsl(142, 76%, 36%)"
            },
            {
              dataKey: "votes",
              name: t('admin.analytics.labels.votes', {}, 'Votes'),
              color: "hsl(48, 96%, 53%)"
            }
          ]}
          title={t('admin.analytics.charts.reviewSubmissions', {}, 'Review & Vote Trends')}
          description={t('admin.analytics.charts.reviewSubmissionsDesc', {}, 'Daily review submissions and helpful votes over time')}
          isLoading={dashboardData.timeSeries?.isLoading}
          error={dashboardData.timeSeries?.error?.message}
        />
      </div>

      {/* Additional Insights Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TopReviewsSection 
          data={dashboardData.topReviews?.data} 
          isLoading={dashboardData.topReviews?.isLoading} 
        />
        <InfluentialCrewSection 
          data={dashboardData.influentialCrew?.data} 
          isLoading={dashboardData.influentialCrew?.isLoading} 
        />
      </div>

      {/* Trust & Credibility Data Visualization Section */}
      <div className="mt-8">
        <TrustDataVisualization />
      </div>
    </div>
  );
}

// Metric Card Component
interface MetricCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  trend: number;
  isLoading: boolean;
  testId: string;
}

function MetricCard({ title, value, icon, trend, isLoading, testId }: MetricCardProps) {
  if (isLoading) {
    return (
      <Card data-testid={testId}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          {icon}
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-20 mb-2" />
          <Skeleton className="h-4 w-16" />
        </CardContent>
      </Card>
    );
  }

  const formatValue = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toLocaleString();
  };

  return (
    <Card data-testid={testId}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold" data-testid={`${testId}-value`}>
          {formatValue(value)}
        </div>
        {trend !== 0 && (
          <p 
            className={`text-xs ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}
            data-testid={`${testId}-trend`}
          >
            {trend > 0 ? '+' : ''}{trend.toFixed(1)}% from last period
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// Top Reviews Section
interface TopReviewsSectionProps {
  data?: any;
  isLoading?: boolean;
}

function TopReviewsSection({ data, isLoading }: TopReviewsSectionProps) {
  const { t } = useTranslation();

  return (
    <Card data-testid="section-top-reviews">
      <CardHeader>
        <CardTitle>{t('admin.analytics.sections.topReviews', {}, 'Top Rated Reviews')}</CardTitle>
        <CardDescription>
          {t('admin.analytics.sections.topReviewsDesc', {}, 'Most helpful and highly-rated product reviews')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-lg border">
                <Skeleton className="h-6 w-6" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-3 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {data?.data?.slice(0, 5).map((review: any, index: number) => (
              <div key={review.reviewId || index} className="flex items-start gap-3 p-3 rounded-lg border" data-testid={`top-review-${index}`}>
                <div className="font-semibold text-sm text-muted-foreground">
                  #{index + 1}
                </div>
                <div className="flex-1">
                  <p className="font-medium">{review.productName}</p>
                  <p className="text-sm text-muted-foreground">
                    {review.rating}⭐ • {review.helpfulVotes} helpful votes
                  </p>
                  <p className="text-sm">{review.reviewText?.slice(0, 100)}...</p>
                </div>
              </div>
            )) || (
              <p className="text-muted-foreground" data-testid="no-reviews-message">
                {t('admin.analytics.noData.reviews', {}, 'No reviews available')}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Influential Crew Section
interface InfluentialCrewSectionProps {
  data?: any;
  isLoading?: boolean;
}

function InfluentialCrewSection({ data, isLoading }: InfluentialCrewSectionProps) {
  const { t } = useTranslation();

  return (
    <Card data-testid="section-influential-crew">
      <CardHeader>
        <CardTitle>{t('admin.analytics.sections.influentialCrew', {}, 'Most Influential Crew Members')}</CardTitle>
        <CardDescription>
          {t('admin.analytics.sections.influentialCrewDesc', {}, 'Top contributors by review helpfulness and engagement')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg border">
                <Skeleton className="h-6 w-6" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <div className="text-right space-y-1">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-6 w-12" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {data?.data?.slice(0, 5).map((member: any, index: number) => (
              <div key={member.userId || index} className="flex items-center gap-3 p-3 rounded-lg border" data-testid={`crew-member-${index}`}>
                <div className="font-semibold text-sm text-muted-foreground">
                  #{index + 1}
                </div>
                <div className="flex-1">
                  <p className="font-medium">{member.userName}</p>
                  <p className="text-sm text-muted-foreground">
                    {member.totalReviews} reviews • {member.totalHelpfulVotes} helpful votes
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{t('admin.analytics.labels.influenceScore', {}, 'Influence Score')}</p>
                  <p className="text-lg font-bold text-primary">{member.influenceScore?.toFixed(1) || '0.0'}</p>
                </div>
              </div>
            )) || (
              <p className="text-muted-foreground" data-testid="no-crew-message">
                {t('admin.analytics.noData.crew', {}, 'No crew data available')}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}