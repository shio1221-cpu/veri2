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
    document.title = t('seo.landing.title', 'VeriCrew - Validate Your K-Beauty Products with Real Users');
    
    // Set HTML lang attribute
    document.documentElement.lang = language === 'ko' ? 'ko' : 'en';
    
    // Create meta tags
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', t('seo.landing.description', 'Connect with global beauty enthusiasts who test and review your products, creating authentic content that drives real engagement.'));
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = t('seo.landing.description', 'Connect with global beauty enthusiasts who test and review your products, creating authentic content that drives real engagement.');
      document.head.appendChild(meta);
    }

    // Open Graph tags
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute('content', t('seo.og.title', 'VeriCrew - K-Beauty Product Testing Platform'));
    } else {
      const og = document.createElement('meta');
      og.setAttribute('property', 'og:title');
      og.content = t('seo.og.title', 'VeriCrew - K-Beauty Product Testing Platform');
      document.head.appendChild(og);
    }

    const ogDescription = document.querySelector('meta[property="og:description"]');
    if (ogDescription) {
      ogDescription.setAttribute('content', t('seo.og.description', 'Connect with leading beauty brands, test exclusive products, and earn rewards for authentic reviews and user-generated content.'));
    } else {
      const ogDesc = document.createElement('meta');
      ogDesc.setAttribute('property', 'og:description');
      ogDesc.content = t('seo.og.description', 'Connect with leading beauty brands, test exclusive products, and earn rewards for authentic reviews and user-generated content.');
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
    setTwitterTag('twitter:title', t('seo.og.title', 'VeriCrew - K-Beauty Product Testing Platform'));
    setTwitterTag('twitter:description', t('seo.og.description', 'Connect with leading beauty brands, test exclusive products, and earn rewards for authentic reviews and user-generated content.'));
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
        title: t('msg.loginRequired.title', 'Authentication Required'),
        description: t('msg.loginRequired.desc', 'Please log in to apply for campaigns.'),
        variant: "destructive",
      });
      handleLogin();
      return;
    }

    try {
      await apiRequest("POST", `/api/campaigns/${campaignId}/apply`);

      toast({
        title: t('msg.applicationSubmitted', 'Application Submitted!'),
        description: t('msg.applicationSubmitted', 'Your application has been submitted successfully.'),
      });
    } catch (error: any) {
      toast({
        title: t('msg.applicationFailed', 'Application Failed'),
        description: error.message || t('msg.applicationFailed', 'Failed to submit application.'),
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
      <nav className="bg-card/80 backdrop-blur-sm border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <img src={logoImage} alt="VeriCrew" className="h-8" data-testid="brand-logo" />
              <div className="hidden sm:block">
                <span className="text-sm text-muted-foreground">{t('global.beautyProductPlatform')}</span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <LanguageToggle />
              <Button
                variant="ghost"
                onClick={() => setLocation('/about')}
                className="hidden sm:inline-flex"
                data-testid="button-about"
              >
                {t('nav.about', 'About')}
              </Button>
              <Button
                variant="ghost"
                onClick={handleViewAllCampaigns}
                className="hidden sm:inline-flex"
                data-testid="button-view-campaigns"
              >
                {t('nav.discover', 'View Campaigns')}
              </Button>
              {isAuthenticated ? (
                <Button
                  onClick={() => setLocation('/crew')}
                  className="bg-primary text-primary-foreground hover:opacity-90"
                  data-testid="button-dashboard"
                >
                  {t('nav.dashboard', 'Dashboard')}
                </Button>
              ) : (
                <Button 
                  onClick={handleLogin}
                  className="bg-primary text-primary-foreground hover:opacity-90"
                  data-testid="button-login"
                >
                  {t('nav.login', 'Sign In')}
                </Button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-pink-50 via-purple-50 to-rose-50 dark:from-pink-950/20 dark:via-purple-950/20 dark:to-rose-950/20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-secondary/5 to-accent/10 opacity-50"></div>
        <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
        <div className="absolute top-20 left-10 w-72 h-72 bg-gradient-to-br from-pink-200/30 to-rose-300/30 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-gradient-to-br from-purple-200/30 to-primary/30 rounded-full blur-3xl"></div>
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 backdrop-blur-sm text-center">
          <div className="space-y-8">
            <div>
              <Badge className="mb-4" variant="secondary" data-testid="badge-hero-tag">
                <Zap className="h-3 w-3 mr-1" />
                {t('landing.hero.badge', 'Join 10,000+ Beauty Enthusiasts')}
              </Badge>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground leading-tight whitespace-nowrap" data-testid="text-hero-title">
                {t('landing.hero.title', 'Validate Your K-Beauty Products with Real Users')}
              </h1>
              <p className="text-lg lg:text-xl text-muted-foreground mt-6 whitespace-nowrap" data-testid="text-hero-subtitle">
                {t('landing.hero.subtitle', 'Connect with global beauty enthusiasts who test and review your products, creating authentic content that drives real engagement.')}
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
                {t('landing.hero.search.placeholder', 'Search for campaigns, brands, or products...')}
              </p>
            </div>

            {/* Hero Stats */}
            <div className="flex justify-center gap-12 pt-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary" data-testid="stat-campaigns">500+</div>
                <div className="text-sm text-muted-foreground whitespace-nowrap">{t('global.activeCampaigns')}</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-secondary" data-testid="stat-brands">50+</div>
                <div className="text-sm text-muted-foreground whitespace-nowrap">{t('global.partnerBrands')}</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-accent" data-testid="stat-reviews">25K+</div>
                <div className="text-sm text-muted-foreground whitespace-nowrap">{t('global.reviewsCreated')}</div>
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

      {/* Why VeriCrew Section */}
      <section className="py-16 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4" data-testid="text-benefits-title">
              {t('landing.why.title', 'Why VeriCrew?')}
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto" data-testid="text-benefits-subtitle">
              We're transforming how beauty brands validate their products through authentic user feedback and data-driven insights.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* For Beauty Enthusiasts */}
            <Card className="group hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-primary/30 transition-colors">
                    <Users className="h-8 w-8 text-primary" data-testid="icon-authentic-reviews" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-3" data-testid="text-feature-title-1">
                    {t('landing.why.authentic.title', 'For Beauty Enthusiasts')}
                  </h3>
                  <p className="text-muted-foreground mb-4" data-testid="text-feature-desc-1">
                    {t('landing.why.authentic.desc', 'Get first access to the latest K-beauty products, earn rewards for authentic reviews, and join a community of passionate beauty lovers.')}
                  </p>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center text-left">
                      <CheckCircle className="h-4 w-4 text-primary mr-2 flex-shrink-0" />
                      <span>{t('landing.features.freeProducts')}</span>
                    </div>
                    <div className="flex items-center text-left">
                      <CheckCircle className="h-4 w-4 text-primary mr-2 flex-shrink-0" />
                      <span>{t('landing.features.earnRewards')}</span>
                    </div>
                    <div className="flex items-center text-left">
                      <CheckCircle className="h-4 w-4 text-primary mr-2 flex-shrink-0" />
                      <span>{t('landing.features.connectCommunity')}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="group hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="w-16 h-16 bg-secondary/20 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-secondary/30 transition-colors">
                    <Camera className="h-8 w-8 text-secondary" data-testid="icon-ugc-content" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-3" data-testid="text-feature-title-2">
                    {t('landing.why.content.title', 'Premium UGC Creation')}
                  </h3>
                  <p className="text-muted-foreground mb-4" data-testid="text-feature-desc-2">
                    {t('landing.why.content.desc', 'Create high-quality user-generated content including before/after photos, application videos, and detailed reviews.')}
                  </p>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center text-left">
                      <CheckCircle className="h-4 w-4 text-secondary mr-2 flex-shrink-0" />
                      <span>{t('landing.features.professionalGuidelines')}</span>
                    </div>
                    <div className="flex items-center text-left">
                      <CheckCircle className="h-4 w-4 text-secondary mr-2 flex-shrink-0" />
                      <span>{t('landing.features.beforeAfter')}</span>
                    </div>
                    <div className="flex items-center text-left">
                      <CheckCircle className="h-4 w-4 text-secondary mr-2 flex-shrink-0" />
                      <span>{t('landing.features.videoTutorials')}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="group hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="w-16 h-16 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-accent/30 transition-colors">
                    <BarChart3 className="h-8 w-8 text-accent" data-testid="icon-data-insights" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-3" data-testid="text-feature-title-3">
                    {t('landing.why.data.title', 'Data-Driven Insights')}
                  </h3>
                  <p className="text-muted-foreground mb-4" data-testid="text-feature-desc-3">
                    {t('landing.why.data.desc', 'Transform subjective feedback into actionable insights for product development and marketing strategies.')}
                  </p>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center text-left">
                      <CheckCircle className="h-4 w-4 text-accent mr-2 flex-shrink-0" />
                      <span>{t('landing.features.analyticsReports')}</span>
                    </div>
                    <div className="flex items-center text-left">
                      <CheckCircle className="h-4 w-4 text-accent mr-2 flex-shrink-0" />
                      <span>{t('landing.features.behaviorInsights')}</span>
                    </div>
                    <div className="flex items-center text-left">
                      <CheckCircle className="h-4 w-4 text-accent mr-2 flex-shrink-0" />
                      <span>{t('landing.features.validationData')}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Social Proof Section */}
      <section className="py-16 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4" data-testid="text-testimonials-title">
              Trusted by Beauty Enthusiasts Worldwide
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto" data-testid="text-testimonials-subtitle">
              Join thousands of beauty lovers who are already discovering and testing the latest K-beauty innovations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="bg-gradient-to-br from-primary/5 to-primary/10">
              <CardContent className="p-6">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center">
                      <MessageCircle className="h-6 w-6 text-primary" />
                    </div>
                  </div>
                  <div>
                    <p className="text-foreground mb-3 italic" data-testid="testimonial-1">
                      "I've discovered so many amazing K-beauty products through VeriCrew. The testing process is thorough and the rewards are fantastic!"
                    </p>
                    <div className="flex items-center space-x-2">
                      <div className="flex text-yellow-400">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className="h-4 w-4 fill-current" />
                        ))}
                      </div>
                      <span className="text-sm text-muted-foreground">- Sarah K., Beauty Enthusiast</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-secondary/5 to-secondary/10">
              <CardContent className="p-6">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-secondary/20 rounded-full flex items-center justify-center">
                      <Award className="h-6 w-6 text-secondary" />
                    </div>
                  </div>
                  <div>
                    <p className="text-foreground mb-3 italic" data-testid="testimonial-2">
                      "As a content creator, VeriCrew has helped me build authentic relationships with brands and create genuine reviews my audience loves."
                    </p>
                    <div className="flex items-center space-x-2">
                      <div className="flex text-yellow-400">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className="h-4 w-4 fill-current" />
                        ))}
                      </div>
                      <span className="text-sm text-muted-foreground">- Maya L., Content Creator</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-accent/5 to-accent/10">
              <CardContent className="p-6">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-accent/20 rounded-full flex items-center justify-center">
                      <TrendingUp className="h-6 w-6 text-accent" />
                    </div>
                  </div>
                  <div>
                    <p className="text-foreground mb-3 italic" data-testid="testimonial-3">
                      "The platform is intuitive and the community is amazing. I love being part of the product development process from the early stages."
                    </p>
                    <div className="flex items-center space-x-2">
                      <div className="flex text-yellow-400">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className="h-4 w-4 fill-current" />
                        ))}
                      </div>
                      <span className="text-sm text-muted-foreground">- Jessica M., Skincare Expert</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-16 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4" data-testid="text-how-it-works-title">
              {t('landing.how.title', 'How It Works')}
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto" data-testid="text-how-it-works-subtitle">
              Get started with VeriCrew in just a few simple steps and begin your beauty testing journey today.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
            {/* Step 1 */}
            <div className="text-center relative">
              <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="h-8 w-8 text-white" />
              </div>
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center text-sm font-bold">
                1
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="step-1-title">
                {t('landing.how.step1.title', 'Discover Campaigns')}
              </h3>
              <p className="text-muted-foreground text-sm" data-testid="step-1-desc">
                {t('landing.how.step1.desc', 'Browse and search through hundreds of active testing campaigns from top beauty brands.')}
              </p>
            </div>

            {/* Step 2 */}
            <div className="text-center relative">
              <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                <Target className="h-8 w-8 text-white" />
              </div>
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-secondary text-white rounded-full flex items-center justify-center text-sm font-bold">
                2
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="step-2-title">
                {t('landing.how.step2.title', 'Apply & Get Selected')}
              </h3>
              <p className="text-muted-foreground text-sm" data-testid="step-2-desc">
                Apply for campaigns that match your profile and preferences. Get selected based on your expertise.
              </p>
            </div>

            {/* Step 3 */}
            <div className="text-center relative">
              <div className="w-16 h-16 bg-accent rounded-full flex items-center justify-center mx-auto mb-4">
                <Gift className="h-8 w-8 text-white" />
              </div>
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-accent text-white rounded-full flex items-center justify-center text-sm font-bold">
                3
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="step-3-title">
                Test & Document
              </h3>
              <p className="text-muted-foreground text-sm" data-testid="step-3-desc">
                Receive products to test, document your experience, and create authentic content.
              </p>
            </div>

            {/* Step 4 */}
            <div className="text-center relative">
              <div className="w-16 h-16 bg-purple-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Award className="h-8 w-8 text-white" />
              </div>
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-purple-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                4
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="step-4-title">
                Earn Rewards
              </h3>
              <p className="text-muted-foreground text-sm" data-testid="step-4-desc">
                Submit reviews, earn points, unlock exclusive perks, and build your reputation in the community.
              </p>
            </div>

            {/* Connecting Lines (Hidden on Mobile) */}
            <div className="hidden md:block absolute top-8 left-1/4 w-1/2 h-0.5 bg-gradient-to-r from-primary via-secondary via-accent to-purple-500 opacity-30"></div>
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