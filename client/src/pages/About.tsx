import { useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import LanguageToggle from "@/components/LanguageToggle";
import { useAuth } from "@/hooks/useAuth";
import { useTranslation } from "@/lib/i18n";
import {
  Target,
  TrendingDown,
  AlertTriangle,
  DollarSign,
  Compass,
  Users,
  Globe,
  BarChart3,
  Shield,
  Rocket,
  Camera,
  Heart,
  Gift,
  Award,
  Star,
  CheckCircle,
  ChevronRight,
} from "lucide-react";
import logoImage from "@assets/11_1757763754936.png";
import heroImage from "@assets/Artboard 1@2x_1757763465590.png";

export default function About() {
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const { t, language } = useTranslation();

  // Set page title and meta tags
  useEffect(() => {
    // Set page title and meta description
    document.title = t('seo.about.title', 'About VeriCrew - K-Beauty Product Testing Platform');
    
    // Set HTML lang attribute
    document.documentElement.lang = language === 'ko' ? 'ko' : 'en';
    
    // Create meta tags
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', t('seo.about.description', 'Learn how VeriCrew connects K-beauty brands with global consumers for authentic product validation and market success.'));
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = t('seo.about.description', 'Learn how VeriCrew connects K-beauty brands with global consumers for authentic product validation and market success.');
      document.head.appendChild(meta);
    }

    // Open Graph tags
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute('content', t('seo.about.title', 'About VeriCrew - K-Beauty Product Testing Platform'));
    } else {
      const og = document.createElement('meta');
      og.setAttribute('property', 'og:title');
      og.content = t('seo.about.title', 'About VeriCrew - K-Beauty Product Testing Platform');
      document.head.appendChild(og);
    }

    const ogDescription = document.querySelector('meta[property="og:description"]');
    if (ogDescription) {
      ogDescription.setAttribute('content', t('seo.about.description', 'Learn how VeriCrew connects K-beauty brands with global consumers for authentic product validation and market success.'));
    } else {
      const ogDesc = document.createElement('meta');
      ogDesc.setAttribute('property', 'og:description');
      ogDesc.content = t('seo.about.description', 'Learn how VeriCrew connects K-beauty brands with global consumers for authentic product validation and market success.');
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
    setTwitterTag('twitter:title', t('seo.about.title', 'About VeriCrew - K-Beauty Product Testing Platform'));
    setTwitterTag('twitter:description', t('seo.about.description', 'Learn how VeriCrew connects K-beauty brands with global consumers for authentic product validation and market success.'));
    setTwitterTag('twitter:image', heroImage);
  }, [language, t]);

  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  const handleViewAllCampaigns = () => {
    setLocation('/discover');
  };

  const handleJoinCrew = () => {
    if (!isAuthenticated) {
      handleLogin();
    } else {
      setLocation('/crew');
    }
  };

  const handlePartnerWithUs = () => {
    // In a real app, this would navigate to a contact/partnership page
    setLocation('/discover');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="bg-card/80 backdrop-blur-sm border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <button 
                onClick={() => window.location.href = "/discover"} 
                className="flex items-center space-x-4 hover:opacity-80 transition-opacity"
                data-testid="brand-logo-button"
              >
                <img src={logoImage} alt="VeriCrew" className="h-8" data-testid="brand-logo" />
                <div className="hidden sm:block">
                  <span className="text-sm text-muted-foreground">{t('global.beautyProductPlatform')}</span>
                </div>
              </button>
            </div>
            <div className="flex items-center space-x-4">
              <LanguageToggle />
              <Button
                variant="ghost"
                onClick={handleViewAllCampaigns}
                className="hidden sm:inline-flex"
                data-testid="button-view-campaigns"
              >
                {t('nav.discover', 'Discover')}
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
              <Badge className="mb-6" variant="secondary" data-testid="badge-about-tag">
                <Heart className="h-3 w-3 mr-1" />
                {t('about.hero.tagline', 'From Product to Pal')}
              </Badge>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground leading-tight" data-testid="text-about-title">
                {t('about.hero.title', 'About VeriCrew')}
              </h1>
              <p className="text-lg lg:text-xl text-muted-foreground mt-6 max-w-4xl mx-auto" data-testid="text-about-subtitle">
                {t('about.hero.subtitle', 'We bridge the gap between innovative K-beauty brands and passionate global consumers, creating authentic connections that drive real market success.')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-16 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4" data-testid="text-problem-title">
              {t('about.problem.title', 'The K-Beauty Challenge')}
            </h2>
            <p className="text-xl text-muted-foreground max-w-4xl mx-auto" data-testid="text-problem-subtitle">
              {t('about.problem.subtitle', 'Despite global love for K-beauty, brands face significant barriers to authentic market validation')}
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            <Card className="text-center hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6">
                <div className="w-16 h-16 bg-red-100 dark:bg-red-950/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <TrendingDown className="h-8 w-8 text-red-600" data-testid="icon-stat1" />
                </div>
                <div className="text-3xl font-bold text-red-600 mb-2" data-testid="stat-failure-rate">
                  {t('about.problem.stat1.number', '90%')}
                </div>
                <p className="text-sm text-muted-foreground" data-testid="stat-failure-desc">
                  {t('about.problem.stat1.text', 'Product failure rate in new markets')}
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6">
                <div className="w-16 h-16 bg-orange-100 dark:bg-orange-950/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <AlertTriangle className="h-8 w-8 text-orange-600" data-testid="icon-stat2" />
                </div>
                <div className="text-3xl font-bold text-orange-600 mb-2" data-testid="stat-disconnect">
                  {t('about.problem.stat2.number', '67%')}
                </div>
                <p className="text-sm text-muted-foreground" data-testid="stat-disconnect-desc">
                  {t('about.problem.stat2.text', 'Cultural disconnect issues')}
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-950/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BarChart3 className="h-8 w-8 text-gray-600" data-testid="icon-stat3" />
                </div>
                <div className="text-3xl font-bold text-gray-600 mb-2" data-testid="stat-data">
                  {t('about.problem.stat3.number', '0')}
                </div>
                <p className="text-sm text-muted-foreground" data-testid="stat-data-desc">
                  {t('about.problem.stat3.text', 'Reliable pre-launch data')}
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6">
                <div className="w-16 h-16 bg-red-100 dark:bg-red-950/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <DollarSign className="h-8 w-8 text-red-600" data-testid="icon-stat4" />
                </div>
                <div className="text-3xl font-bold text-red-600 mb-2" data-testid="stat-cost">
                  {t('about.problem.stat4.number', '$2.3M')}
                </div>
                <p className="text-sm text-muted-foreground" data-testid="stat-cost-desc">
                  {t('about.problem.stat4.text', 'Average cost of failed product launch')}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Solution Section */}
      <section className="py-16 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4" data-testid="text-solution-title">
              {t('about.solution.title', 'Our Promise')}
            </h2>
            <p className="text-xl text-muted-foreground mb-6" data-testid="text-solution-subtitle">
              {t('about.solution.subtitle', 'VeriCrew is your 나침반 (compass), not your 확성기 (megaphone)')}
            </p>
            <p className="text-lg text-muted-foreground max-w-4xl mx-auto mb-12" data-testid="text-solution-desc">
              {t('about.solution.desc', "We don't just amplify your message – we guide you to the right audience with precision and authenticity. Through our global network of beauty enthusiasts, we provide genuine insights that help you navigate new markets with confidence.")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="text-center hover:shadow-lg transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-primary/30 transition-colors">
                  <Shield className="h-8 w-8 text-primary" data-testid="icon-validation" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3" data-testid="text-feature-title-1">
                  {t('about.solution.feature1.title', 'Authentic Validation')}
                </h3>
                <p className="text-muted-foreground" data-testid="text-feature-desc-1">
                  {t('about.solution.feature1.desc', 'Real feedback from genuine users in your target markets')}
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="w-16 h-16 bg-secondary/20 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-secondary/30 transition-colors">
                  <Globe className="h-8 w-8 text-secondary" data-testid="icon-intelligence" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3" data-testid="text-feature-title-2">
                  {t('about.solution.feature2.title', 'Cultural Intelligence')}
                </h3>
                <p className="text-muted-foreground" data-testid="text-feature-desc-2">
                  {t('about.solution.feature2.desc', 'Deep understanding of local beauty preferences and trends')}
                </p>
              </CardContent>
            </Card>

            <Card className="text-center hover:shadow-lg transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="w-16 h-16 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-accent/30 transition-colors">
                  <BarChart3 className="h-8 w-8 text-accent" data-testid="icon-insights" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3" data-testid="text-feature-title-3">
                  {t('about.solution.feature3.title', 'Data-Driven Insights')}
                </h3>
                <p className="text-muted-foreground" data-testid="text-feature-desc-3">
                  {t('about.solution.feature3.desc', 'Actionable analytics to inform your market strategy')}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* For Brands & For Crew Sections */}
      <section className="py-16 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
            {/* For Brands */}
            <div>
              <div className="text-center lg:text-left mb-8">
                <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4" data-testid="text-brands-title">
                  {t('about.brands.title', 'For Brands')}
                </h2>
                <p className="text-xl text-muted-foreground" data-testid="text-brands-subtitle">
                  {t('about.brands.subtitle', 'Transform your product development with real user insights')}
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <Shield className="h-6 w-6 text-primary" data-testid="icon-reduce-risk" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-brand-benefit-1-title">
                      {t('about.brands.benefit1.title', 'Reduce Risk')}
                    </h3>
                    <p className="text-muted-foreground" data-testid="text-brand-benefit-1-desc">
                      {t('about.brands.benefit1.desc', 'Validate products before major investments with authentic user feedback')}
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-secondary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <Globe className="h-6 w-6 text-secondary" data-testid="icon-expand-globally" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-brand-benefit-2-title">
                      {t('about.brands.benefit2.title', 'Expand Globally')}
                    </h3>
                    <p className="text-muted-foreground" data-testid="text-brand-benefit-2-desc">
                      {t('about.brands.benefit2.desc', 'Access diverse markets and understand cultural preferences')}
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-accent/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <Camera className="h-6 w-6 text-accent" data-testid="icon-authentic-content" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-brand-benefit-3-title">
                      {t('about.brands.benefit3.title', 'Create Authentic Content')}
                    </h3>
                    <p className="text-muted-foreground" data-testid="text-brand-benefit-3-desc">
                      {t('about.brands.benefit3.desc', 'Generate genuine reviews and user-generated content that converts')}
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <Users className="h-6 w-6 text-primary" data-testid="icon-build-community" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-brand-benefit-4-title">
                      {t('about.brands.benefit4.title', 'Build Community')}
                    </h3>
                    <p className="text-muted-foreground" data-testid="text-brand-benefit-4-desc">
                      {t('about.brands.benefit4.desc', 'Cultivate lasting relationships with your most passionate customers')}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* For Crew */}
            <div>
              <div className="text-center lg:text-left mb-8">
                <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4" data-testid="text-crew-title">
                  {t('about.crew.title', 'For The Crew')}
                </h2>
                <p className="text-xl text-muted-foreground" data-testid="text-crew-subtitle">
                  {t('about.crew.subtitle', 'Discover, test, and share your beauty journey')}
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <Star className="h-6 w-6 text-primary" data-testid="icon-exclusive-access" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-crew-benefit-1-title">
                      {t('about.crew.benefit1.title', 'Exclusive Access')}
                    </h3>
                    <p className="text-muted-foreground" data-testid="text-crew-benefit-1-desc">
                      {t('about.crew.benefit1.desc', 'First access to the latest K-beauty innovations before they hit the market')}
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-secondary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <Gift className="h-6 w-6 text-secondary" data-testid="icon-earn-rewards" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-crew-benefit-2-title">
                      {t('about.crew.benefit2.title', 'Earn Rewards')}
                    </h3>
                    <p className="text-muted-foreground" data-testid="text-crew-benefit-2-desc">
                      {t('about.crew.benefit2.desc', 'Get compensated for your honest reviews and quality content creation')}
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-accent/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <Heart className="h-6 w-6 text-accent" data-testid="icon-join-community" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-crew-benefit-3-title">
                      {t('about.crew.benefit3.title', 'Join Community')}
                    </h3>
                    <p className="text-muted-foreground" data-testid="text-crew-benefit-3-desc">
                      {t('about.crew.benefit3.desc', 'Connect with fellow beauty enthusiasts from around the world')}
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <Target className="h-6 w-6 text-primary" data-testid="icon-make-impact" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-crew-benefit-4-title">
                      {t('about.crew.benefit4.title', 'Make Impact')}
                    </h3>
                    <p className="text-muted-foreground" data-testid="text-crew-benefit-4-desc">
                      {t('about.crew.benefit4.desc', 'Influence product development and help brands create better products')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-6" data-testid="text-cta-title">
            {t('about.cta.title', 'Ready to Join the VeriCrew Revolution?')}
          </h2>
          <p className="text-xl text-muted-foreground mb-8" data-testid="text-cta-subtitle">
            {t('about.cta.subtitle', "Whether you're a brand looking to validate your next big idea or a beauty enthusiast ready to discover amazing products, VeriCrew is your platform.")}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              onClick={handlePartnerWithUs}
              className="bg-primary text-primary-foreground hover:opacity-90 group"
              data-testid="button-partner"
            >
              {t('about.cta.brands', 'Partner With Us')}
              <ChevronRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={handleJoinCrew}
              className="border-primary text-primary hover:bg-primary/10 group"
              data-testid="button-join-crew"
            >
              {t('about.cta.crew', 'Join The Crew')}
              <Rocket className="h-4 w-4 ml-2 group-hover:translate-y-[-2px] transition-transform" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}