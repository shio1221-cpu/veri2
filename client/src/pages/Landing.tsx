import { useEffect } from "react";
import { PublicShell } from "@/components/PublicShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useTranslation } from "@/lib/i18n";
import {
  Sparkles,
  ArrowRight,
  Bot,
  Sprout,
  Trophy,
  UserCheck,
  Search,
  Handshake,
  Star,
  CheckCircle,
  Heart,
  TrendingUp
} from "lucide-react";
import stockImage from "@assets/stock_images/beauty_enthusiasts_d_4914db3e.jpg";

export default function Landing() {
  const { t, language } = useTranslation();

  // Set page title and meta tags
  useEffect(() => {
    document.title = '당신의 리뷰가 브랜드의 미래가 됩니다 | VeriCrew';
    document.documentElement.lang = language === 'ko' ? 'ko' : 'en';
    
    // Set meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', 'AI 에이전트가 당신과 브랜드를 위한 완벽한 첫 만남을 주선하고, 당신의 진솔한 기여를 신뢰로 증명합니다.');
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = 'AI 에이전트가 당신과 브랜드를 위한 완벽한 첫 만남을 주선하고, 당신의 진솔한 기여를 신뢰로 증명합니다.';
      document.head.appendChild(meta);
    }
  }, [language, t]);

  const handleJoinCrewWithGoogle = async () => {
    try {
      const { signInWithGoogle } = await import('@/lib/firebase');
      await signInWithGoogle();
      // 리디렉션 방식이므로 페이지가 이동됨
    } catch (error) {
      console.error('Google 로그인 오류:', error);
    }
  };

  const handleJoinCrewWithApple = async () => {
    try {
      const { signInWithApple } = await import('@/lib/firebase');
      await signInWithApple();
      // 리디렉션 방식이므로 페이지가 이동됨
    } catch (error) {
      console.error('Apple 로그인 오류:', error);
    }
  };

  return (
    <PublicShell>
      {/* [섹션 1] Hero Section - 첫 3초가 모든 것을 결정한다 */}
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
                  가장 영향력 있는 뷰티 크루
                </Badge>
                
                <h1 
                  className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground leading-tight"
                  data-testid="text-hero-headline"
                >
                  당신의 리뷰가<br />
                  브랜드의 미래가 됩니다
                </h1>
                
                <p 
                  className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto lg:mx-0"
                  data-testid="text-hero-subheadline"
                >
                  AI 에이전트가 당신과 브랜드를 위한 완벽한 첫 만남을 주선하고, 당신의 진솔한 기여를 <span className="font-semibold text-primary">'신뢰'</span>로 증명합니다.
                </p>
              </div>

              {/* CTA Section */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button
                    size="lg"
                    onClick={handleJoinCrewWithGoogle}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground text-lg px-8 py-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 flex items-center justify-center"
                    data-testid="button-join-crew-google"
                  >
                    <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    Google로 크루 참여하기
                  </Button>
                  <Button
                    size="lg"
                    onClick={handleJoinCrewWithApple}
                    variant="outline"
                    className="text-lg px-8 py-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 flex items-center justify-center border-2"
                    data-testid="button-join-crew-apple"
                  >
                    <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                    </svg>
                    Apple로 크루 참여하기
                  </Button>
                </div>
              </div>
            </div>

            {/* Visual */}
            <div className="relative">
              <div className="relative overflow-hidden rounded-2xl shadow-2xl">
                <img 
                  src={stockImage} 
                  alt="다양한 인종과 성별의 사람들이 뷰티 제품에 대해 진지하고 즐겁게 토론하는 모습" 
                  className="w-full h-[500px] object-cover"
                  data-testid="img-hero-visual"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* [섹션 2] 문제 제기 - 왜 VeriCrew가 필요한가? */}
      <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4" data-testid="text-problem-title">
              현재 뷰티 시장의 <span className="text-destructive">'신뢰 위기'</span>
            </h2>
            <p className="text-xl text-muted-foreground" data-testid="text-problem-subtitle">
              우리는 이 문제를 해결하기 위해 태어났습니다
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-12 items-center">
            {/* 브랜드의 고민 */}
            <Card className="p-8 border-2 border-orange-200 bg-orange-50 dark:bg-orange-950/20">
              <CardContent className="p-0">
                <div className="flex items-center mb-6">
                  <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center mr-4">
                    <TrendingUp className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground">브랜드의 고민</h3>
                </div>
                <blockquote className="text-lg text-muted-foreground italic leading-relaxed">
                  "수많은 돈을 써도, 우리 제품을 정말 사랑해 줄 진성 고객의 목소리를 듣기 어렵습니다."
                </blockquote>
              </CardContent>
            </Card>

            {/* 소비자의 고민 */}
            <Card className="p-8 border-2 border-blue-200 bg-blue-50 dark:bg-blue-950/20">
              <CardContent className="p-0">
                <div className="flex items-center mb-6">
                  <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center mr-4">
                    <Heart className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground">소비자의 고민</h3>
                </div>
                <blockquote className="text-lg text-muted-foreground italic leading-relaxed">
                  "넘쳐나는 광고성 리뷰 속에서, 어떤 정보가 진짜인지 믿을 수 없어 지쳤습니다."
                </blockquote>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* [섹션 3] 솔루션 소개 - VeriCrew는 어떻게 다른가? */}
      <section className="py-20 bg-muted/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4" data-testid="text-solution-title">
              VeriCrew만의 <span className="text-primary">핵심 차별점</span>
            </h2>
            <p className="text-xl text-muted-foreground" data-testid="text-solution-subtitle">
              AI 매칭과 신뢰도 계약으로 완전히 새로운 경험을 제공합니다
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* AI 매칭 에이전트 */}
            <Card className="p-8 text-center hover:shadow-lg transition-shadow">
              <CardContent className="p-0">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Bot className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-4">① AI 매칭 에이전트</h3>
                <p className="text-muted-foreground leading-relaxed">
                  당신의 프로필을 완벽하게 이해하고, 인생 캠페인을 찾아주는 개인 매니저
                </p>
              </CardContent>
            </Card>

            {/* 베리 씨앗 서약 시스템 */}
            <Card className="p-8 text-center hover:shadow-lg transition-shadow">
              <CardContent className="p-0">
                <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Sprout className="h-8 w-8 text-green-500" />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-4">② '베리 씨앗' 서약 시스템</h3>
                <p className="text-muted-foreground leading-relaxed">
                  단순한 리뷰가 아닌, '신뢰'를 건 약속. 당신의 책임감을 아름다운 성장으로 증명하세요
                </p>
              </CardContent>
            </Card>

            {/* 신뢰도 기반 보상 */}
            <Card className="p-8 text-center hover:shadow-lg transition-shadow">
              <CardContent className="p-0">
                <div className="w-16 h-16 bg-yellow-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Trophy className="h-8 w-8 text-yellow-500" />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-4">③ 신뢰도 기반 보상</h3>
                <p className="text-muted-foreground leading-relaxed">
                  진솔한 기여는 더 큰 명예와 기회로 돌아오는 곳. 당신의 영향력이 곧 자산이 됩니다
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* [섹션 4] 작동 방식 - 그래서 어떻게 하는 건데? */}
      <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4" data-testid="text-howworks-title">
              <span className="text-primary">간단한 4단계</span>로 시작하세요
            </h2>
            <p className="text-xl text-muted-foreground" data-testid="text-howworks-subtitle">
              가입부터 보상까지, 누구나 쉽게 이해할 수 있는 과정
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* 1단계 */}
            <div className="text-center">
              <div className="relative mb-6">
                <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <UserCheck className="h-10 w-10 text-white" />
                </div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center text-sm font-bold">
                  1
                </div>
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">상세 프로필 등록</h3>
              <p className="text-muted-foreground">당신의 뷰티 DNA를 알려주세요</p>
            </div>

            {/* 2단계 */}
            <div className="text-center">
              <div className="relative mb-6">
                <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="h-10 w-10 text-white" />
                </div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center text-sm font-bold">
                  2
                </div>
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">AI 캠페인 매칭</h3>
              <p className="text-muted-foreground">에이전트가 당신을 위한 기회를 찾아옵니다</p>
            </div>

            {/* 3단계 */}
            <div className="text-center">
              <div className="relative mb-6">
                <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <Handshake className="h-10 w-10 text-white" />
                </div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center text-sm font-bold">
                  3
                </div>
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">'베리 씨앗' 서약</h3>
              <p className="text-muted-foreground">당신의 신뢰를 약속하고 캠페인에 참여하세요</p>
            </div>

            {/* 4단계 */}
            <div className="text-center">
              <div className="relative mb-6">
                <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <Star className="h-10 w-10 text-white" />
                </div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center text-sm font-bold">
                  4
                </div>
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">성장 및 보상</h3>
              <p className="text-muted-foreground">리뷰를 제출하고, 당신의 영향력을 키워나가세요!</p>
            </div>
          </div>
        </div>
      </section>

      {/* [섹션 5] 마지막 행동 유도 - Final CTA */}
      <section className="py-20 bg-gradient-to-r from-primary/10 via-purple-50 to-pink-50 dark:from-primary/10 dark:via-purple-950/20 dark:to-pink-950/20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="space-y-8">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground leading-tight" data-testid="text-final-cta-title">
              이제 당신의 목소리로<br />
              뷰티 시장을 움직일 시간입니다
            </h2>
            
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto" data-testid="text-final-cta-subtitle">
              진정한 뷰티 인플루언서가 되어, 브랜드와 소비자 모두에게 신뢰받는 목소리가 되어보세요.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <div className="flex flex-col sm:flex-row gap-6">
                <Button
                  size="lg"
                  onClick={handleJoinCrewWithGoogle}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground text-xl px-12 py-8 rounded-xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 flex items-center justify-center"
                  data-testid="button-final-cta-google"
                >
                  <svg className="w-6 h-6 mr-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  Google로 지금 시작하기
                </Button>
                <Button
                  size="lg"
                  onClick={handleJoinCrewWithApple}
                  variant="outline"
                  className="text-xl px-12 py-8 rounded-xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 flex items-center justify-center border-2"
                  data-testid="button-final-cta-apple"
                >
                  <svg className="w-6 h-6 mr-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                  </svg>
                  Apple로 지금 시작하기
                </Button>
              </div>
              {/*<Button
                size="lg"
                onClick={handleJoinCrewWithGoogle}
                className="bg-primary hover:bg-primary/90 text-primary-foreground text-xl px-12 py-8 rounded-xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105"
                data-testid="button-final-cta"
              >
                지금 바로 당신의 영향력 증명하기
                <ArrowRight className="ml-3 h-6 w-6" />
              </Button>
            </div>

            <div className="flex items-center justify-center space-x-8 text-sm text-muted-foreground mt-8">
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                완전 무료 가입
              </div>
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                언제든지 탈퇴 가능
              </div>
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                즉시 매칭 시작
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}