import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { 
  Download, Filter, Calendar, Users, TrendingUp, Package, 
  Star, Eye, RefreshCw, Maximize2, BarChart3, PieChartIcon
} from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface DashboardFilters {
  dateRange: 'week' | 'month' | 'quarter' | 'year' | 'custom';
  startDate?: string;
  endDate?: string;
  region?: string;
  category?: string;
  brand?: string;
}

interface DrilldownData {
  type: 'campaign' | 'user' | 'product' | 'review';
  id: string;
  data: any;
}

export function InteractiveDashboard() {
  const [filters, setFilters] = useState<DashboardFilters>({
    dateRange: 'month'
  });
  const [selectedChart, setSelectedChart] = useState<string | null>(null);
  const [drilldownData, setDrilldownData] = useState<DrilldownData | null>(null);
  const [showDrilldown, setShowDrilldown] = useState(false);

  // Main dashboard data query
  const { data: dashboardData, isLoading, refetch } = useQuery({
    queryKey: ['/api/admin/dashboard/interactive', filters],
    queryFn: async () => {
      try {
        const response = await apiRequest('POST', '/api/admin/dashboard/interactive', filters);
        const data = await response.json();
        return data;
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
        return {
          overview: {
            totalCampaigns: 0,
            activeCampaigns: 0,
            totalUsers: 0,
            totalReviews: 0,
            averageRating: 0,
            completionRate: 0
          },
          campaignTrends: [],
          userGrowth: [],
          regionDistribution: [],
          categoryPerformance: [],
          reviewSentiment: [],
          topProducts: []
        };
      }
    }
  });

  // Handle chart clicks for drill-down
  const handleChartClick = async (chartType: string, dataPoint: any) => {
    try {
      let drilldownType: DrilldownData['type'];
      let drilldownId: string;

      switch (chartType) {
        case 'campaigns':
          drilldownType = 'campaign';
          drilldownId = dataPoint.campaignId;
          break;
        case 'users':
          drilldownType = 'user';
          drilldownId = dataPoint.userId;
          break;
        case 'products':
          drilldownType = 'product';
          drilldownId = dataPoint.productId;
          break;
        default:
          return;
      }

      const response = await apiRequest('GET', `/api/admin/dashboard/drilldown/${drilldownType}/${drilldownId}`);
      const data = await response.json();
      
      setDrilldownData({
        type: drilldownType,
        id: drilldownId,
        data
      });
      setShowDrilldown(true);
    } catch (error) {
      console.error('Failed to load drill-down data:', error);
    }
  };

  // Export dashboard data
  const handleExport = async (format: 'csv' | 'pdf') => {
    try {
      const response = await apiRequest('POST', `/api/admin/dashboard/export/${format}`, {
        filters,
        charts: selectedChart ? [selectedChart] : 'all'
      });
      
      // Handle file download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dashboard-${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Failed to export dashboard:', error);
    }
  };

  const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#0088fe'];

  return (
    <div className="space-y-6">
      {/* Dashboard Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="dashboard-title">
            Interactive Analytics Dashboard
          </h1>
          <p className="text-gray-600">
            Comprehensive insights with drill-down capabilities
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isLoading}
            data-testid="button-refresh-dashboard"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            onClick={() => handleExport('csv')}
            data-testid="button-export-csv"
          >
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            onClick={() => handleExport('pdf')}
            data-testid="button-export-pdf"
          >
            <Download className="h-4 w-4 mr-2" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* Filters Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="h-5 w-5 mr-2" />
            Dashboard Filters
          </CardTitle>
          <CardDescription>
            Customize your analytics view with advanced filtering options
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <div>
              <Label htmlFor="dateRange">Date Range</Label>
              <Select
                value={filters.dateRange}
                onValueChange={(value) => setFilters(prev => ({ ...prev, dateRange: value as any }))}
              >
                <SelectTrigger data-testid="select-date-range">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">Last Week</SelectItem>
                  <SelectItem value="month">Last Month</SelectItem>
                  <SelectItem value="quarter">Last Quarter</SelectItem>
                  <SelectItem value="year">Last Year</SelectItem>
                  <SelectItem value="custom">Custom Range</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {filters.dateRange === 'custom' && (
              <>
                <div>
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={filters.startDate || ''}
                    onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                    data-testid="input-start-date"
                  />
                </div>
                <div>
                  <Label htmlFor="endDate">End Date</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={filters.endDate || ''}
                    onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                    data-testid="input-end-date"
                  />
                </div>
              </>
            )}

            <div>
              <Label htmlFor="region">Region</Label>
              <Select
                value={filters.region || 'all'}
                onValueChange={(value) => setFilters(prev => ({ ...prev, region: value === 'all' ? undefined : value }))}
              >
                <SelectTrigger data-testid="select-region">
                  <SelectValue placeholder="All Regions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Regions</SelectItem>
                  <SelectItem value="US">United States</SelectItem>
                  <SelectItem value="CA">Canada</SelectItem>
                  <SelectItem value="UK">United Kingdom</SelectItem>
                  <SelectItem value="AU">Australia</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="category">Category</Label>
              <Select
                value={filters.category || 'all'}
                onValueChange={(value) => setFilters(prev => ({ ...prev, category: value === 'all' ? undefined : value }))}
              >
                <SelectTrigger data-testid="select-category">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="skincare">Skincare</SelectItem>
                  <SelectItem value="makeup">Makeup</SelectItem>
                  <SelectItem value="haircare">Hair Care</SelectItem>
                  <SelectItem value="fragrance">Fragrance</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="brand">Brand</Label>
              <Select
                value={filters.brand || 'all'}
                onValueChange={(value) => setFilters(prev => ({ ...prev, brand: value === 'all' ? undefined : value }))}
              >
                <SelectTrigger data-testid="select-brand">
                  <SelectValue placeholder="All Brands" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Brands</SelectItem>
                  <SelectItem value="brand1">Beauty Brand A</SelectItem>
                  <SelectItem value="brand2">K-Beauty Co</SelectItem>
                  <SelectItem value="brand3">Glow Labs</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Overview KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card className="cursor-pointer hover:shadow-md transition-shadow" 
              onClick={() => handleChartClick('campaigns', { campaignId: 'overview' })}
              data-testid="kpi-card-campaigns">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Campaigns</p>
                <p className="text-2xl font-bold">{dashboardData?.overview?.totalCampaigns || 0}</p>
              </div>
              <Package className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => handleChartClick('campaigns', { campaignId: 'active' })}
              data-testid="kpi-card-active-campaigns">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Campaigns</p>
                <p className="text-2xl font-bold text-green-600">{dashboardData?.overview?.activeCampaigns || 0}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => handleChartClick('users', { userId: 'overview' })}
              data-testid="kpi-card-users">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Users</p>
                <p className="text-2xl font-bold">{dashboardData?.overview?.totalUsers || 0}</p>
              </div>
              <Users className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => handleChartClick('reviews', { reviewId: 'overview' })}
              data-testid="kpi-card-reviews">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Reviews</p>
                <p className="text-2xl font-bold">{dashboardData?.overview?.totalReviews || 0}</p>
              </div>
              <Star className="h-8 w-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card data-testid="kpi-card-rating">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Avg Rating</p>
                <p className="text-2xl font-bold">{(dashboardData?.overview?.averageRating || 0).toFixed(1)}</p>
              </div>
              <Star className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card data-testid="kpi-card-completion">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Completion Rate</p>
                <p className="text-2xl font-bold">{(dashboardData?.overview?.completionRate || 0).toFixed(1)}%</p>
              </div>
              <BarChart3 className="h-8 w-8 text-indigo-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Interactive Charts */}
      <Tabs defaultValue="trends" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="trends" data-testid="tab-trends">Trends</TabsTrigger>
          <TabsTrigger value="distribution" data-testid="tab-distribution">Distribution</TabsTrigger>
          <TabsTrigger value="performance" data-testid="tab-performance">Performance</TabsTrigger>
          <TabsTrigger value="sentiment" data-testid="tab-sentiment">Sentiment</TabsTrigger>
        </TabsList>

        <TabsContent value="trends" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Campaign Trends */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Campaign Trends</CardTitle>
                  <CardDescription>Campaign creation and completion over time</CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedChart('campaign-trends')}
                  data-testid="button-expand-campaign-trends"
                >
                  <Maximize2 className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart
                    data={dashboardData?.campaignTrends || []}
                    onClick={(data) => data?.activePayload?.[0] && handleChartClick('campaigns', data.activePayload[0].payload)}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="created" stroke="#8884d8" strokeWidth={2} />
                    <Line type="monotone" dataKey="completed" stroke="#82ca9d" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* User Growth */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>User Growth</CardTitle>
                  <CardDescription>New user registrations over time</CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedChart('user-growth')}
                  data-testid="button-expand-user-growth"
                >
                  <Maximize2 className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart
                    data={dashboardData?.userGrowth || []}
                    onClick={(data) => data?.activePayload?.[0] && handleChartClick('users', data.activePayload[0].payload)}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Area type="monotone" dataKey="newUsers" stroke="#8884d8" fill="#8884d8" />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="distribution" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Region Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>User Distribution by Region</CardTitle>
                <CardDescription>Geographic spread of user base</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={dashboardData?.regionDistribution || []}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      onClick={(data) => handleChartClick('users', { region: data.name })}
                    >
                      {(dashboardData?.regionDistribution || []).map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Category Performance */}
            <Card>
              <CardHeader>
                <CardTitle>Performance by Category</CardTitle>
                <CardDescription>Campaign success rate by product category</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={dashboardData?.categoryPerformance || []}
                    onClick={(data) => data?.activePayload?.[0] && handleChartClick('products', data.activePayload[0].payload)}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="category" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="campaigns" fill="#8884d8" />
                    <Bar dataKey="completionRate" fill="#82ca9d" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          {/* Top Performing Products */}
          <Card>
            <CardHeader>
              <CardTitle>Top Performing Products</CardTitle>
              <CardDescription>Products with highest engagement and ratings</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart
                  data={dashboardData?.topProducts || []}
                  layout="horizontal"
                  onClick={(data) => data?.activePayload?.[0] && handleChartClick('products', data.activePayload[0].payload)}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={120} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="rating" fill="#8884d8" />
                  <Bar dataKey="reviews" fill="#82ca9d" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sentiment" className="space-y-6">
          {/* Review Sentiment Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Review Sentiment Analysis</CardTitle>
              <CardDescription>Distribution of review sentiments over time</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <AreaChart
                  data={dashboardData?.reviewSentiment || []}
                  onClick={(data) => data?.activePayload?.[0] && handleChartClick('reviews', data.activePayload[0].payload)}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="positive" stackId="1" stroke="#82ca9d" fill="#82ca9d" />
                  <Area type="monotone" dataKey="neutral" stackId="1" stroke="#ffc658" fill="#ffc658" />
                  <Area type="monotone" dataKey="negative" stackId="1" stroke="#ff7300" fill="#ff7300" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Drill-down Modal */}
      <Dialog open={showDrilldown} onOpenChange={setShowDrilldown}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Detailed View: {drilldownData?.type.charAt(0).toUpperCase()}{drilldownData?.type.slice(1)} Analysis
            </DialogTitle>
            <DialogDescription>
              Deep dive into {drilldownData?.type} data and related metrics
            </DialogDescription>
          </DialogHeader>
          
          {drilldownData && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {drilldownData.data?.metrics?.map((metric: any, index: number) => (
                  <Card key={index}>
                    <CardContent className="p-4">
                      <div className="text-center">
                        <p className="text-sm text-gray-600">{metric.label}</p>
                        <p className="text-2xl font-bold">{metric.value}</p>
                        {metric.change && (
                          <Badge variant={metric.change > 0 ? 'default' : 'destructive'}>
                            {metric.change > 0 ? '+' : ''}{metric.change}%
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              
              {drilldownData.data?.chartData && (
                <Card>
                  <CardHeader>
                    <CardTitle>Detailed Analytics</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={drilldownData.data.chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="value" stroke="#8884d8" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}