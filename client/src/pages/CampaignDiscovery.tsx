import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearch, useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import SearchBar, { type SearchFilters } from "@/components/SearchBar";
import BrandCarousel from "@/components/BrandCarousel";
import OffersStrip from "@/components/OffersStrip";
import LanguageToggle from "@/components/LanguageToggle";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { apiRequest, getErrorMessage } from "@/lib/queryClient";
import {
  Calendar,
  Users,
  MapPin,
  Clock,
  Gift,
  Star,
  ChevronLeft,
  ChevronRight,
  Filter,
  Heart,
  Eye,
  User,
} from "lucide-react";
import { format, differenceInDays, differenceInHours, isAfter } from "date-fns";
import logoImage from "@assets/11_1757763754936.png";
import type { Campaign } from "@shared/schema";

interface CampaignsResponse {
  campaigns: Campaign[];
  total: number;
  limit: number;
  offset: number;
}

interface EnhancedCampaign extends Campaign {
  product?: {
    id: string;
    name: string;
    description: string | null;
    category: string;
    targetSkinTypes: string[] | null;
    targetConcerns: string[] | null;
    imageUrl: string | null;
  };
  daysRemaining: number;
  hoursRemaining: number;
  isUrgent: boolean;
  canApply: boolean;
  isApplicationOpen: boolean;
}

const ITEMS_PER_PAGE = 12;

const useSortOptions = (t: TranslationFunction) => [
  { value: "deadline", label: t('discovery.sort.deadline', undefined, 'Application Deadline') },
  { value: "newest", label: t('discovery.sort.newest', undefined, 'Newest First') },
  { value: "slots", label: t('discovery.sort.slots', undefined, 'Most Slots Available') },
  { value: "brand", label: t('discovery.sort.brand', undefined, 'Brand Name') },
];

