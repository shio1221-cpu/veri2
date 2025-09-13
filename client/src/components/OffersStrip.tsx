import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock, Users, Gift, AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import { format, differenceInDays, differenceInHours, isAfter, isBefore } from "date-fns";
import type { CampaignDTO, CampaignListResponse } from "@shared/schema";

interface OffersStripProps {
  onApplyToCampaign?: (campaignId: string) => void;
  className?: string;
  maxItems?: number;
  autoScroll?: boolean;
  showTitle?: boolean;
}

interface FeaturedCampaign {
  id: string;
  name: string;
  brand: string;
  description: string;
  applicationEnd: Date;
  slotsRemaining: number;
  slotsTotal: number;
  perks: string[];
  bannerImageUrl: string | null;
  isUrgent: boolean;
  daysRemaining: number;
  hoursRemaining: number;
  region: string;
  status: string;
}

export default function OffersStrip({ 
  onApplyToCampaign, 
  className = "",
  maxItems = 6,
  autoScroll = false,
  showTitle = true 
}: OffersStripProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visibleItems, setVisibleItems] = useState(3);

  // Fetch campaigns data
  const { data: campaignsData, isLoading } = useQuery<CampaignListResponse>({
    queryKey: ["/api/campaigns", { status: "active", limit: 20 }],
    retry: false,
  });

  const campaigns = campaignsData?.campaigns || [];

  // Process and filter featured campaigns
  const featuredCampaigns: FeaturedCampaign[] = campaigns
    .map((campaign) => {
      const applicationEnd = new Date(campaign.applicationEnd);
      const now = new Date();
      const daysRemaining = differenceInDays(applicationEnd, now);
      const hoursRemaining = differenceInHours(applicationEnd, now);
      const isUrgent = daysRemaining <= 3 && isAfter(applicationEnd, now);
      const hasAvailableSlots = campaign.slotsRemaining > 0;
      
      // Only include campaigns that are urgent or have special perks
      if ((isUrgent || (campaign.perks && campaign.perks.length > 0)) && hasAvailableSlots && campaign.status === 'active') {
        return {
          id: campaign.id,
          name: campaign.name,
          brand: campaign.brand,
          description: campaign.description || '',
          applicationEnd,
          slotsRemaining: campaign.slotsRemaining,
          slotsTotal: campaign.slotsTotal,
          perks: campaign.perks || [],
          bannerImageUrl: campaign.bannerImageUrl,
          isUrgent,
          daysRemaining,
          hoursRemaining,
          region: campaign.region,
          status: campaign.status,
        } as FeaturedCampaign;
      }
      return null;
    })
    .filter((campaign): campaign is NonNullable<typeof campaign> => campaign !== null)
    .map(campaign => campaign as FeaturedCampaign)
    .slice(0, maxItems)
    .sort((a, b) => {
      // Sort by urgency first, then by slots remaining
      if (a.isUrgent && !b.isUrgent) return -1;
      if (!a.isUrgent && b.isUrgent) return 1;
      return a.daysRemaining - b.daysRemaining;
    });

  // Handle responsive display
  useEffect(() => {
    const updateVisibleItems = () => {
      if (window.innerWidth < 640) setVisibleItems(1);
      else if (window.innerWidth < 1024) setVisibleItems(2);
      else setVisibleItems(3);
    };

    updateVisibleItems();
    window.addEventListener('resize', updateVisibleItems);
    return () => window.removeEventListener('resize', updateVisibleItems);
  }, []);

  // Auto-scroll functionality
  useEffect(() => {
    if (!autoScroll || featuredCampaigns.length <= visibleItems) return;

    const interval = setInterval(() => {
      setCurrentIndex(prev => 
        prev + visibleItems >= featuredCampaigns.length ? 0 : prev + visibleItems
      );
    }, 5000);

    return () => clearInterval(interval);
  }, [autoScroll, featuredCampaigns.length, visibleItems]);

  const canScrollLeft = currentIndex > 0;
  const canScrollRight = currentIndex + visibleItems < featuredCampaigns.length;

  const scrollLeft = () => {
    setCurrentIndex(prev => Math.max(0, prev - visibleItems));
  };

  const scrollRight = () => {
    setCurrentIndex(prev => 
      Math.min(featuredCampaigns.length - visibleItems, prev + visibleItems)
    );
  };

  const getTimeLabel = (campaign: FeaturedCampaign) => {
    if (campaign.daysRemaining <= 0 && campaign.hoursRemaining <= 0) {
      return "Applications Closed";
    } else if (campaign.daysRemaining <= 0) {
      return `${campaign.hoursRemaining}h left`;
    } else if (campaign.daysRemaining === 1) {
      return "1 day left";
    } else {
      return `${campaign.daysRemaining} days left`;
    }
  };

  const getUrgencyColor = (campaign: FeaturedCampaign) => {
    if (campaign.daysRemaining <= 1) return "destructive";
    if (campaign.daysRemaining <= 3) return "secondary";
    return "outline";
  };

  if (isLoading) {
    return (
      <div className={`w-full ${className}`}>
        {showTitle && (
          <div className="mb-6">
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
        )}
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="flex-shrink-0 w-80 h-48 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (featuredCampaigns.length === 0) {
    return (
      <div className={`w-full text-center py-8 ${className}`}>
        <Gift className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">No featured campaigns available at the moment.</p>
        <p className="text-sm text-muted-foreground mt-1">Check back soon for exclusive opportunities!</p>
      </div>
    );
  }

  return (
    <div className={`w-full ${className}`}>
      {showTitle && (
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-2 flex items-center" data-testid="text-offers-title">
              <Gift className="h-6 w-6 mr-2 text-primary" />
              Featured Opportunities
            </h2>
            <p className="text-muted-foreground" data-testid="text-offers-subtitle">
              Don't miss these exclusive campaigns with limited time and availability
            </p>
          </div>
          
          {/* Navigation arrows for larger screens */}
          {featuredCampaigns.length > visibleItems && (
            <div className="hidden md:flex gap-2">
              <Button 
                variant="outline" 
                size="icon"
                onClick={scrollLeft}
                disabled={!canScrollLeft}
                data-testid="button-scroll-left"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button 
                variant="outline" 
                size="icon"
                onClick={scrollRight}
                disabled={!canScrollRight}
                data-testid="button-scroll-right"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="relative overflow-hidden">
        <div 
          className="flex gap-4 transition-transform duration-300 ease-in-out"
          style={{
            transform: `translateX(-${currentIndex * (100 / visibleItems)}%)`,
            width: `${(featuredCampaigns.length / visibleItems) * 100}%`
          }}
        >
          {featuredCampaigns.map((campaign, index) => (
            <Card 
              key={campaign.id}
              className={`flex-shrink-0 hover:shadow-lg transition-all duration-200 border-l-4 ${
                campaign.isUrgent 
                  ? "border-l-destructive bg-destructive/5" 
                  : "border-l-primary bg-primary/5"
              }`}
              style={{ width: `${100 / visibleItems}%` }}
              data-testid={`card-featured-campaign-${campaign.id}`}
            >
              <CardContent className="p-4 h-full flex flex-col">
                {/* Header with urgency indicator */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant={getUrgencyColor(campaign)} className="text-xs font-medium" data-testid={`badge-time-remaining-${campaign.id}`}>
                        <Clock className="h-3 w-3 mr-1" />
                        {getTimeLabel(campaign)}
                      </Badge>
                      {campaign.isUrgent && (
                        <AlertTriangle className="h-4 w-4 text-destructive" data-testid={`icon-urgent-${campaign.id}`} />
                      )}
                    </div>
                    <h3 className="font-semibold text-foreground text-sm line-clamp-1" data-testid={`text-campaign-name-${campaign.id}`}>
                      {campaign.name}
                    </h3>
                    <p className="text-xs text-muted-foreground" data-testid={`text-campaign-brand-${campaign.id}`}>
                      {campaign.brand} • {campaign.region}
                    </p>
                  </div>
                </div>

                {/* Description */}
                <p className="text-sm text-muted-foreground mb-3 line-clamp-2 flex-grow" data-testid={`text-campaign-description-${campaign.id}`}>
                  {campaign.description}
                </p>

                {/* Slots indicator */}
                <div className="mb-3">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-muted-foreground">Availability</span>
                    <span className="font-medium" data-testid={`text-slots-remaining-${campaign.id}`}>
                      {campaign.slotsRemaining} / {campaign.slotsTotal} slots
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${
                        campaign.slotsRemaining / campaign.slotsTotal > 0.5 
                          ? "bg-primary" 
                          : campaign.slotsRemaining / campaign.slotsTotal > 0.2 
                            ? "bg-secondary" 
                            : "bg-destructive"
                      }`}
                      style={{ width: `${(campaign.slotsRemaining / campaign.slotsTotal) * 100}%` }}
                      data-testid={`progress-availability-${campaign.id}`}
                    />
                  </div>
                </div>

                {/* Perks */}
                {campaign.perks && campaign.perks.length > 0 && (
                  <div className="mb-3">
                    <div className="flex flex-wrap gap-1">
                      {campaign.perks.slice(0, 2).map((perk, perkIndex) => (
                        <Badge 
                          key={perkIndex} 
                          variant="outline" 
                          className="text-xs px-2 py-0"
                          data-testid={`badge-perk-${campaign.id}-${perkIndex}`}
                        >
                          <Gift className="h-2 w-2 mr-1" />
                          {perk}
                        </Badge>
                      ))}
                      {campaign.perks.length > 2 && (
                        <Badge variant="outline" className="text-xs px-2 py-0" data-testid={`badge-more-perks-${campaign.id}`}>
                          +{campaign.perks.length - 2} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}

                {/* Apply button */}
                <Button 
                  size="sm" 
                  className="w-full mt-auto"
                  onClick={() => onApplyToCampaign?.(campaign.id)}
                  variant={campaign.isUrgent ? "destructive" : "default"}
                  data-testid={`button-apply-campaign-${campaign.id}`}
                >
                  {campaign.isUrgent ? "Apply Now!" : "Apply to Test"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Mobile pagination dots */}
      {featuredCampaigns.length > visibleItems && (
        <div className="flex justify-center mt-4 md:hidden">
          <div className="flex gap-2">
            {Array.from({ length: Math.ceil(featuredCampaigns.length / visibleItems) }).map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index * visibleItems)}
                className={`h-2 w-2 rounded-full transition-colors ${
                  Math.floor(currentIndex / visibleItems) === index 
                    ? "bg-primary" 
                    : "bg-muted"
                }`}
                data-testid={`dot-navigation-${index}`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}