import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Download, TrendingUp, PieChart as PieChartIcon, BarChart3 } from "lucide-react";
import { 
  BasicLineChart, 
  BasicPieChart, 
  BasicBarChart,
  EnhancedChartContainer
} from "@/components/charts";
import { 
  mockTimeSeriesData, 
  mockTierDistribution, 
  mockTopReviewers,
  mockRatingDistribution,
  mockCampaignStatusData,
  mockCategoryPerformance,
  generateRandomTimeSeriesData,
  generateRandomPieData,
  generateRandomBarData 
} from "@/data/mockChartData";
import { 
  createLineChartConfig, 
  createBarChartConfig, 
  formatNumber,
  formatPercentage 
} from "@/lib/chartUtils";

export default function ChartsDemo() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Simulate loading state
  const handleRefresh = async () => {
    setIsLoading(true);
    setError(null);
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsLoading(false);
  };

  // Simulate error state
  const handleSimulateError = () => {
    setError("Failed to load chart data. Please try again.");
  };

  // Clear error state
  const handleClearError = () => {
    setError(null);
  };

  // Export functionality
  const handleExport = () => {
    console.log("Exporting chart data...");
    // Implementation would go here
  };

  // Prepare line chart data
  const lineChartLines = createLineChartConfig([
    { dataKey: 'userCount', name: 'New Users', color: '#8884d8' },
    { dataKey: 'reviewCount', name: 'Reviews', color: '#82ca9d' },
    { dataKey: 'voteCount', name: 'Helpful Votes', color: '#ffc658' }
  ]);

  // Prepare bar chart data
  const barChartBars = createBarChartConfig([
    { dataKey: 'helpfulVotes', name: 'Helpful Votes', color: '#8884d8' },
    { dataKey: 'reviews', name: 'Reviews', color: '#82ca9d' }
  ]);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="title-charts-demo">
            VeriCrew Charts Demo
          </h1>
          <p className="text-muted-foreground">
            Recharts 기반 차트 컴포넌트 데모 페이지
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">
            <TrendingUp className="h-3 w-3 mr-1" />
            Live Demo
          </Badge>
        </div>
      </div>

      <Tabs defaultValue="basic-charts" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="basic-charts" data-testid="tab-basic-charts">
            Basic Charts
          </TabsTrigger>
          <TabsTrigger value="enhanced-charts" data-testid="tab-enhanced-charts">
            Enhanced Charts
          </TabsTrigger>
          <TabsTrigger value="interactive-demo" data-testid="tab-interactive-demo">
            Interactive Demo
          </TabsTrigger>
        </TabsList>

        <TabsContent value="basic-charts" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Basic Line Chart */}
            <BasicLineChart
              data={mockTimeSeriesData}
              lines={lineChartLines}
              title="User Growth Trend"
              description="Daily user registration and engagement metrics"
              height={300}
              className="col-span-1 lg:col-span-2"
              data-testid="chart-basic-line"
            />

            {/* Basic Pie Chart */}
            <BasicPieChart
              data={mockTierDistribution}
              title="User Tier Distribution"
              description="Distribution of users across different tiers"
              height={300}
              data-testid="chart-basic-pie"
            />

            {/* Basic Bar Chart */}
            <BasicBarChart
              data={mockTopReviewers}
              bars={barChartBars}
              title="Top Reviewers Performance"
              description="Performance metrics for top reviewers"
              height={300}
              data-testid="chart-basic-bar"
            />
          </div>
        </TabsContent>

        <TabsContent value="enhanced-charts" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Enhanced Chart with Controls */}
            <EnhancedChartContainer
              title="Campaign Status Distribution"
              description="Current status breakdown of all campaigns"
              icon="pie"
              onRefresh={handleRefresh}
              onExport={handleExport}
              isLoading={isLoading}
              error={error ?? undefined}
              refreshing={isLoading}
              showControls={true}
              height={300}
              className="col-span-1 lg:col-span-2"
              data-testid="chart-enhanced-pie"
            >
              <BasicPieChart
                data={mockCampaignStatusData.map(item => ({
                  name: item.status,
                  value: item.count
                }))}
                title=""
                showLegend={true}
                height={300}
              />
            </EnhancedChartContainer>

            {/* Enhanced Bar Chart */}
            <EnhancedChartContainer
              title="Rating Distribution"
              description="Distribution of user ratings (1-5 stars)"
              icon="bar"
              onRefresh={handleRefresh}
              isLoading={isLoading}
              height={300}
              data-testid="chart-enhanced-bar"
            >
              <BasicBarChart
                data={mockRatingDistribution.map(item => ({
                  name: `${item.rating}⭐`,
                  count: item.count
                }))}
                bars={[{ dataKey: 'count', name: 'Reviews', color: '#8884d8' }]}
                title=""
                height={300}
              />
            </EnhancedChartContainer>

            {/* Enhanced Line Chart */}
            <EnhancedChartContainer
              title="Category Performance"
              description="Performance metrics by product category"
              icon="line"
              onRefresh={handleRefresh}
              isLoading={isLoading}
              height={300}
              data-testid="chart-enhanced-line"
            >
              <BasicBarChart
                data={mockCategoryPerformance.map(item => ({
                  name: item.category,
                  products: item.products,
                  reviews: item.reviews
                }))}
                bars={[
                  { dataKey: 'products', name: 'Products', color: '#8884d8' },
                  { dataKey: 'reviews', name: 'Reviews', color: '#82ca9d' }
                ]}
                title=""
                height={300}
              />
            </EnhancedChartContainer>
          </div>
        </TabsContent>

        <TabsContent value="interactive-demo" className="space-y-6">
          <Card data-testid="card-interactive-controls">
            <CardHeader>
              <CardTitle>Interactive Chart Controls</CardTitle>
              <CardDescription>
                Test different chart states and functionality
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={handleRefresh}
                  disabled={isLoading}
                  data-testid="button-refresh-demo"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                  Refresh Data
                </Button>
                <Button
                  variant="outline"
                  onClick={handleSimulateError}
                  data-testid="button-simulate-error"
                >
                  Simulate Error
                </Button>
                <Button
                  variant="outline"
                  onClick={handleClearError}
                  data-testid="button-clear-error"
                >
                  Clear Error
                </Button>
                <Button
                  variant="outline"
                  onClick={handleExport}
                  data-testid="button-export-demo"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export Data
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Random Generated Charts */}
            <EnhancedChartContainer
              title="Random Time Series"
              description="Dynamically generated time series data"
              icon="line"
              onRefresh={handleRefresh}
              isLoading={isLoading}
              error={error ?? undefined}
              height={300}
              data-testid="chart-random-line"
            >
              <BasicLineChart
                data={generateRandomTimeSeriesData(14, 50, 15)}
                lines={[
                  { dataKey: 'value', name: 'Value', color: '#8884d8' },
                  { dataKey: 'cumulative', name: 'Cumulative', color: '#82ca9d' }
                ]}
                title=""
                height={300}
              />
            </EnhancedChartContainer>

            <EnhancedChartContainer
              title="Random Categories"
              description="Dynamically generated category data"
              icon="pie"
              onRefresh={handleRefresh}
              isLoading={isLoading}
              error={error ?? undefined}
              height={300}
              data-testid="chart-random-pie"
            >
              <BasicPieChart
                data={generateRandomPieData(['A', 'B', 'C', 'D', 'E'], 500)}
                title=""
                showLabels={true}
                showLegend={true}
                height={300}
              />
            </EnhancedChartContainer>
          </div>

          {/* Statistics Summary */}
          <Card data-testid="card-statistics">
            <CardHeader>
              <CardTitle>Chart Statistics</CardTitle>
              <CardDescription>
                Summary of chart components and data points
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {mockTimeSeriesData.length}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Time Series Points
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {mockTierDistribution.length}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Tier Categories
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-600">
                    {mockTopReviewers.length}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Top Reviewers
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {formatNumber(mockTierDistribution.reduce((sum, item) => sum + item.value, 0))}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Total Users
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}