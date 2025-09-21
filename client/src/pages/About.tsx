import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import LanguageToggle from "@/components/LanguageToggle";
import { useAuth } from "@/hooks/useAuth";
import { useTranslation } from "@/lib/i18n";
import { SEO } from "@/components/SEO";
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
  Heart,
  Award,
  Star,
  CheckCircle,
  ChevronRight,
} from "lucide-react";
import logoImage from "@assets/11_1757763754936.png";

export default function About() {
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background">
      <SEO 
        title={t('seo.about.title', 'About VeriCrew - K-Beauty Product Testing Platform')}
        description={t('seo.about.description', 'Learn how VeriCrew connects K-beauty brands with global consumers for authentic product validation and market success.')}
        url="/about"
        type="website"
      />
      
      {/* Navigation Header */}
      <div className="border-b border-border/40">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <img src={logoImage} alt="VeriCrew" className="h-8 w-8" />
            <span className="text-xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
              VeriCrew
            </span>
          </div>
          <div className="flex items-center space-x-4">
            <LanguageToggle />
            {isAuthenticated ? (
              <Button
                onClick={() => setLocation('/app')}
                className="bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90"
              >
                {t('nav.dashboard', '대시보드')}
              </Button>
            ) : (
              <Button
                onClick={() => window.location.href = "/api/login"}
                className="bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90"
              >
                {t('nav.login', '로그인')}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent mb-6">
            {t('about.hero.title', 'K-Beauty의 미래를 만드는 크루가 되세요')}
          </h1>
          <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
            {t('about.hero.subtitle', 'VeriCrew는 K-Beauty 브랜드와 글로벌 뷰티 프로슈머를 연결하는 혁신적인 플랫폼입니다.')}
          </p>
        </div>
      </div>

      {/* Problem Statement */}
      <div className="bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-950/20 dark:to-orange-950/20">
        <div className="container mx-auto px-4 py-16">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 bg-red-100 text-red-800 border-red-200">
                <AlertTriangle className="h-4 w-4 mr-2" />
                {t('about.problem.badge', '현재 브랜드들이 직면한 문제')}
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-6">
                {t('about.problem.title', '왜 VeriCrew가 필요한가?')}
              </h2>
            </div>
            
            <div className="grid md:grid-cols-2 gap-8">
              <Card className="border-red-200 bg-white/80 dark:bg-gray-900/80">
                <CardContent className="p-8">
                  <div className="flex items-start space-x-4">
                    <div className="bg-red-100 p-3 rounded-full">
                      <Target className="h-6 w-6 text-red-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold mb-3">
                        {t('about.problem.unreliable.title', '신뢰할 수 없는 리뷰')}
                      </h3>
                      <p className="text-muted-foreground leading-relaxed">
                        {t('about.problem.unreliable.desc', '가짜 리뷰와 마케팅 목적의 후기로 인해 브랜드가 진정한 소비자 반응을 파악하기 어려운 상황입니다.')}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="border-orange-200 bg-white/80 dark:bg-gray-900/80">
                <CardContent className="p-8">
                  <div className="flex items-start space-x-4">
                    <div className="bg-orange-100 p-3 rounded-full">
                      <TrendingDown className="h-6 w-6 text-orange-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold mb-3">
                        {t('about.problem.market.title', '높은 시장 실패율')}
                      </h3>
                      <p className="text-muted-foreground leading-relaxed">
                        {t('about.problem.market.desc', '90%의 뷰티 제품이 글로벌 시장에서 실패하며, 브랜드들은 막대한 손실을 겪고 있습니다.')}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/* Solution Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-4 bg-primary/10 text-primary border-primary/20">
              <Compass className="h-4 w-4 mr-2" />
              {t('about.solution.badge', 'VeriCrew의 해결책')}
            </Badge>
            <h2 className="text-3xl md:text-4xl font-bold mb-6">
              {t('about.solution.title', '검증된 크루와 함께하는 진정한 리뷰 생태계')}
            </h2>
            <p className="text-xl text-muted-foreground leading-relaxed">
              {t('about.solution.subtitle', 'VeriCrew는 단순한 리뷰 플랫폼이 아닙니다. 브랜드의 성공을 위한 전략적 파트너입니다.')}
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="text-center border-primary/20 bg-gradient-to-br from-primary/5 to-purple-50 dark:from-primary/10 dark:to-purple-950/20">
              <CardContent className="p-8">
                <div className="bg-primary/10 p-4 rounded-full w-fit mx-auto mb-6">
                  <Users className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-4">
                  {t('about.solution.verified.title', '검증된 크루 시스템')}
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  {t('about.solution.verified.desc', '신원이 확인된 글로벌 뷰티 프로슈머들이 진정성 있는 리뷰를 제공합니다.')}
                </p>
              </CardContent>
            </Card>
            
            <Card className="text-center border-blue-200 bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20">
              <CardContent className="p-8">
                <div className="bg-blue-100 p-4 rounded-full w-fit mx-auto mb-6">
                  <BarChart3 className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold mb-4">
                  {t('about.solution.data.title', '실시간 데이터 분석')}
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  {t('about.solution.data.desc', '제품 성능과 소비자 반응을 실시간으로 추적하여 브랜드가 빠르게 개선할 수 있도록 지원합니다.')}
                </p>
              </CardContent>
            </Card>
            
            <Card className="text-center border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20">
              <CardContent className="p-8">
                <div className="bg-green-100 p-4 rounded-full w-fit mx-auto mb-6">
                  <Globe className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-xl font-semibold mb-4">
                  {t('about.solution.global.title', '글로벌 시장 연결')}
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  {t('about.solution.global.desc', '전 세계 소비자들과 직접 연결하여 K-Beauty 브랜드의 글로벌 진출을 지원합니다.')}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Call to Action */}
      <div className="bg-gradient-to-r from-primary via-purple-600 to-pink-600">
        <div className="container mx-auto px-4 py-16">
          <div className="max-w-4xl mx-auto text-center text-white">
            <h2 className="text-3xl md:text-4xl font-bold mb-6">
              {t('about.cta.title', 'K-Beauty의 미래를 함께 만들어가세요')}
            </h2>
            <p className="text-xl opacity-90 mb-8 leading-relaxed">
              {t('about.cta.subtitle', 'VeriCrew와 함께라면 여러분의 브랜드도 글로벌 시장에서 성공할 수 있습니다.')}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4">
              {isAuthenticated ? (
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => setLocation('/app')}
                  className="bg-white text-primary hover:bg-gray-100 px-8 py-3"
                >
                  <Star className="h-5 w-5 mr-2" />
                  {t('about.cta.dashboard', '대시보드로 이동')}
                </Button>
              ) : (
                <>
                  <Button
                    size="lg"
                    variant="secondary"
                    onClick={() => window.location.href = "/api/login"}
                    className="bg-white text-primary hover:bg-gray-100 px-8 py-3"
                  >
                    <Heart className="h-5 w-5 mr-2" />
                    {t('about.cta.joinCrew', '크루 가입하기')}
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => setLocation('/discover')}
                    className="border-white text-white hover:bg-white hover:text-primary px-8 py-3"
                  >
                    <ChevronRight className="h-5 w-5 mr-2" />
                    {t('about.cta.partner', '파트너십 문의')}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}