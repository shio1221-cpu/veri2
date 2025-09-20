import { useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PublicShell } from "@/components/PublicShell";
import { useTranslation } from "@/lib/i18n";
import {
  Sparkles,
  Users,
  Star,
  ArrowRight,
  Heart,
  Shield,
  Award
} from "lucide-react";
import stockImage from "@assets/stock_images/beauty_enthusiasts_d_4914db3e.jpg";

export default function Landing() {
  const [, setLocation] = useLocation();
  const { t, language } = useTranslation();
  
  // 강력한 디버깅: 랜딩페이지 렌더링 상태 확인
  console.log("🏠 Landing 페이지 렌더링 시작:", { language, location: window.location.href });

  // Set page title and meta tags
  useEffect(() => {
    document.title = (t as any)('landing.hero.headline', 'Your Reviews Become the Future of Brands') + ' | VeriCrew';
    
    document.documentElement.lang = language === 'ko' ? 'ko' : 'en';
    
    // Set meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', (t as any)('landing.hero.subheadline', 'AI agents arrange perfect first encounters between you and brands, proving your sincere contributions as trust.'));
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = (t as any)('landing.hero.subheadline', 'AI agents arrange perfect first encounters between you and brands, proving your sincere contributions as trust.');
      document.head.appendChild(meta);
    }

    // Open Graph tags
    const setOgTag = (property: string, content: string) => {
      let tag = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement;
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('property', property);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };
    
    setOgTag('og:title', (t as any)('landing.hero.headline', 'Your Reviews Become the Future of Brands'));
    setOgTag('og:description', (t as any)('landing.hero.subheadline', 'AI agents arrange perfect first encounters between you and brands, proving your sincere contributions as trust.'));
    setOgTag('og:type', 'website');
    setOgTag('og:url', window.location.href);
    setOgTag('og:image', new URL(stockImage, window.location.origin).toString());
  }, [language, t]);

  const handleStartSurvey = () => {
    // Redirect to authentication which will auto-redirect to onboarding after login
    window.location.href = '/api/login';
  };

  const handleViewCampaigns = () => {
    setLocation('/discover');
  };

  return (
    <PublicShell>
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 dark:from-purple-950/30 dark:via-pink-950/30 dark:to-rose-950/30 overflow-hidden">
        {/* Background decorations */}
        <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
        <div className="absolute top-20 left-10 w-72 h-72 bg-gradient-to-br from-purple-200/40 to-pink-300/40 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-gradient-to-br from-rose-200/40 to-primary/40 rounded-full blur-3xl"></div>
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Content */}
            <div className="text-center lg:text-left space-y-8">
              <div className="space-y-6">
                <Badge 
                  className="mb-4 bg-primary/10 text-primary border-primary/20 hover:bg-primary/20" 
                  variant="outline"
                  data-testid="badge-hero-innovation"
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  {(t as any)('landing.hero.badge', '🔥 Trending Now')}
                </Badge>
                
                <h1 
                  className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground leading-tight"
                  data-testid="text-hero-headline"
                >
                  {(t as any)('landing.hero.headline', 'Your Reviews Become the Future of Brands')}
                </h1>
                
                <p 
                  className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto lg:mx-0"
                  data-testid="text-hero-subheadline"
                >
                  {(t as any)('landing.hero.subheadline', 'AI agents arrange perfect first encounters between you and brands, proving your sincere contributions as \'trust\'.')}
                </p>
              </div>

              {/* CTA Section */}
              <div className="space-y-4">
                <Button
                  size="lg"
                  onClick={handleStartSurvey}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground text-lg px-8 py-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  data-testid="button-start-survey"
                >
                  {(t as any)('landing.cta.primary', 'Start Survey Now')}
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                
                <Button
                  variant="outline"
                  size="lg"
                  onClick={handleViewCampaigns}
                  className="ml-4 text-lg px-8 py-6 rounded-xl border-2 hover:bg-muted/50"
                  data-testid="button-view-campaigns"
                >
                  {(t as any)('nav.discover', 'View Campaigns')}
                </Button>
              </div>

              {/* Trust Indicators */}
              <div className="flex flex-wrap justify-center lg:justify-start gap-8 pt-8">
                <div className="flex items-center space-x-2 text-muted-foreground">
                  <Users className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium">{(t as any)('landing.trust.users', '10,000+ Users')}</span>
                </div>
                <div className="flex items-center space-x-2 text-muted-foreground">
                  <Star className="h-5 w-5 text-yellow-500" />
                  <span className="text-sm font-medium">{(t as any)('landing.trust.campaigns', '500+ Campaigns')}</span>
                </div>
                <div className="flex items-center space-x-2 text-muted-foreground">
                  <Shield className="h-5 w-5 text-green-500" />
                  <span className="text-sm font-medium">{(t as any)('landing.trust.platform', 'Trusted Platform')}</span>
                </div>
              </div>
            </div>

            {/* Visual Content */}
            <div className="relative">
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                <img 
                  src={stockImage} 
                  alt={(t as any)('landing.hero.imageAlt', 'Beauty enthusiasts discussing skincare products together')}
                  className="w-full h-auto object-cover"
                  data-testid="img-hero-visual"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
              </div>
              
              {/* Floating badges */}
              <div className="absolute -top-6 -right-6 bg-white dark:bg-gray-800 rounded-xl p-4 shadow-lg border">
                <div className="flex items-center space-x-2">
                  <Heart className="h-5 w-5 text-red-500" />
                  <span className="text-sm font-semibold">{(t as any)('landing.badges.authentic', 'Authentic Reviews')}</span>
                </div>
              </div>
              
              <div className="absolute -bottom-6 -left-6 bg-white dark:bg-gray-800 rounded-xl p-4 shadow-lg border">
                <div className="flex items-center space-x-2">
                  <Award className="h-5 w-5 text-purple-500" />
                  <span className="text-sm font-semibold">{(t as any)('landing.badges.rewards', 'Earn Rewards')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Simple Benefits Section */}
      <section className="py-20 bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 
              className="text-3xl md:text-4xl font-bold text-foreground mb-4"
              data-testid="text-benefits-title"
            >
              {(t as any)('landing.benefits.title', 'Why Choose VeriCrew?')}
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              {(t as any)('landing.benefits.subtitle', 'Join thousands of beauty enthusiasts and discover exclusive products')}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center group hover:scale-105 transition-transform duration-300">
              <div className="w-16 h-16 bg-primary/10 rounded-xl flex items-center justify-center mx-auto mb-6 group-hover:bg-primary/20 transition-colors">
                <Users className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-3">
                {(t as any)('landing.benefits.free.title', 'Free Products')}
              </h3>
              <p className="text-muted-foreground">
                {(t as any)('landing.benefits.free.desc', 'Test the latest K-beauty products before launch')}
              </p>
            </div>

            <div className="text-center group hover:scale-105 transition-transform duration-300">
              <div className="w-16 h-16 bg-secondary/10 rounded-xl flex items-center justify-center mx-auto mb-6 group-hover:bg-secondary/20 transition-colors">
                <Award className="h-8 w-8 text-secondary" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-3">
                {(t as any)('landing.benefits.rewards.title', 'Earn Rewards')}
              </h3>
              <p className="text-muted-foreground">
                {(t as any)('landing.benefits.rewards.desc', 'Get paid for authentic reviews and content creation')}
              </p>
            </div>

            <div className="text-center group hover:scale-105 transition-transform duration-300">
              <div className="w-16 h-16 bg-accent/10 rounded-xl flex items-center justify-center mx-auto mb-6 group-hover:bg-accent/20 transition-colors">
                <Heart className="h-8 w-8 text-accent" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-3">
                {(t as any)('landing.benefits.community.title', 'Join Community')}
              </h3>
              <p className="text-muted-foreground">
                {(t as any)('landing.benefits.community.desc', 'Connect with beauty enthusiasts worldwide')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-20 bg-gradient-to-r from-primary/5 to-secondary/5">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
            {(t as any)('landing.cta.title', 'Ready to Start Your Beauty Journey?')}
          </h2>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            {(t as any)('landing.cta.subtitle', 'Join our community of beauty enthusiasts and start discovering amazing products today.')}
          </p>
          <Button
            size="lg"
            onClick={handleStartSurvey}
            className="bg-primary hover:bg-primary/90 text-primary-foreground text-lg px-12 py-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
            data-testid="button-start-survey-bottom"
          >
            {(t as any)('landing.cta.primary', 'Start Survey Now')}
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </section>
    </PublicShell>
  );
}