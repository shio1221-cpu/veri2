import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import SearchBar, { type SearchFilters } from "@/components/SearchBar";
import BrandCarousel from "@/components/BrandCarousel";
import OffersStrip from "@/components/OffersStrip";
import LanguageToggle from "@/components/LanguageToggle";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { apiRequest } from "@/lib/queryClient";
import {
  Search,
  Users,
  Camera,
  BarChart3,
  CheckCircle,
  Star,
  Gift,
  Zap,
  Shield,
  Award,
  TrendingUp,
  MessageCircle,
  Heart,
  ChevronRight,
  Eye,
  Globe,
  Target,
  QrCode,
} from "lucide-react";
import logoImage from "@assets/11_1757763754936.png";
import heroImage from "@assets/Artboard 1@2x_1757763465590.png";
import type { CampaignDTO, CampaignListResponse } from "@shared/schema";

export default function Landing() {
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { t, language } = useTranslation();
  const [selectedBrand, setSelectedBrand] = useState("");

  // Set page title and meta tags
  useEffect(() => {
    // Set page title and meta description
    document.title = (t as any)('seo.landing.title', 'VeriCrew - Validate Your K-Beauty Products with Real Users');
    
    // Set HTML lang attribute
    document.documentElement.lang = language === 'ko' ? 'ko' : 'en';
    
    // Create meta tags
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', (t as any)('seo.landing.description', 'Connect with global beauty enthusiasts who test and review your products, creating authentic content that drives real engagement.'));
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = (t as any)('seo.landing.description', 'Connect with global beauty enthusiasts who test and review your products, creating authentic content that drives real engagement.');
      document.head.appendChild(meta);
    }

    // Open Graph tags
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute('content', (t as any)('seo.og.title', 'VeriCrew - K-Beauty Product Testing Platform'));
    } else {
      const og = document.createElement('meta');
      og.setAttribute('property', 'og:title');
      og.content = (t as any)('seo.og.title', 'VeriCrew - K-Beauty Product Testing Platform');
      document.head.appendChild(og);
    }

    const ogDescription = document.querySelector('meta[property="og:description"]');
    if (ogDescription) {
      ogDescription.setAttribute('content', (t as any)('seo.og.description', 'Connect with leading beauty brands, test exclusive products, and earn rewards for authentic reviews and user-generated content.'));
    } else {
      const ogDesc = document.createElement('meta');
      ogDesc.setAttribute('property', 'og:description');
      ogDesc.content = (t as any)('seo.og.description', 'Connect with leading beauty brands, test exclusive products, and earn rewards for authentic reviews and user-generated content.');
      document.head.appendChild(ogDesc);
    }

    // Additional Open Graph tags (always update for SPA navigation)
    const setOgTag = (property: string, content: string) => {
      let tag = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement;
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('property', property);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };
    
    setOgTag('og:type', 'website');
    setOgTag('og:url', window.location.href);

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
    setTwitterTag('twitter:title', (t as any)('seo.og.title', 'VeriCrew - K-Beauty Product Testing Platform'));
    setTwitterTag('twitter:description', (t as any)('seo.og.description', 'Connect with leading beauty brands, test exclusive products, and earn rewards for authentic reviews and user-generated content.'));
    setTwitterTag('twitter:image', heroImage);
  }, [language, t]);

  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  const handleSearch = (filters: SearchFilters) => {
    // Navigate to discover page with search filters as URL parameters
    const params = new URLSearchParams();
    
    if (filters.query) params.set('q', filters.query);
    if (filters.brand) params.set('brand', filters.brand);
    if (filters.region) params.set('region', filters.region);
    if (filters.skinType) params.set('skinType', filters.skinType);
    if (filters.status) params.set('status', filters.status);
    if (filters.category) params.set('category', filters.category);
    
    const searchString = params.toString();
    setLocation(`/discover${searchString ? `?${searchString}` : ''}`);
  };

  const handleBrandSelect = (brand: string) => {
    setSelectedBrand(brand);
    // Navigate to discover page with selected brand
    if (brand) {
      setLocation(`/discover?brand=${encodeURIComponent(brand)}`);
    }
  };

  const handleApplyToCampaign = async (campaignId: string) => {
    if (!isAuthenticated) {
      toast({
        title: (t as any)('msg.loginRequired.title', 'Authentication Required'),
        description: (t as any)('msg.loginRequired.desc', 'Please log in to apply for campaigns.'),
        variant: "destructive",
      });
      handleLogin();
      return;
    }

    try {
      await apiRequest("POST", `/api/campaigns/${campaignId}/apply`);

      toast({
        title: (t as any)('msg.applicationSubmitted', 'Application Submitted!'),
        description: (t as any)('msg.applicationSubmitted', 'Your application has been submitted successfully.'),
      });
    } catch (error: any) {
      toast({
        title: (t as any)('msg.applicationFailed', 'Application Failed'),
        description: error.message || (t as any)('msg.applicationFailed', 'Failed to submit application.'),
        variant: "destructive",
      });
    }
  };

  const handleViewAllCampaigns = () => {
    setLocation('/discover');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="bg-card/95 backdrop-blur-md border-b border-border fixed top-0 left-0 right-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <img src={logoImage} alt="VeriCrew" className="h-8" data-testid="brand-logo" />
              <div className="hidden sm:block">
                <span className="text-sm text-muted-foreground">{(t as any)('global.beautyProductPlatform')}</span>
              </div>
            </div>
            <div className="flex items-center space-x-1 sm:space-x-2 md:space-x-4">
              <LanguageToggle />
              <Button
                variant="ghost"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log("About button clicked! Navigating to /about");
                  window.location.href = "/about";
                }}
                data-testid="button-about"
                className="flex items-center text-sm font-medium hover:bg-muted/50 px-2 sm:px-3 py-2"
                style={{ zIndex: 1000 }}
              >
                {(t as any)('nav.about', 'About')}
              </Button>
              <Button
                variant="ghost"
                onClick={handleViewAllCampaigns}
                className="hidden md:inline-flex text-sm font-medium hover:bg-muted/50 px-2 sm:px-3 py-2"
                data-testid="button-view-campaigns"
              >
                {(t as any)('nav.discover', 'View Campaigns')}
              </Button>
              {isAuthenticated ? (
                <Button
                  onClick={() => setLocation('/crew')}
                  className="bg-primary text-primary-foreground hover:opacity-90 text-sm font-medium px-3 py-2 flex-shrink-0"
                  data-testid="button-dashboard"
                >
                  {(t as any)('nav.dashboard', 'Dashboard')}
                </Button>
              ) : (
                <Button 
                  onClick={handleLogin}
                  className="bg-primary text-primary-foreground hover:opacity-90 text-sm font-medium px-3 py-2 flex-shrink-0"
                  data-testid="button-login"
                >
                  {(t as any)('nav.login', 'Sign In')}
                </Button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-pink-50 via-purple-50 to-rose-50 dark:from-pink-950/20 dark:via-purple-950/20 dark:to-rose-950/20 overflow-hidden mt-16">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-secondary/5 to-accent/10 opacity-50"></div>
        <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
        <div className="absolute top-20 left-10 w-72 h-72 bg-gradient-to-br from-pink-200/30 to-rose-300/30 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-gradient-to-br from-purple-200/30 to-primary/30 rounded-full blur-3xl"></div>
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 backdrop-blur-sm text-center">
          <div className="space-y-8">
            <div>
              <Badge className="mb-4" variant="secondary" data-testid="badge-hero-tag">
                <Zap className="h-3 w-3 mr-1" />
                {(t as any)('landing.hero.badge', 'Join 10,000+ Beauty Enthusiasts')}
              </Badge>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground leading-tight whitespace-nowrap" data-testid="text-hero-title">
                {(t as any)('landing.hero.title', 'Validate Your K-Beauty Products with Real Users')}
              </h1>
              <p className="text-lg lg:text-xl text-muted-foreground mt-6 max-w-4xl mx-auto" data-testid="text-hero-subtitle">
                {(t as any)('landing.hero.subtitle', 'Join thousands of beauty enthusiasts discovering and testing the latest K-beauty innovations.')}
              </p>
            </div>

            {/* Search Bar */}
            <div className="max-w-4xl mx-auto">
              <SearchBar
                onSearch={handleSearch}
                showAdvancedFilters={false}
                className="shadow-lg border-primary/20"
                data-testid="search-bar-hero"
              />
              <p className="text-sm text-muted-foreground mt-2 text-center">
                {(t as any)('landing.hero.search.placeholder', 'Search for campaigns, brands, or products...')}
              </p>
            </div>

            {/* Hero Stats */}
            <div className="flex justify-center gap-12 pt-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary" data-testid="stat-campaigns">500+</div>
                <div className="text-sm text-muted-foreground whitespace-nowrap">{(t as any)('global.activeCampaigns')}</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-secondary" data-testid="stat-brands">50+</div>
                <div className="text-sm text-muted-foreground whitespace-nowrap">{(t as any)('global.partnerBrands')}</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-accent" data-testid="stat-reviews">25K+</div>
                <div className="text-sm text-muted-foreground whitespace-nowrap">{(t as any)('global.reviewsCreated')}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Special Offers Strip */}
      <section className="py-8 bg-gradient-to-r from-primary/5 to-accent/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <OffersStrip
            onApplyToCampaign={handleApplyToCampaign}
            className=""
            maxItems={6}
            autoScroll={true}
            showTitle={true}
            data-testid="offers-strip"
          />
        </div>
      </section>

      {/* Partner Brands Carousel */}
      <section className="py-16 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <BrandCarousel
            onBrandSelect={handleBrandSelect}
            selectedBrand={selectedBrand}
            className=""
            showTitle={true}
            data-testid="brand-carousel"
          />
        </div>
      </section>

      {/* Key Benefits Section */}
      <section className="py-12 bg-muted/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl lg:text-3xl font-bold text-foreground mb-3" data-testid="text-benefits-title">
              {(t as any)('landing.benefits.title', 'Why Choose VeriCrew?')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <Gift className="h-6 w-6 text-primary" data-testid="icon-free-products" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-benefit-1">
                {(t as any)('landing.benefits.free.title', 'Free Products')}
              </h3>
              <p className="text-sm text-muted-foreground" data-testid="text-benefit-1-desc">
                {(t as any)('landing.benefits.free.desc', 'Test the latest K-beauty products before launch')}
              </p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 bg-secondary/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <Award className="h-6 w-6 text-secondary" data-testid="icon-earn-rewards" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-benefit-2">
                {(t as any)('landing.benefits.rewards.title', 'Earn Rewards')}
              </h3>
              <p className="text-sm text-muted-foreground" data-testid="text-benefit-2-desc">
                {(t as any)('landing.benefits.rewards.desc', 'Get paid for authentic reviews and content creation')}
              </p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <Heart className="h-6 w-6 text-accent" data-testid="icon-community" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-benefit-3">
                {(t as any)('landing.benefits.community.title', 'Join Community')}
              </h3>
              <p className="text-sm text-muted-foreground" data-testid="text-benefit-3-desc">
                {(t as any)('landing.benefits.community.desc', 'Connect with beauty enthusiasts worldwide')}
              </p>
            </div>
          </div>

          <div className="text-center mt-6">
            <Button 
              variant="ghost" 
              onClick={() => setLocation('/about')}
              className="text-primary hover:text-primary/80"
              data-testid="button-learn-more"
            >
              {(t as any)('landing.benefits.learnMore', 'Learn More About Our Platform')}
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      </section>

      {/* QR Code Section */}
      <section className="py-12 bg-gradient-to-br from-primary/10 to-secondary/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <QrCode className="h-8 w-8 text-primary" data-testid="icon-qr-code" />
            </div>
            <h2 className="text-2xl lg:text-3xl font-bold text-foreground mb-3" data-testid="text-qr-title">
              {(t as any)('landing.qrcode.title', 'Join via QR Code')}
            </h2>
            <p className="text-lg text-muted-foreground mb-6 max-w-2xl mx-auto" data-testid="text-qr-description">
              {(t as any)('landing.qrcode.desc', 'Scan a QR code from VeriCrew recruiters to instantly join our community of beauty enthusiasts and start testing amazing K-Beauty products!')}
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <Camera className="h-4 w-4" />
                <span>{(t as any)('landing.qrcode.step1', 'Scan QR Code')}</span>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground rotate-90 sm:rotate-0" />
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <Users className="h-4 w-4" />
                <span>{(t as any)('landing.qrcode.step2', 'Quick Onboarding')}</span>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground rotate-90 sm:rotate-0" />
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <Gift className="h-4 w-4" />
                <span>{(t as any)('landing.qrcode.step3', 'Start Testing')}</span>
              </div>
            </div>
            
            <div className="bg-card/50 rounded-lg p-6 border border-border/50">
              <p className="text-sm text-muted-foreground mb-4">
                {(t as any)('landing.qrcode.recruit', 'VeriCrew recruiters are at beauty events, universities, and partner locations. Look for our QR codes to join instantly!')}
              </p>
              <div className="flex items-center justify-center space-x-6 text-xs text-muted-foreground">
                <div className="flex items-center">
                  <Shield className="h-3 w-3 mr-1" />
                  <span>{(t as any)('landing.qrcode.secure', 'Secure')}</span>
                </div>
                <div className="flex items-center">
                  <Zap className="h-3 w-3 mr-1" />
                  <span>{(t as any)('landing.qrcode.instant', 'Instant')}</span>
                </div>
                <div className="flex items-center">
                  <Globe className="h-3 w-3 mr-1" />
                  <span>{(t as any)('landing.qrcode.global', 'Global')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Social Proof */}
      <section className="py-8 bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex flex-wrap justify-center items-center gap-8 text-sm text-muted-foreground">
            <div className="flex items-center">
              <div className="flex text-yellow-400 mr-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <span>10,000+ Happy Users</span>
            </div>
            <div className="flex items-center">
              <Award className="h-4 w-4 text-primary mr-2" />
              <span>Trusted by 50+ Brands</span>
            </div>
            <div className="flex items-center">
              <TrendingUp className="h-4 w-4 text-secondary mr-2" />
              <span>25,000+ Reviews Created</span>
            </div>
          </div>
        </div>
      </section>


      {/* Final CTA Section */}
      <section className="py-20 bg-gradient-to-r from-primary/10 via-accent/10 to-secondary/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="space-y-8">
            <div>
              <h2 className="text-4xl lg:text-5xl font-bold text-foreground mb-6" data-testid="text-final-cta-title">
                Ready to Transform Your
                <span className="text-primary block">{t('global.beautyJourney')}</span>
              </h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto" data-testid="text-final-cta-description">
                Join thousands of beauty enthusiasts who are already testing exclusive products, earning rewards, and shaping the future of K-beauty.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              {isAuthenticated ? (
                <Button 
                  size="lg" 
                  onClick={() => setLocation('/discover')}
                  className="bg-primary text-primary-foreground hover:opacity-90 px-8 py-4 text-lg"
                  data-testid="button-explore-campaigns"
                >
                  <Search className="h-5 w-5 mr-2" />
                  Explore Campaigns
                  <ChevronRight className="h-5 w-5 ml-2" />
                </Button>
              ) : (
                <>
                  <Button 
                    size="lg" 
                    onClick={handleLogin}
                    className="bg-primary text-primary-foreground hover:opacity-90 px-8 py-4 text-lg"
                    data-testid="button-get-started-final"
                  >
                    <Users className="h-5 w-5 mr-2" />
                    Get Started Free
                    <ChevronRight className="h-5 w-5 ml-2" />
                  </Button>
                  <Button 
                    size="lg" 
                    variant="outline"
                    onClick={handleViewAllCampaigns}
                    className="px-8 py-4 text-lg"
                    data-testid="button-view-campaigns-final"
                  >
                    <Eye className="h-5 w-5 mr-2" />
                    View Campaigns
                  </Button>
                </>
              )}
            </div>

            <div className="pt-8">
              <div className="flex items-center justify-center space-x-8 text-sm text-muted-foreground">
                <div className="flex items-center">
                  <Shield className="h-4 w-4 mr-2" />
                  <span>100% Free to Join</span>
                </div>
                <div className="flex items-center">
                  <Globe className="h-4 w-4 mr-2" />
                  <span>{t('global.globalCommunity')}</span>
                </div>
                <div className="flex items-center">
                  <Heart className="h-4 w-4 mr-2" />
                  <span>{t('global.authenticReviews')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card border-t border-border py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <img src={logoImage} alt="VeriCrew" className="h-8 mb-4" data-testid="footer-logo" />
              <p className="text-muted-foreground max-w-md" data-testid="footer-description">
                VeriCrew is the leading platform connecting K-beauty brands with authentic reviewers worldwide. Join our community and discover your next favorite beauty product.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-4">{t('landing.footer.beautyLovers')}</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <button onClick={handleViewAllCampaigns} className="block hover:text-primary transition-colors">{t('landing.footer.browseCampaigns')}</button>
                <button onClick={handleLogin} className="block hover:text-primary transition-colors">{t('landing.footer.joinCommunity')}</button>
{/* <button onClick={() => setLocation('/community')} className="block hover:text-primary transition-colors">Community</button> */} {/* Hidden per PRD v3.0 */}
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-4">Support</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <a href="#" className="block hover:text-primary transition-colors">{t('landing.footer.helpCenter')}</a>
                <a href="#" className="block hover:text-primary transition-colors">{t('landing.footer.contactUs')}</a>
                <a href="#" className="block hover:text-primary transition-colors">{t('landing.footer.privacyPolicy')}</a>
              </div>
            </div>
          </div>
          <Separator className="my-8" />
          <div className="text-center text-sm text-muted-foreground">
            <p>© 2025 VeriCrew. All rights reserved. Empowering authentic beauty reviews worldwide.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}