export default function CampaignDiscovery() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { t, language } = useTranslation();
  const [, setLocation] = useLocation();
  const searchParams = useSearch();
  const sortOptions = useSortOptions(t);

  // Parse URL params for state management
  const urlParams = new URLSearchParams(searchParams);
  const [currentPage, setCurrentPage] = useState(
    parseInt(urlParams.get("page") || "1")
  );
  const [sortBy, setSortBy] = useState(urlParams.get("sort") || "deadline");
  const [selectedBrand, setSelectedBrand] = useState(
    urlParams.get("brand") || ""
  );

  // Current search filters
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({
    query: urlParams.get("q") || undefined,
    brand: urlParams.get("brand") || undefined,
    region: urlParams.get("region") || undefined,
    skinType: urlParams.get("skinType") || undefined,
    status: urlParams.get("status") || undefined,
    category: urlParams.get("category") || undefined,
  });

  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    
    if (searchFilters.query) params.set("q", searchFilters.query);
    if (searchFilters.brand) params.set("brand", searchFilters.brand);
    if (searchFilters.region) params.set("region", searchFilters.region);
    if (searchFilters.skinType) params.set("skinType", searchFilters.skinType);
    if (searchFilters.status) params.set("status", searchFilters.status);
    if (searchFilters.category) params.set("category", searchFilters.category);
    if (currentPage > 1) params.set("page", currentPage.toString());
    if (sortBy !== "deadline") params.set("sort", sortBy);

    const newSearch = params.toString();
    const currentSearch = window.location.search.substring(1);
    
    if (newSearch !== currentSearch) {
      setLocation(`/discover${newSearch ? `?${newSearch}` : ""}`, { replace: true });
    }
  }, [searchFilters, currentPage, sortBy, setLocation]);

  // Fetch campaigns with current filters
  const { data: campaignData, isLoading, error } = useQuery<CampaignsResponse>({
    queryKey: [
      "/api/campaigns",
      {
        ...searchFilters,
        limit: ITEMS_PER_PAGE,
        offset: (currentPage - 1) * ITEMS_PER_PAGE,
      },
    ],
    retry: false,
  });

  const campaigns = campaignData?.campaigns || [];
  const totalPages = Math.ceil((campaignData?.total || 0) / ITEMS_PER_PAGE);

  // Process campaigns to add computed fields
  const enhancedCampaigns: EnhancedCampaign[] = campaigns.map((campaign) => {
    const applicationEnd = new Date(campaign.applicationEnd);
    const now = new Date();
    const daysRemaining = differenceInDays(applicationEnd, now);
    const hoursRemaining = differenceInHours(applicationEnd, now);
    const isUrgent = daysRemaining <= 3 && isAfter(applicationEnd, now);
    const isApplicationOpen =
      now >= new Date(campaign.applicationStart) &&
      now <= new Date(campaign.applicationEnd);
    const canApply =
      (campaign.slotsRemaining ?? 0) > 0 &&
      isApplicationOpen &&
      campaign.status === "active";

    return {
      ...campaign,
      daysRemaining,
      hoursRemaining,
      isUrgent,
      canApply,
      isApplicationOpen,
    } as EnhancedCampaign;
  });

  // Sort campaigns
  const sortedCampaigns = [...enhancedCampaigns].sort((a, b) => {
    switch (sortBy) {
      case "deadline":
        return a.daysRemaining - b.daysRemaining;
      case "newest":
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      case "slots":
        return (b.slotsRemaining ?? 0) - (a.slotsRemaining ?? 0);
      case "brand":
        return (a.brand ?? '').localeCompare(b.brand ?? '');
      default:
        return 0;
    }
  });

  const handleSearch = (filters: SearchFilters) => {
    setSearchFilters(filters);
    setCurrentPage(1); // Reset to first page on new search
  };

  const handleBrandSelect = (brand: string) => {
    setSelectedBrand(brand);
    setSearchFilters((prev) => ({ ...prev, brand: brand || undefined }));
    setCurrentPage(1);
  };

  const handleApplyToCampaign = async (campaignId: string) => {
    if (!isAuthenticated) {
      toast({
        title: t('msg.loginRequired.title', undefined, 'Authentication Required'),
        description: t('msg.loginRequired.desc', undefined, 'Please log in to apply for campaigns.'),
        variant: "destructive",
      });
      setLocation("/");
      return;
    }

    try {
      await apiRequest("POST", `/api/campaigns/${campaignId}/apply`);

      toast({
        title: t('msg.applicationSubmitted.title', undefined, 'Application Submitted!'),
        description: t('msg.applicationSubmitted.desc', undefined, 'Your application has been submitted successfully.'),
      });

      // Refresh campaigns data
      // Note: In a real app you might want to invalidate specific queries
      window.location.reload();
    } catch (error: any) {
      toast({
        title: t('msg.applicationFailed.title', undefined, 'Application Failed'),
        description: getErrorMessage(error, t),
        variant: "destructive",
      });
    }
  };

  const getTimeLabel = (campaign: EnhancedCampaign) => {
    if (campaign.daysRemaining <= 0 && campaign.hoursRemaining <= 0) {
      return t('discovery.applicationClosed', undefined, 'Applications Closed');
    } else if (campaign.daysRemaining <= 0) {
      return `${campaign.hoursRemaining}${t('discovery.hoursLeft', undefined, 'h left')}`;
    } else if (campaign.daysRemaining === 1) {
      return t('discovery.daysLeft', undefined, '1 day left');
    } else {
      return `${campaign.daysRemaining} ${t('discovery.daysLeft', undefined, 'days left')}`;
    }
  };

  const getSlotsLabel = (campaign: Campaign) => {
    if (campaign.slotsRemaining === 0) {
      return t('discovery.fullyBooked', undefined, 'Fully Booked');
    } else if (campaign.slotsRemaining === 1) {
      return t('discovery.slotsRemaining', undefined, '1 slot remaining');
    } else {
      return `${campaign.slotsRemaining} ${t('discovery.slotsRemaining', undefined, 'slots remaining')}`;
    }
  };

  // SEO Meta tags (would be handled by document head in a real app)
  useEffect(() => {
    // Set localized page title and meta description
    const pageTitle = searchFilters.query
      ? `"${searchFilters.query}" - ${t('seo.discovery.title', undefined, 'Discover Beauty Campaigns | VeriCrew')}`
      : t('seo.discovery.title', undefined, 'Discover Beauty Campaigns | VeriCrew');
    document.title = pageTitle;
    
    // Set HTML lang attribute
    document.documentElement.lang = language === 'ko' ? 'ko' : 'en';
    
    // Set meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    const pageDesc = t('seo.discovery.description', undefined, 'Join exclusive product testing campaigns from leading beauty brands. Test, review, and earn rewards for your authentic feedback.');
    if (metaDescription) {
      metaDescription.setAttribute('content', pageDesc);
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = pageDesc;
      document.head.appendChild(meta);
    }

    // Set Open Graph tags
    const setOgTag = (property: string, content: string) => {
      let tag = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement;
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('property', property);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    setOgTag('og:title', pageTitle);
    setOgTag('og:description', pageDesc);
    setOgTag('og:url', window.location.href);
    setOgTag('og:type', 'website');
    
    // Twitter Card tags
    const setTwitterTag = (name: string, content: string) => {
      let tag = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement;
      if (!tag) {
        tag = document.createElement('meta');
        tag.name = name;
        document.head.appendChild(tag);
      }
      tag.content = content;
    };
    
    setTwitterTag('twitter:card', 'summary_large_image');
    setTwitterTag('twitter:title', pageTitle);
    setTwitterTag('twitter:description', pageDesc);
    setTwitterTag('twitter:image', logoImage);
  }, [searchFilters, currentPage, sortBy, language, t]);

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="bg-card border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <button onClick={() => setLocation("/")}>
                <img
                  src={logoImage}
                  alt="VeriCrew"
                  className="h-8 cursor-pointer"
                  data-testid="brand-logo"
                />
              </button>
              <div className="hidden sm:block text-sm text-muted-foreground">
                {t('discovery.title', undefined, 'Campaign Discovery')}
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <LanguageToggle />
              {isAuthenticated ? (
                <>
                  {/* Hidden per PRD v3.0
                  <Button
                    variant="ghost"
                    onClick={() => setLocation("/community")}
                    data-testid="button-community"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">{t('nav.community', 'Community')}</span>
                  </Button>
                  */}
                  {/* Hidden per PRD v3.0 - Rewards integrated into Dashboard
                  <Button
                    variant="ghost"
                    onClick={() => setLocation("/rewards")}
                    data-testid="button-rewards"
                  >
                    <Gift className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">{t('nav.rewards', 'Rewards')}</span>
                  </Button>
                  */}
                  <Button
                    variant="ghost"
                    onClick={() => setLocation("/crew")}
                    data-testid="button-dashboard"
                  >
                    <User className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">{t('nav.dashboard', undefined, 'Dashboard')}</span>
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => setLocation("/")}
                  data-testid="button-login"
                >
                  {t('nav.login', undefined, 'Login')}
                </Button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="bg-gradient-to-b from-primary/5 to-background py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h1
              className="text-4xl md:text-5xl font-bold text-foreground mb-4"
              data-testid="text-hero-title"
            >
              {t('discovery.title', undefined, 'Discover Your Next Beauty Adventure')}
            </h1>
            <p
              className="text-xl text-muted-foreground max-w-2xl mx-auto"
              data-testid="text-hero-subtitle"
            >
              {t('discovery.subtitle', undefined, 'Join exclusive product testing campaigns from leading beauty brands. Test, review, and earn rewards for your authentic feedback.')}
            </p>
          </div>

          {/* Search Bar */}
          <div className="max-w-4xl mx-auto">
            <SearchBar
              onSearch={handleSearch}
              showAdvancedFilters={true}
              className="shadow-lg"
              data-testid="search-bar-hero"
            />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Featured Opportunities Strip */}
        <OffersStrip
          onApplyToCampaign={handleApplyToCampaign}
          className="mb-12"
          maxItems={8}
          autoScroll={true}
          data-testid="offers-strip"
        />

        {/* Brand Carousel */}
        <BrandCarousel
          onBrandSelect={handleBrandSelect}
          selectedBrand={selectedBrand}
          className="mb-12"
          data-testid="brand-carousel"
        />

        {/* Main Content */}
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters Sidebar (Mobile: Top, Desktop: Left) */}
          <div className="lg:w-80 flex-shrink-0">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold" data-testid="text-filters-title">
                  <Filter className="h-5 w-5 mr-2 inline" />
                  Sort & Filter
                </h3>
                <Badge variant="secondary" data-testid="badge-results-count">
                  {campaignData?.total || 0} campaigns
                </Badge>
              </div>

              {/* Sort Options */}
              <div className="mb-6">
                <label className="text-sm font-medium mb-2 block">Sort By</label>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger data-testid="select-sort-by">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {sortOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Active Filters Summary */}
              {Object.values(searchFilters).some((filter) => filter) && (
                <div className="border-t pt-4">
                  <h4 className="text-sm font-medium mb-3">Active Filters</h4>
                  <div className="space-y-2">
                    {Object.entries(searchFilters).map(
                      ([key, value]) =>
                        value && (
                          <div key={key} className="flex items-center justify-between text-sm">
                            <span className="capitalize">{key}: {value}</span>
                          </div>
                        )
                    )}
                  </div>
                </div>
              )}
            </Card>
          </div>

          {/* Campaign Grid */}
          <div className="flex-1">
            {/* Loading State */}
            {isLoading && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 12 }).map((_, i) => (
                  <Card key={i} className="h-80">
                    <CardContent className="p-0">
                      <Skeleton className="h-48 w-full rounded-t-lg" />
                      <div className="p-4 space-y-3">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                        <div className="flex justify-between">
                          <Skeleton className="h-4 w-1/3" />
                          <Skeleton className="h-4 w-1/4" />
                        </div>
                        <Skeleton className="h-10 w-full" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="text-center py-12">
                <div className="text-destructive mb-4">
                  <Eye className="h-12 w-12 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold">Failed to Load Campaigns</h3>
                  <p className="text-muted-foreground mt-2">
                    There was an error loading the campaigns. Please try again.
                  </p>
                </div>
                <Button
                  onClick={() => window.location.reload()}
                  variant="outline"
                  data-testid="button-retry"
                >
                  Retry
                </Button>
              </div>
            )}

            {/* Empty State */}
            {!isLoading && !error && sortedCampaigns.length === 0 && (
              <div className="text-center py-12">
                <Heart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3
                  className="text-xl font-semibold text-foreground mb-2"
                  data-testid="text-no-results-title"
                >
                  No Campaigns Found
                </h3>
                <p
                  className="text-muted-foreground mb-4"
                  data-testid="text-no-results-description"
                >
                  We couldn't find any campaigns matching your criteria. Try
                  adjusting your filters or check back later for new
                  opportunities.
                </p>
                <Button
                  onClick={() => {
                    setSearchFilters({});
                    setCurrentPage(1);
                  }}
                  variant="outline"
                  data-testid="button-clear-all-filters"
                >
                  Clear All Filters
                </Button>
              </div>
            )}

            {/* Campaign Cards Grid */}
            {!isLoading && !error && sortedCampaigns.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {sortedCampaigns.map((campaign) => (
                  <Card
                    key={campaign.id}
                    className={`h-full hover:shadow-lg transition-all duration-200 cursor-pointer border-l-4 ${
                      campaign.isUrgent
                        ? "border-l-destructive"
                        : campaign.canApply
                        ? "border-l-primary"
                        : "border-l-muted"
                    }`}
                    onClick={() => setLocation(`/campaigns/${campaign.id}`)}
                    data-testid={`campaign-card-${campaign.id}`}
                  >
                    <CardContent className="p-0 h-full flex flex-col">
                      {/* Banner Image */}
                      <div className="relative h-48 bg-muted rounded-t-lg overflow-hidden">
                        {campaign.bannerImageUrl ? (
                          <img
                            src={campaign.bannerImageUrl}
                            alt={campaign.name}
                            className="w-full h-full object-cover"
                            data-testid={`campaign-banner-${campaign.id}`}
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                            <div className="text-center">
                              <Gift className="h-12 w-12 text-primary mx-auto mb-2" />
                              <span className="text-sm font-medium text-primary">
                                {campaign.brand}
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Status Badges */}
                        <div className="absolute top-3 left-3 flex flex-wrap gap-1">
                          {campaign.isUrgent && (
                            <Badge
                              variant="destructive"
                              className="text-xs"
                              data-testid={`badge-urgent-${campaign.id}`}
                            >
                              <Clock className="h-3 w-3 mr-1" />
                              Urgent
                            </Badge>
                          )}
                          {campaign.perks && campaign.perks.length > 0 && (
                            <Badge
                              variant="secondary"
                              className="text-xs"
                              data-testid={`badge-perks-${campaign.id}`}
                            >
                              <Star className="h-3 w-3 mr-1" />
                              {campaign.perks.length} Perks
                            </Badge>
                          )}
                        </div>

                        {/* Slots indicator */}
                        <div className="absolute top-3 right-3">
                          <Badge
                            variant={
                              (campaign.slotsRemaining ?? 0) === 0
                                ? "destructive"
                                : (campaign.slotsRemaining ?? 0) <= 5
                                ? "secondary"
                                : "outline"
                            }
                            className="text-xs"
                            data-testid={`badge-slots-${campaign.id}`}
                          >
                            <Users className="h-3 w-3 mr-1" />
                            {getSlotsLabel(campaign)}
                          </Badge>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-4 flex-1 flex flex-col">
                        {/* Brand and Title */}
                        <div className="mb-3">
                          <div
                            className="text-sm text-primary font-medium mb-1"
                            data-testid={`campaign-brand-${campaign.id}`}
                          >
                            {campaign.brand}
                          </div>
                          <h3
                            className="text-lg font-semibold text-foreground line-clamp-2"
                            data-testid={`campaign-name-${campaign.id}`}
                          >
                            {campaign.name}
                          </h3>
                        </div>

                        {/* Description */}
                        {campaign.description && (
                          <p
                            className="text-sm text-muted-foreground line-clamp-2 mb-3"
                            data-testid={`campaign-description-${campaign.id}`}
                          >
                            {campaign.description}
                          </p>
                        )}

                        {/* Meta Information */}
                        <div className="space-y-2 mb-4 text-xs text-muted-foreground">
                          <div className="flex items-center">
                            <MapPin className="h-3 w-3 mr-1" />
                            <span data-testid={`campaign-region-${campaign.id}`}>
                              {campaign.region}
                            </span>
                          </div>
                          <div className="flex items-center">
                            <Calendar className="h-3 w-3 mr-1" />
                            <span data-testid={`campaign-deadline-${campaign.id}`}>
                              {getTimeLabel(campaign)}
                            </span>
                          </div>
                        </div>

                        {/* Perks */}
                        {campaign.perks && campaign.perks.length > 0 && (
                          <div className="mb-4">
                            <div className="flex flex-wrap gap-1">
                              {campaign.perks.slice(0, 2).map((perk, index) => (
                                <Badge
                                  key={index}
                                  variant="outline"
                                  className="text-xs"
                                  data-testid={`perk-${campaign.id}-${index}`}
                                >
                                  {perk}
                                </Badge>
                              ))}
                              {campaign.perks.length > 2 && (
                                <Badge variant="outline" className="text-xs">
                                  +{campaign.perks.length - 2} more
                                </Badge>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Action Button */}
                        <div className="mt-auto">
                          <Button
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent card navigation
                              if (campaign.canApply) {
                                handleApplyToCampaign(campaign.id);
                              } else {
                                setLocation(`/campaigns/${campaign.id}`);
                              }
                            }}
                            className="w-full"
                            variant={campaign.canApply ? "default" : "secondary"}
                            data-testid={`button-apply-${campaign.id}`}
                          >
                            {!campaign.isApplicationOpen
                              ? "View Details"
                              : campaign.slotsRemaining === 0
                              ? "View Details"
                              : campaign.canApply
                              ? "Apply Now"
                              : "View Details"}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Pagination */}
            {!isLoading &&
              !error &&
              totalPages > 1 &&
              sortedCampaigns.length > 0 && (
                <div className="flex items-center justify-center space-x-2 mt-8">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    data-testid="button-previous-page"
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>

                  {/* Page Numbers */}
                  <div className="flex items-center space-x-1">
                    {Array.from(
                      { length: Math.min(5, totalPages) },
                      (_, i) => {
                        let pageNum;
                        if (totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (currentPage <= 3) {
                          pageNum = i + 1;
                        } else if (currentPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i;
                        } else {
                          pageNum = currentPage - 2 + i;
                        }

                        return (
                          <Button
                            key={pageNum}
                            variant={currentPage === pageNum ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCurrentPage(pageNum)}
                            className="w-10 h-10 p-0"
                            data-testid={`button-page-${pageNum}`}
                          >
                            {pageNum}
                          </Button>
                        );
                      }
                    )}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                    }
                    disabled={currentPage === totalPages}
                    data-testid="button-next-page"
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              )}
          </div>
        </div>
      </div>
    </div>
  );
}