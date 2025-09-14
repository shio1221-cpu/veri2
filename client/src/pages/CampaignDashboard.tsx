import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import logoImage from "@assets/11_1757763754936.png";
import { CampaignMetrics } from "@shared/schema";
import { 
  Plus, 
  Search, 
  Filter, 
  Calendar, 
  Users, 
  Target, 
  TrendingUp,
  ArrowUpRight,
  MoreHorizontal,
  Edit3,
  Eye,
  UserCheck
} from "lucide-react";

interface Campaign {
  id: string;
  name: string;
  brand: string;
  status: string;
  region: string;
  slotsTotal: number;
  slotsRemaining: number;
  applicationStart: string;
  applicationEnd: string;
  testingPeriodDays: number;
  totalApplicants: number;
  totalAccepted: number;
  totalCompleted: number;
  reviewSubmissionRate: number;
  product?: {
    name: string;
    category: string;
  };
}

// API Response Types
interface AdminCampaignsResponse {
  campaigns: Campaign[];
  total?: number;
}

interface BrandsResponse extends Array<string> {}

export default function CampaignDashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [brandFilter, setBrandFilter] = useState("all");

  // Fetch campaign metrics
  const { data: metrics, isLoading: metricsLoading } = useQuery<CampaignMetrics>({
    queryKey: ['/api/admin/campaign-metrics'],
    enabled: !!user?.isAdmin,
  });

  // Fetch campaigns with filtering
  const { data: campaignsData, isLoading: campaignsLoading } = useQuery<AdminCampaignsResponse>({
    queryKey: ['/api/admin/campaigns', { status: statusFilter, region: regionFilter, brand: brandFilter, search: searchTerm }],
    enabled: !!user?.isAdmin,
  });

  // Fetch brands for filtering
  const { data: brands } = useQuery<BrandsResponse>({
    queryKey: ['/api/brands'],
    enabled: !!user?.isAdmin,
  });

  useEffect(() => {
    if (!authLoading && (!user || !user.isAdmin)) {
      toast({
        title: t('msg.accessDenied.title', {}, 'Access Denied'),
        description: t('msg.accessDenied.desc', {}, 'Admin access required. Redirecting...'),
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 1500);
    }
  }, [user, authLoading, toast]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user?.isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">{t('msg.error.accessDenied', {}, 'Access Denied')}</h1>
          <p className="text-muted-foreground">{t('msg.error.adminRequired', {}, 'Admin access required')}</p>
        </div>
      </div>
    );
  }

  const campaigns: Campaign[] = campaignsData?.campaigns || [];
  const uniqueRegions: string[] = Array.from(new Set(campaigns.map((c: Campaign) => c.region)));

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'draft': return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
      case 'completed': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'paused': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const filteredCampaigns = campaigns.filter((campaign: Campaign) => {
    const matchesSearch = campaign.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         campaign.brand.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || campaign.status === statusFilter;
    const matchesRegion = regionFilter === "all" || campaign.region === regionFilter;
    const matchesBrand = brandFilter === "all" || campaign.brand === brandFilter;
    
    return matchesSearch && matchesStatus && matchesRegion && matchesBrand;
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="bg-card border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <img src={logoImage} alt="VeriCrew" className="h-8 cursor-pointer" onClick={() => window.location.href = "/discover"} data-testid="brand-logo" />
              <span className="text-sm text-muted-foreground">{t('campaign.management.title')}</span>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/admin" className="text-muted-foreground hover:text-foreground">
                <Users className="w-4 h-4 mr-2 inline" />
                {t('nav.adminDashboard', {}, 'Admin Dashboard')}
              </Link>
              <Link href="/" className="text-muted-foreground hover:text-foreground">
                <ArrowUpRight className="w-4 h-4 mr-2 inline" />
                {t('nav.crewView', {}, 'Crew View')}
              </Link>
              <button 
                onClick={() => window.location.href = "/api/logout"}
                className="text-muted-foreground hover:text-foreground"
                data-testid="button-logout"
              >
                {t('nav.logout', {}, 'Logout')}
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-page-title">
              {t('nav.campaignDashboard', {}, 'Campaign Dashboard')}
            </h1>
            <p className="text-muted-foreground" data-testid="text-page-description">
              {t('campaign.page.description', {}, 'Manage your K-beauty testing campaigns with hotel reservation board style interface')}
            </p>
          </div>
          <Button className="bg-primary text-primary-foreground" data-testid="button-create-campaign">
            <Plus className="w-4 h-4 mr-2" />
            {t('campaign.actions.create', {}, 'Create Campaign')}
          </Button>
        </div>

        {/* Metrics Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {metricsLoading ? (
            [...Array(4)].map((_, i) => (
              <Card key={i} className="p-6">
                <Skeleton className="h-4 w-16 mb-2" />
                <Skeleton className="h-8 w-12 mb-2" />
                <Skeleton className="h-3 w-20" />
              </Card>
            ))
          ) : (
            <>
              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{t('campaign.metrics.total', {}, 'Total Campaigns')}</p>
                    <p className="text-2xl font-bold" data-testid="metric-total-campaigns">
                      {metrics?.totalCampaigns || campaigns.length}
                    </p>
                  </div>
                  <Target className="w-8 h-8 text-primary" />
                </div>
                <p className="text-xs text-muted-foreground mt-2">{t('common.timeframe.allTime', {}, 'All time')}</p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{t('campaign.metrics.active', {}, 'Active Campaigns')}</p>
                    <p className="text-2xl font-bold text-green-600" data-testid="metric-active-campaigns">
                      {metrics?.activeCampaigns || campaigns.filter((c: Campaign) => c.status === 'active').length}
                    </p>
                  </div>
                  <Calendar className="w-8 h-8 text-green-600" />
                </div>
                <p className="text-xs text-muted-foreground mt-2">{t('common.status.currentlyRunning', {}, 'Currently running')}</p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Applicants</p>
                    <p className="text-2xl font-bold text-blue-600" data-testid="metric-total-applicants">
                      {metrics?.totalApplicants || campaigns.reduce((sum: number, c: Campaign) => sum + (c.totalApplicants || 0), 0)}
                    </p>
                  </div>
                  <Users className="w-8 h-8 text-blue-600" />
                </div>
                <p className="text-xs text-muted-foreground mt-2">All campaigns</p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Avg Completion</p>
                    <p className="text-2xl font-bold text-purple-600" data-testid="metric-completion-rate">
                      {metrics?.avgCompletionRate ? `${metrics.avgCompletionRate.toFixed(1)}%` : '0%'}
                    </p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-purple-600" />
                </div>
                <p className="text-xs text-muted-foreground mt-2">Success rate</p>
              </Card>
            </>
          )}
        </div>

        {/* Filters and Search */}
        <Card className="p-6 mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={t('campaign.search.placeholder', {}, 'Search campaigns by name or brand...')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-campaigns"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-4">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40" data-testid="select-status-filter">
                  <SelectValue placeholder={t('campaign.filter.allStatus')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('campaign.filter.allStatus')}</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>

              <Select value={regionFilter} onValueChange={setRegionFilter}>
                <SelectTrigger className="w-40" data-testid="select-region-filter">
                  <SelectValue placeholder={t('campaign.filter.allRegions')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('campaign.filter.allRegions')}</SelectItem>
                  {uniqueRegions.map((region) => (
                    <SelectItem key={region} value={region}>{region}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={brandFilter} onValueChange={setBrandFilter}>
                <SelectTrigger className="w-40" data-testid="select-brand-filter">
                  <SelectValue placeholder={t('campaign.filter.allBrands')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('campaign.filter.allBrands')}</SelectItem>
                  {brands && brands.map((brand: string) => (
                    <SelectItem key={brand} value={brand}>{brand}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        {/* Campaign Grid - Hotel Reservation Board Style */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-foreground">
              Campaigns ({filteredCampaigns.length})
            </h2>
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                {filteredCampaigns.length} of {campaigns.length} campaigns
              </span>
            </div>
          </div>

          {campaignsLoading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="p-6">
                  <Skeleton className="h-4 w-3/4 mb-4" />
                  <Skeleton className="h-6 w-1/2 mb-4" />
                  <div className="space-y-2">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </Card>
              ))}
            </div>
          ) : filteredCampaigns.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredCampaigns.map((campaign: Campaign) => (
                <Card key={campaign.id} className="p-6 hover:shadow-lg transition-shadow" data-testid={`campaign-card-${campaign.id}`}>
                  {/* Campaign Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className={`text-xs px-2 py-1 ${getStatusColor(campaign.status)}`}>
                          {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {campaign.region}
                        </Badge>
                      </div>
                      <h3 className="font-semibold text-foreground text-lg mb-1" data-testid={`campaign-name-${campaign.id}`}>
                        {campaign.name}
                      </h3>
                      <p className="text-sm text-muted-foreground" data-testid={`campaign-brand-${campaign.id}`}>
                        {campaign.brand} {campaign.product && `• ${campaign.product.name}`}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" className="p-2">
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Campaign Metrics */}
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="text-center p-3 bg-muted/25 rounded-lg">
                      <p className="text-2xl font-bold text-blue-600">{campaign.totalApplicants || 0}</p>
                      <p className="text-xs text-muted-foreground">Applicants</p>
                    </div>
                    <div className="text-center p-3 bg-muted/25 rounded-lg">
                      <p className="text-2xl font-bold text-green-600">{campaign.slotsRemaining || 0}</p>
                      <p className="text-xs text-muted-foreground">Slots Left</p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mb-4">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted-foreground">Capacity</span>
                      <span className="text-foreground">
                        {(campaign.slotsTotal - (campaign.slotsRemaining || 0))}/{campaign.slotsTotal}
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div 
                        className="bg-primary rounded-full h-2" 
                        style={{ 
                          width: `${((campaign.slotsTotal - (campaign.slotsRemaining || 0)) / campaign.slotsTotal) * 100}%` 
                        }}
                      ></div>
                    </div>
                  </div>

                  {/* Campaign Dates */}
                  <div className="space-y-2 mb-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Application Period:</span>
                      <span className="text-foreground">
                        {new Date(campaign.applicationStart).toLocaleDateString()} - {new Date(campaign.applicationEnd).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Testing Period:</span>
                      <span className="text-foreground">{campaign.testingPeriodDays} days</span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1" data-testid={`button-view-${campaign.id}`}>
                      <Eye className="w-4 h-4 mr-2" />
                      View
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1" data-testid={`button-edit-${campaign.id}`}>
                      <Edit3 className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1" data-testid={`button-crew-${campaign.id}`}>
                      <UserCheck className="w-4 h-4 mr-2" />
                      Crew
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-12 text-center">
              <Target className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No campaigns found</h3>
              <p className="text-muted-foreground mb-6">
                {searchTerm || statusFilter !== "all" || regionFilter !== "all" || brandFilter !== "all"
                  ? t('campaign.noResults.filters')
                  : t('campaign.noResults.empty')
                }
              </p>
              <Button data-testid="button-create-first-campaign">
                <Plus className="w-4 h-4 mr-2" />
                {t('campaign.actions.create', {}, 'Create Campaign')}
              </Button>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}