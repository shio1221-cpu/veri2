import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Building2, Package } from "lucide-react";
import type { CampaignDTO, CampaignListResponse } from "@shared/schema";

interface BrandCarouselProps {
  onBrandSelect?: (brand: string) => void;
  selectedBrand?: string;
  className?: string;
  showTitle?: boolean;
}

interface BrandInfo {
  name: string;
  campaignCount: number;
  activeCount: number;
  description: string;
  logoUrl?: string;
}

// Mock brand descriptions - in real app this would come from API
const brandDescriptions: Record<string, string> = {
  "Laneige": "Premium Korean skincare focusing on hydration and water science technology",
  "Sulwhasoo": "Luxury Korean beauty brand with traditional herbal ingredients",
  "The Ordinary": "Clinical skincare with transparent ingredient formulations",
  "Glossier": "Modern beauty essentials for effortless, everyday looks",
  "Drunk Elephant": "Biocompatible skincare with effective active ingredients",
  "Paula's Choice": "Research-backed skincare solutions for all skin concerns",
  "Fenty Beauty": "Inclusive beauty for all skin tones and types",
  "Rare Beauty": "Clean beauty focused on self-acceptance and mental health",
  "COSRX": "Korean skincare brand specializing in effective, gentle formulations",
  "Innisfree": "Natural beauty inspired by Jeju Island's pure environment",
};

