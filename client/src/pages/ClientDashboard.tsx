import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { LogOut, Megaphone, Star, Eye, ThumbsUp, ArrowUp, Trophy, Users, CheckCircle } from "lucide-react";
import logoImage from "@assets/11_1757763754936.png";

export default function ClientDashboard() {
  const { user } = useAuth();

  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ["/api/client/analytics"],
    retry: false,
  });

  const { data: campaigns, isLoading: campaignsLoading } = useQuery({
    queryKey: ["/api/client/campaigns"],
    retry: false,
  });

  const { data: reviews, isLoading: reviewsLoading } = useQuery({
    queryKey: ["/api/client/reviews"],
    retry: false,
  });

  // Mock data for demonstration (will be replaced with real API data)
  const mockAnalytics = {
    totalCampaigns: 12,
    activeCampaigns: 4,
    completedCampaigns: 8,
    totalReviews: 156,
    avgRating: 4.2,
    totalReach: 25000,
    engagementRate: 0.067,
    conversionRate: 0.034
  };

  const mockCampaignPerformance = [
    { name: "Hydrating Serum", reviews: 24, rating: 4.5, reach: 3200 },
    { name: "Anti-Aging Cream", reviews: 32, rating: 4.2, reach: 4800 },
    { name: "Vitamin C Toner", reviews: 18, rating: 4.7, reach: 2400 },
    { name: "Cleansing Oil", reviews: 28, rating: 4.1, reach: 3600 },
    { name: "Sunscreen SPF50", reviews: 22, rating: 4.6, reach: 2900 }
  ];

  const mockRatingDistribution = [
    { rating: "5 Stars", count: 89, color: "#22c55e" },
    { rating: "4 Stars", count: 45, color: "#84cc16" },
    { rating: "3 Stars", count: 15, color: "#eab308" },
    { rating: "2 Stars", count: 5, color: "#f97316" },
    { rating: "1 Star", count: 2, color: "#ef4444" }
  ];

  const mockTrendData = [
    { month: "Jan", reviews: 12, reach: 1800 },
    { month: "Feb", reviews: 18, reach: 2400 },
    { month: "Mar", reviews: 24, reach: 3200 },
    { month: "Apr", reviews: 32, reach: 4800 },
    { month: "May", reviews: 28, reach: 3600 },
    { month: "Jun", reviews: 42, reach: 6300 }
  ];

  if (analyticsLoading || campaignsLoading || reviewsLoading) {
    return (
      <div className="min-h-screen bg-background">
        <nav className="bg-card border-b border-border sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <Link href="/">
                <img src={logoImage} alt="VeriCrew" className="h-8 cursor-pointer" />
              </Link>
              <Skeleton className="h-8 w-24" />
            </div>
          </div>
        </nav>
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-8 w-full mb-2" />
                  <Skeleton className="h-6 w-3/4" />
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Skeleton className="h-96 w-full" />
            <Skeleton className="h-96 w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="bg-card border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Link href="/">
                <img src={logoImage} alt="VeriCrew" className="h-8 cursor-pointer" data-testid="brand-logo" />
              </Link>
              <span className="text-lg font-semibold text-foreground">Campaign Analytics</span>
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                variant="outline" 
                onClick={() => window.location.href = "/api/logout"}
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-page-title">
            Campaign Analytics Dashboard
          </h1>
          <p className="text-muted-foreground" data-testid="text-page-description">
            Track your campaign performance, reviews, and user engagement
          </p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-primary/10 rounded-full mr-4">
                  <Megaphone className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Campaigns</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="metric-total-campaigns">
                    {mockAnalytics.totalCampaigns}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-accent/10 rounded-full mr-4">
                  <Star className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Reviews</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="metric-total-reviews">
                    {mockAnalytics.totalReviews}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-secondary/10 rounded-full mr-4">
                  <Eye className="h-5 w-5 text-secondary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Reach</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="metric-total-reach">
                    {mockAnalytics.totalReach.toLocaleString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-2 bg-emerald-100 rounded-full mr-4">
                  <ThumbsUp className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Avg Rating</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="metric-avg-rating">
                    {mockAnalytics.avgRating}/5.0
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Campaign Performance */}
          <Card>
            <CardHeader>
              <CardTitle>Campaign Performance</CardTitle>
              <p className="text-sm text-muted-foreground">Reviews and reach by campaign</p>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={mockCampaignPerformance}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="reviews" fill="#3b82f6" name="Reviews" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Rating Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Rating Distribution</CardTitle>
              <p className="text-sm text-muted-foreground">Distribution of review ratings</p>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={mockRatingDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="count"
                  >
                    {mockRatingDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-2 mt-4">
                {mockRatingDistribution.map((item) => (
                  <div key={item.rating} className="flex items-center">
                    <div 
                      className="w-3 h-3 rounded-full mr-2" 
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-sm">{item.rating}: {item.count}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Trend Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Monthly Trends</CardTitle>
              <p className="text-sm text-muted-foreground">Reviews and reach over time</p>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={mockTrendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="reviews" stroke="#3b82f6" strokeWidth={3} name="Reviews" />
                  <Line type="monotone" dataKey="reach" stroke="#10b981" strokeWidth={3} name="Reach" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Key Insights */}
          <Card>
            <CardHeader>
              <CardTitle>Key Insights</CardTitle>
              <p className="text-sm text-muted-foreground">Performance highlights</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center">
                  <ArrowUp className="h-5 w-5 text-green-600 mr-3" />
                  <div>
                    <p className="font-semibold text-green-800">Reviews Up 40%</p>
                    <p className="text-sm text-green-600">Compared to last month</p>
                  </div>
                </div>
                <span className="text-green-600 font-bold">+40%</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center">
                  <Star className="h-5 w-5 text-blue-600 mr-3" />
                  <div>
                    <p className="font-semibold text-blue-800">High Satisfaction</p>
                    <p className="text-sm text-blue-600">86% gave 4+ stars</p>
                  </div>
                </div>
                <span className="text-blue-600 font-bold">86%</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-amber-50 rounded-lg border border-amber-200">
                <div className="flex items-center">
                  <Trophy className="h-5 w-5 text-amber-600 mr-3" />
                  <div>
                    <p className="font-semibold text-amber-800">Top Campaign</p>
                    <p className="text-sm text-amber-600">Vitamin C Toner (4.7★)</p>
                  </div>
                </div>
                <span className="text-amber-600 font-bold">4.7★</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg border border-purple-200">
                <div className="flex items-center">
                  <Users className="h-5 w-5 text-purple-600 mr-3" />
                  <div>
                    <p className="font-semibold text-purple-800">Engagement Rate</p>
                    <p className="text-sm text-purple-600">6.7% interaction rate</p>
                  </div>
                </div>
                <span className="text-purple-600 font-bold">6.7%</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Campaigns Table */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Campaigns</CardTitle>
            <p className="text-sm text-muted-foreground">Latest campaign performance details</p>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-semibold text-muted-foreground">Campaign</th>
                    <th className="text-left p-3 font-semibold text-muted-foreground">Status</th>
                    <th className="text-left p-3 font-semibold text-muted-foreground">Reviews</th>
                    <th className="text-left p-3 font-semibold text-muted-foreground">Rating</th>
                    <th className="text-left p-3 font-semibold text-muted-foreground">Reach</th>
                    <th className="text-left p-3 font-semibold text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {mockCampaignPerformance.map((campaign, index) => (
                    <tr key={index} className="border-b hover:bg-muted/50">
                      <td className="p-3">
                        <div className="font-medium">{campaign.name}</div>
                        <div className="text-sm text-muted-foreground">Beauty Product</div>
                      </td>
                      <td className="p-3">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Completed
                        </span>
                      </td>
                      <td className="p-3 font-medium">{campaign.reviews}</td>
                      <td className="p-3">
                        <div className="flex items-center">
                          <span className="font-medium mr-1">{campaign.rating}</span>
                          <Star className="h-4 w-4 text-amber-400" fill="currentColor" />
                        </div>
                      </td>
                      <td className="p-3 font-medium">{campaign.reach.toLocaleString()}</td>
                      <td className="p-3">
                        <Button variant="ghost" size="sm" data-testid={`button-view-campaign-${index}`}>
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}