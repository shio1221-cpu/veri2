import { TrendingUp, TrendingDown, Minus, Users, MessageSquare, ThumbsUp, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FormattedNumber } from '@/components/ui/formatted-number';
import { useRealtimeMetrics } from '@/hooks/useRealtimeMetrics';

interface MetricCardProps {
  title: string;
  value: number;
  trend?: number;
  icon: React.ComponentType<{ className?: string }>;
  testId: string;
  isConnected: boolean;
}

function MetricCard({ title, value, trend, icon: Icon, testId, isConnected }: MetricCardProps) {
  const getTrendIcon = () => {
    if (!trend || trend === 0) return <Minus className="h-4 w-4" />;
    return trend > 0 ? 
      <TrendingUp className="h-4 w-4" /> : 
      <TrendingDown className="h-4 w-4" />;
  };

  const getTrendColor = () => {
    if (!trend || trend === 0) return 'text-gray-500';
    return trend > 0 ? 'text-green-600' : 'text-red-600';
  };

  return (
    <Card data-testid={testId} className="relative overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div className="text-2xl font-bold" data-testid={`${testId}-value`}>
            <FormattedNumber value={value} />
          </div>
          {trend !== undefined && trend !== 0 && (
            <div 
              className={`flex items-center gap-1 text-sm ${getTrendColor()}`}
              data-testid={`${testId}-trend`}
            >
              {getTrendIcon()}
              <FormattedNumber value={Math.abs(trend)} format="percent" decimals={1} />
            </div>
          )}
        </div>
        
        {/* Connection indicator */}
        <div className="flex items-center gap-2 mt-3">
          <div className={`w-2 h-2 rounded-full ${
            isConnected ? 'bg-green-500' : 'bg-gray-400'
          }`} />
          <span className="text-xs text-muted-foreground">
            {isConnected ? 'Live data' : 'Disconnected'}
          </span>
        </div>
        
        {/* Visual effect for live updates */}
        {isConnected && (
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-500/5 to-transparent animate-pulse" />
        )}
      </CardContent>
    </Card>
  );
}

export function RealtimeMetricsDashboard() {
  const { dashboardSummary, connectionStatus, lastUpdated } = useRealtimeMetrics();
  const isConnected = connectionStatus === 'connected';

  // Loading state
  if (!dashboardSummary) {
    return (
      <div className="space-y-4" data-testid="realtime-metrics-loading">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Real-time Metrics</h3>
          <Badge variant="outline">
            {connectionStatus === 'connecting' ? 'Connecting...' : 'Loading...'}
          </Badge>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader>
                <div className="h-4 bg-muted rounded animate-pulse" />
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-muted rounded animate-pulse mb-2" />
                <div className="h-3 bg-muted rounded animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const metrics = [
    {
      title: 'Total Users',
      value: dashboardSummary.totalUsers || 0,
      trend: dashboardSummary.trends?.usersGrowth,
      icon: Users,
      testId: 'metric-total-users'
    },
    {
      title: 'Total Reviews',
      value: dashboardSummary.totalReviews || 0,
      trend: dashboardSummary.trends?.reviewsGrowth,
      icon: MessageSquare,
      testId: 'metric-total-reviews'
    },
    {
      title: 'Helpful Votes',
      value: dashboardSummary.totalVotes || 0,
      trend: dashboardSummary.trends?.votesGrowth,
      icon: ThumbsUp,
      testId: 'metric-total-votes'
    },
    {
      title: 'Active Campaigns',
      value: dashboardSummary.activeCampaigns || 0,
      trend: 0, // No trend for active campaigns
      icon: Calendar,
      testId: 'metric-active-campaigns'
    }
  ];

  return (
    <div className="space-y-4" data-testid="realtime-metrics-dashboard">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Real-time Metrics</h3>
        <div className="flex items-center gap-2">
          <Badge 
            variant={isConnected ? "default" : "secondary"}
            className={isConnected ? "bg-green-100 text-green-800" : ""}
          >
            {isConnected ? '🟢 Live' : '🔴 Offline'}
          </Badge>
          {lastUpdated && (
            <span className="text-xs text-muted-foreground">
              Updated: {new Date(lastUpdated).toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((metric) => (
          <MetricCard
            key={metric.title}
            title={metric.title}
            value={metric.value}
            trend={metric.trend}
            icon={metric.icon}
            testId={metric.testId}
            isConnected={isConnected}
          />
        ))}
      </div>

      {/* Recent activity summary */}
      {dashboardSummary.recentActivity && dashboardSummary.recentActivity.length > 0 && (
        <Card data-testid="recent-activity-summary">
          <CardHeader>
            <CardTitle className="text-base">Latest Activities</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {dashboardSummary.recentActivity.slice(0, 3).map((activity, index) => (
                <div 
                  key={`${activity.timestamp}-${index}`}
                  className="flex items-center gap-2 text-sm"
                  data-testid={`activity-summary-${index}`}
                >
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                  <span className="flex-1 truncate">{activity.description}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(activity.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}