export default function BrandCarousel({ 
  onBrandSelect, 
  selectedBrand, 
  className = "",
  showTitle = true 
}: BrandCarouselProps) {
  // Fetch brands data
  const { data: brands = [], isLoading } = useQuery<string[]>({
    queryKey: ["/api/brands"],
    retry: false,
  });

  // Fetch campaigns to get brand statistics
  const { data: campaignsData } = useQuery<CampaignListResponse>({
    queryKey: ["/api/campaigns"],
    retry: false,
  });

  const campaigns = campaignsData?.campaigns || [];

  // Process brand data with campaign statistics
  const brandInfos: BrandInfo[] = brands.map((brand) => {
    const brandCampaigns = campaigns.filter((campaign) => campaign.brand === brand);
    const activeCampaigns = brandCampaigns.filter((campaign) => campaign.status === 'active');
    
    return {
      name: brand,
      campaignCount: brandCampaigns.length,
      activeCount: activeCampaigns.length,
      description: brandDescriptions[brand] || `Discover ${brand}'s latest beauty innovations and testing opportunities`,
      logoUrl: undefined, // Could be added later
    };
  });

  const handleBrandClick = (brand: string) => {
    if (onBrandSelect) {
      // Toggle selection - if same brand clicked, clear selection
      const newSelection = selectedBrand === brand ? "" : brand;
      onBrandSelect(newSelection);
    }
  };

  if (isLoading) {
    return (
      <div className={`w-full ${className}`}>
        {showTitle && (
          <div className="mb-6">
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
        )}
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="flex-shrink-0 w-72 h-40 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (brandInfos.length === 0) {
    return (
      <div className={`w-full text-center py-8 ${className}`}>
        <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">No partner brands available at the moment.</p>
      </div>
    );
  }

  return (
    <div className={`w-full ${className}`}>
      {showTitle && (
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-foreground mb-2" data-testid="text-brands-title">
            Our Partner Brands
          </h2>
          <p className="text-muted-foreground" data-testid="text-brands-subtitle">
            Discover products from leading beauty brands and participate in exclusive testing campaigns
          </p>
        </div>
      )}

      <Carousel
        opts={{
          align: "start",
          loop: false,
        }}
        className="w-full"
      >
        <CarouselContent className="-ml-2 md:-ml-4">
          {brandInfos.map((brand, index) => (
            <CarouselItem key={brand.name} className="pl-2 md:pl-4 basis-full sm:basis-1/2 lg:basis-1/3 xl:basis-1/4">
              <Card 
                className={`h-full cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-105 ${
                  selectedBrand === brand.name 
                    ? "ring-2 ring-primary bg-primary/5" 
                    : "hover:bg-accent/50"
                }`}
                onClick={() => handleBrandClick(brand.name)}
                data-testid={`card-brand-${brand.name.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <CardContent className="p-6 h-full flex flex-col">
                  {/* Brand Logo/Icon */}
                  <div className="w-full h-16 mb-4 flex items-center justify-center bg-gradient-to-r from-primary/10 to-accent/10 rounded-lg">
                    {brand.logoUrl ? (
                      <img 
                        src={brand.logoUrl} 
                        alt={`${brand.name} logo`}
                        className="h-12 max-w-full object-contain"
                        data-testid={`img-brand-logo-${brand.name.toLowerCase().replace(/\s+/g, '-')}`}
                      />
                    ) : (
                      <div className="text-2xl font-bold text-primary" data-testid={`text-brand-initials-${brand.name.toLowerCase().replace(/\s+/g, '-')}`}>
                        {brand.name.split(' ').map(word => word[0]).join('').slice(0, 2)}
                      </div>
                    )}
                  </div>

                  {/* Brand Name */}
                  <h3 className="text-lg font-semibold text-foreground mb-2 text-center" data-testid={`text-brand-name-${brand.name.toLowerCase().replace(/\s+/g, '-')}`}>
                    {brand.name}
                  </h3>

                  {/* Brand Description */}
                  <p className="text-sm text-muted-foreground mb-4 flex-grow text-center line-clamp-3" data-testid={`text-brand-description-${brand.name.toLowerCase().replace(/\s+/g, '-')}`}>
                    {brand.description}
                  </p>

                  {/* Campaign Statistics */}
                  <div className="flex justify-center gap-2 mb-4">
                    <Badge variant="secondary" className="text-xs" data-testid={`badge-total-campaigns-${brand.name.toLowerCase().replace(/\s+/g, '-')}`}>
                      <Package className="h-3 w-3 mr-1" />
                      {brand.campaignCount} Total
                    </Badge>
                    {brand.activeCount > 0 && (
                      <Badge variant="default" className="text-xs" data-testid={`badge-active-campaigns-${brand.name.toLowerCase().replace(/\s+/g, '-')}`}>
                        {brand.activeCount} Active
                      </Badge>
                    )}
                  </div>

                  {/* Action Button */}
                  <Button 
                    variant={selectedBrand === brand.name ? "default" : "outline"} 
                    size="sm" 
                    className="w-full mt-auto"
                    data-testid={`button-view-brand-${brand.name.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    {selectedBrand === brand.name ? "Selected" : "View Campaigns"}
                  </Button>
                </CardContent>
              </Card>
            </CarouselItem>
          ))}
        </CarouselContent>
        
        {/* Navigation Arrows */}
        <div className="hidden md:block">
          <CarouselPrevious className="-left-4" />
          <CarouselNext className="-right-4" />
        </div>
      </Carousel>

      {/* Mobile Navigation Dots */}
      <div className="flex justify-center mt-4 md:hidden">
        <div className="flex gap-2">
          {Array.from({ length: Math.ceil(brandInfos.length / 2) }).map((_, index) => (
            <div
              key={index}
              className="h-2 w-2 rounded-full bg-muted"
              data-testid={`dot-navigation-${index}`}
            />
          ))}
        </div>
      </div>

      {/* Selected Brand Indicator */}
      {selectedBrand && (
        <div className="mt-4 text-center">
          <Badge variant="outline" className="text-sm" data-testid="badge-selected-brand">
            Filtering by: {selectedBrand}
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => handleBrandClick(selectedBrand)}
              className="ml-2 h-4 w-4 p-0 hover:bg-transparent"
              data-testid="button-clear-brand-selection"
            >
              ×
            </Button>
          </Badge>
        </div>
      )}
    </div>
  );
}