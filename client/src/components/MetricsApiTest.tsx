import { useState } from 'react';
import { useTimeSeriesMetrics, useTopReviews, useInfluentialCrew, useCampaignPerformance, useUserTierDistribution, useDashboardSummary } from '@/hooks/useMetricsApi';
import { useDateRangeFilter } from '@/components/DateRangeFilter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RefreshCw, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';

function ApiTestCard({ 
  title, 
  description, 
  status, 
  data, 
  error, 
  onRefetch, 
  isRefetching 
}: {
  title: string;
  description: string;
  status: 'loading' | 'error' | 'success' | 'idle';
  data?: any;
  error?: any;
  onRefetch: () => void;
  isRefetching?: boolean;
}) {
  const getStatusIcon = () => {
    switch (status) {
      case 'loading':
        return <Clock className="h-4 w-4 text-blue-500" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusBadge = () => {
    switch (status) {
      case 'loading':
        return <Badge variant="secondary">Loading</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
      case 'success':
        return <Badge variant="default">Success</Badge>;
      default:
        return <Badge variant="outline">Idle</Badge>;
    }
  };

  return (
    <Card data-testid={`api-test-${title.toLowerCase().replace(/\s+/g, '-')}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {getStatusIcon()}
            <CardTitle className="text-lg">{title}</CardTitle>
            {getStatusBadge()}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onRefetch}
            disabled={isRefetching}
            data-testid={`button-refetch-${title.toLowerCase().replace(/\s+/g, '-')}`}
          >
            <RefreshCw className={`h-4 w-4 ${isRefetching ? 'animate-spin' : ''}`} />
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">{description}</p>
      </CardHeader>
      <CardContent>
        {status === 'loading' && (
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        )}
        
        {status === 'error' && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Error:</strong> {error?.message || 'Unknown error occurred'}
            </AlertDescription>
          </Alert>
        )}

        {status === 'success' && data && (
          <div className="space-y-2 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <strong>Response Type:</strong> {typeof data}
              </div>
              <div>
                <strong>Has Data:</strong> {data.data ? 'Yes' : 'No'}
              </div>
              {data.data && Array.isArray(data.data) && (
                <div>
                  <strong>Data Count:</strong> {data.data.length}
                </div>
              )}
              {data.summary && (
                <div>
                  <strong>Has Summary:</strong> Yes
                </div>
              )}
            </div>
            
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-medium">View Raw Response</summary>
              <pre className="mt-2 p-2 bg-gray-50 dark:bg-gray-800 rounded text-xs overflow-auto max-h-32">
                {JSON.stringify(data, null, 2)}
              </pre>
            </details>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function MetricsApiTest() {
  const { startDate, endDate, interval, handleDateRangeChange, handleIntervalChange } = useDateRangeFilter();
  const [topReviewsLimit, setTopReviewsLimit] = useState(10);
  const [influentialCrewLimit, setInfluentialCrewLimit] = useState(10);

  // API Hooks
  const timeSeriesQuery = useTimeSeriesMetrics(startDate, endDate, interval);
  const topReviewsQuery = useTopReviews(topReviewsLimit);
  const influentialCrewQuery = useInfluentialCrew(influentialCrewLimit);
  const campaignPerformanceQuery = useCampaignPerformance(startDate, endDate);
  const userTierQuery = useUserTierDistribution();
  const dashboardSummaryQuery = useDashboardSummary();

  const refetchAll = () => {
    timeSeriesQuery.refetch();
    topReviewsQuery.refetch();
    influentialCrewQuery.refetch();
    campaignPerformanceQuery.refetch();
    userTierQuery.refetch();
    dashboardSummaryQuery.refetch();
  };

  const getQueryStatus = (query: any) => {
    if (query.isLoading) return 'loading';
    if (query.isError) return 'error';
    if (query.isSuccess) return 'success';
    return 'idle';
  };

  return (
    <div className="space-y-6" data-testid="metrics-api-test">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Metrics API Integration Test</h2>
          <p className="text-muted-foreground">
            Test all metrics API endpoints with real-time parameter updates
          </p>
        </div>
        <Button onClick={refetchAll} className="gap-2" data-testid="button-refetch-all">
          <RefreshCw className="h-4 w-4" />
          Refetch All APIs
        </Button>
      </div>

      <Tabs defaultValue="date-filtered" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="date-filtered">Date Filtered APIs</TabsTrigger>
          <TabsTrigger value="parameterized">Parameterized APIs</TabsTrigger>
          <TabsTrigger value="simple">Simple APIs</TabsTrigger>
        </TabsList>

        <TabsContent value="date-filtered" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Date Range Controls</CardTitle>
              <p className="text-sm text-muted-foreground">
                These parameters are sent to time-series and campaign performance APIs
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="start-date">Start Date</Label>
                  <Input
                    id="start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => handleDateRangeChange(e.target.value, endDate)}
                    data-testid="input-start-date"
                  />
                </div>
                <div>
                  <Label htmlFor="end-date">End Date</Label>
                  <Input
                    id="end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => handleDateRangeChange(startDate, e.target.value)}
                    data-testid="input-end-date"
                  />
                </div>
                <div>
                  <Label htmlFor="interval">Interval</Label>
                  <Select value={interval} onValueChange={handleIntervalChange}>
                    <SelectTrigger id="interval" data-testid="select-interval">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="day">Daily</SelectItem>
                      <SelectItem value="week">Weekly</SelectItem>
                      <SelectItem value="month">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ApiTestCard
              title="Time Series Metrics"
              description={`GET /api/admin/metrics/timeseries?startDate=${startDate}&endDate=${endDate}&interval=${interval}`}
              status={getQueryStatus(timeSeriesQuery)}
              data={timeSeriesQuery.data}
              error={timeSeriesQuery.error}
              onRefetch={() => timeSeriesQuery.refetch()}
              isRefetching={timeSeriesQuery.isRefetching}
            />

            <ApiTestCard
              title="Campaign Performance"
              description={`GET /api/admin/metrics/campaign-performance?startDate=${startDate}&endDate=${endDate}`}
              status={getQueryStatus(campaignPerformanceQuery)}
              data={campaignPerformanceQuery.data}
              error={campaignPerformanceQuery.error}
              onRefetch={() => campaignPerformanceQuery.refetch()}
              isRefetching={campaignPerformanceQuery.isRefetching}
            />
          </div>
        </TabsContent>

        <TabsContent value="parameterized" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Parameter Controls</CardTitle>
              <p className="text-sm text-muted-foreground">
                These parameters control the limit for list-based APIs
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="top-reviews-limit">Top Reviews Limit</Label>
                  <Input
                    id="top-reviews-limit"
                    type="number"
                    min="1"
                    max="100"
                    value={topReviewsLimit}
                    onChange={(e) => setTopReviewsLimit(Number(e.target.value))}
                    data-testid="input-top-reviews-limit"
                  />
                </div>
                <div>
                  <Label htmlFor="influential-crew-limit">Influential Crew Limit</Label>
                  <Input
                    id="influential-crew-limit"
                    type="number"
                    min="1"
                    max="100"
                    value={influentialCrewLimit}
                    onChange={(e) => setInfluentialCrewLimit(Number(e.target.value))}
                    data-testid="input-influential-crew-limit"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ApiTestCard
              title="Top Reviews"
              description={`GET /api/admin/metrics/top-reviews?limit=${topReviewsLimit}`}
              status={getQueryStatus(topReviewsQuery)}
              data={topReviewsQuery.data}
              error={topReviewsQuery.error}
              onRefetch={() => topReviewsQuery.refetch()}
              isRefetching={topReviewsQuery.isRefetching}
            />

            <ApiTestCard
              title="Influential Crew"
              description={`GET /api/admin/metrics/influential-crew?limit=${influentialCrewLimit}`}
              status={getQueryStatus(influentialCrewQuery)}
              data={influentialCrewQuery.data}
              error={influentialCrewQuery.error}
              onRefetch={() => influentialCrewQuery.refetch()}
              isRefetching={influentialCrewQuery.isRefetching}
            />
          </div>
        </TabsContent>

        <TabsContent value="simple" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ApiTestCard
              title="User Tier Distribution"
              description="GET /api/admin/metrics/user-tiers"
              status={getQueryStatus(userTierQuery)}
              data={userTierQuery.data}
              error={userTierQuery.error}
              onRefetch={() => userTierQuery.refetch()}
              isRefetching={userTierQuery.isRefetching}
            />

            <ApiTestCard
              title="Dashboard Summary"
              description="GET /api/admin/metrics/dashboard-summary"
              status={getQueryStatus(dashboardSummaryQuery)}
              data={dashboardSummaryQuery.data}
              error={dashboardSummaryQuery.error}
              onRefetch={() => dashboardSummaryQuery.refetch()}
              isRefetching={dashboardSummaryQuery.isRefetching}
            />
          </div>
        </TabsContent>
      </Tabs>

      {/* Overall Test Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Test Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-blue-500">
                {[timeSeriesQuery, topReviewsQuery, influentialCrewQuery, campaignPerformanceQuery, userTierQuery, dashboardSummaryQuery]
                  .filter(q => q.isLoading).length}
              </div>
              <div className="text-sm text-muted-foreground">Loading</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-500">
                {[timeSeriesQuery, topReviewsQuery, influentialCrewQuery, campaignPerformanceQuery, userTierQuery, dashboardSummaryQuery]
                  .filter(q => q.isSuccess).length}
              </div>
              <div className="text-sm text-muted-foreground">Success</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-red-500">
                {[timeSeriesQuery, topReviewsQuery, influentialCrewQuery, campaignPerformanceQuery, userTierQuery, dashboardSummaryQuery]
                  .filter(q => q.isError).length}
              </div>
              <div className="text-sm text-muted-foreground">Error</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-500">6</div>
              <div className="text-sm text-muted-foreground">Total APIs</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-500">
                {startDate} to {endDate}
              </div>
              <div className="text-sm text-muted-foreground">Date Range</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-orange-500">{interval}</div>
              <div className="text-sm text-muted-foreground">Interval</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}