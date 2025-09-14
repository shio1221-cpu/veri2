import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useLocation } from "wouter";
import { useTranslation } from "@/lib/i18n";
import logoImage from "@assets/11_1757763754936.png";

interface GamificationStatus {
  totalPoints: number;
  currentTier: string;
  tierInfo: {
    min: number;
    max: number | null;
    name: string;
    color: string;
    icon: string;
  };
  nextTier: string | null;
  nextTierInfo: {
    min: number;
    max: number | null;
    name: string;
    color: string;
    icon: string;
  } | null;
  progressToNextTier: number;
  currentStreak: number;
  longestStreak: number;
  achievements: Array<{
    achievement: {
      id: string;
      key: string;
      name: string;
      description: string;
      icon: string;
      color: string;
      points: number;
      category: string;
    };
    earnedAt: string;
  }>;
  recentTransactions: Array<{
    id: string;
    points: number;
    reason: string;
    referenceType: string;
    createdAt: string;
  }>;
}

interface LeaderboardEntry {
  user: {
    id: string;
    firstName: string;
    lastName: string;
    skinType: string;
  };
  totalPoints: number;
  tierLevel: string;
  currentStreak: number;
}

export default function GamificationDashboard() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [, setLocation] = useLocation();

  const { data: gamificationStatus, isLoading: statusLoading } = useQuery<GamificationStatus>({
    queryKey: ["/api/gamification/status"],
    retry: false,
  });

  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<LeaderboardEntry[]>({
    queryKey: ["/api/gamification/leaderboard"],
    retry: false,
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getPointReasonText = (reason: string) => {
    const reasons: { [key: string]: string } = {
      PROFILE_COMPLETED: t('gamification.points.profileCompleted'),
      REVIEW_SUBMITTED: t('gamification.points.reviewSubmitted'),
      COMMUNITY_POST: t('gamification.points.communityPost'),
      COMMUNITY_COMMENT: t('gamification.points.communityComment'),
      DAILY_LOGIN: t('gamification.points.dailyLogin'),
      ACHIEVEMENT_EARNED: t('gamification.points.achievementEarned'),
    };
    return reasons[reason] || reason;
  };

  const getTierColor = (tier: string) => {
    const colors: { [key: string]: string } = {
      bronze: "bg-amber-100 text-amber-800 border-amber-300",
      silver: "bg-gray-100 text-gray-800 border-gray-300",
      gold: "bg-yellow-100 text-yellow-800 border-yellow-300",
      platinum: "bg-slate-100 text-slate-800 border-slate-300",
      diamond: "bg-blue-100 text-blue-800 border-blue-300",
    };
    return colors[tier] || colors.bronze;
  };

  if (statusLoading) {
    return (
      <div className="min-h-screen bg-background">
        <nav className="bg-card border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/">
              <img src={logoImage} alt="VeriCrew" className="h-8 cursor-pointer" />
            </Link>
            <Skeleton className="h-8 w-24" />
          </div>
        </nav>
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-20 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="bg-card border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Link href="/">
                <img src={logoImage} alt="VeriCrew" className="h-8 cursor-pointer" data-testid="brand-logo" />
              </Link>
              <span className="text-lg font-semibold text-foreground">{t('gamification.title')}</span>
            </div>
            <div className="flex items-center space-x-4">
              {/* Hidden per PRD v3.0
              <Button 
                variant="outline"
                onClick={() => setLocation("/community")}
                data-testid="button-community"
              >
                <i className="fas fa-users mr-2"></i>
                Community
              </Button>
              */}
              <Button 
                variant="outline"
                onClick={() => setLocation("/crew")}
                data-testid="button-dashboard"
              >
                <i className="fas fa-tachometer-alt mr-2"></i>
                {t('nav.dashboard')}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => window.location.href = "/api/logout"}
                data-testid="button-logout"
              >
                <i className="fas fa-sign-out-alt mr-2"></i>
                {t('nav.logout')}
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-page-title">
            {t('gamification.title')}
          </h1>
          <p className="text-muted-foreground" data-testid="text-page-description">
            {t('gamification.subtitle')}
          </p>
        </div>

        {/* Status Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Points & Tier */}
          <Card className="md:col-span-2">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-foreground mb-2" data-testid="text-total-points">
                    {gamificationStatus?.totalPoints.toLocaleString() || 0} {t('gamification.totalPoints')}
                  </h3>
                  <div className="flex items-center space-x-2">
                    <Badge className={getTierColor(gamificationStatus?.currentTier || "bronze")}>
                      <i className={`${gamificationStatus?.tierInfo?.icon} mr-2`}></i>
                      {gamificationStatus?.tierInfo?.name}
                    </Badge>
                    {gamificationStatus?.nextTierInfo && (
                      <>
                        <i className="fas fa-arrow-right text-muted-foreground"></i>
                        <Badge variant="outline" className="text-muted-foreground">
                          <i className={`${gamificationStatus.nextTierInfo.icon} mr-2`}></i>
                          {gamificationStatus.nextTierInfo.name}
                        </Badge>
                      </>
                    )}
                  </div>
                </div>
                <div className="text-center">
                  <i 
                    className={`${gamificationStatus?.tierInfo?.icon} text-4xl`}
                    style={{ color: gamificationStatus?.tierInfo?.color }}
                  ></i>
                </div>
              </div>
              
              {gamificationStatus?.nextTierInfo && (
                <div className="mb-4">
                  <div className="flex justify-between text-sm text-muted-foreground mb-2">
                    <span>{t('gamification.progressTo')} {gamificationStatus.nextTierInfo.name}</span>
                    <span>
                      {gamificationStatus.totalPoints}/{gamificationStatus.nextTierInfo.min}
                    </span>
                  </div>
                  <Progress 
                    value={gamificationStatus.progressToNextTier} 
                    className="h-3" 
                    data-testid="progress-tier"
                  />
                  <div className="text-xs text-muted-foreground mt-2">
                    {Math.max(0, gamificationStatus.nextTierInfo.min - gamificationStatus.totalPoints)} {t('gamification.pointsToGo')}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Streak */}
          <Card>
            <CardContent className="p-6 text-center">
              <div className="mb-4">
                <i className="fas fa-fire text-4xl text-orange-500"></i>
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-1" data-testid="text-current-streak">
                {gamificationStatus?.currentStreak || 0} Days
              </h3>
              <p className="text-sm text-muted-foreground mb-3">{t('gamification.currentStreak')}</p>
              <div className="text-xs text-muted-foreground">
                Best: {gamificationStatus?.longestStreak || 0} days
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for different sections */}
        <Tabs defaultValue="achievements" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="achievements">{t('gamification.achievements')}</TabsTrigger>
            <TabsTrigger value="activity">{t('gamification.recentActivity')}</TabsTrigger>
            <TabsTrigger value="leaderboard">{t('gamification.leaderboard')}</TabsTrigger>
          </TabsList>

          {/* Achievements Tab */}
          <TabsContent value="achievements" className="space-y-4">
            {gamificationStatus?.achievements && gamificationStatus.achievements.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {gamificationStatus.achievements.map((userAchievement) => (
                  <Card key={userAchievement.achievement.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-center space-x-3 mb-3">
                        <div 
                          className="w-12 h-12 rounded-full flex items-center justify-center text-white"
                          style={{ backgroundColor: userAchievement.achievement.color }}
                        >
                          <i className={`${userAchievement.achievement.icon} text-lg`}></i>
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-foreground">
                            {userAchievement.achievement.name}
                          </h4>
                          <Badge variant="secondary" className="text-xs">
                            +{userAchievement.achievement.points} pts
                          </Badge>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {userAchievement.achievement.description}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Earned {formatDate(userAchievement.earnedAt)}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-12 text-center">
                  <i className="fas fa-trophy text-4xl text-muted-foreground mb-4"></i>
                  <h3 className="text-xl font-semibold text-foreground mb-2">{t('gamification.achievements')}</h3>
                  <p className="text-muted-foreground mb-4">
                    {t('gamification.subtitle')}
                  </p>
                  <Button onClick={() => setLocation("/crew")}>
                    <i className="fas fa-star mr-2"></i>
                    {t('common.submit')}
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Recent Activity Tab */}
          <TabsContent value="activity" className="space-y-4">
            {gamificationStatus?.recentTransactions && gamificationStatus.recentTransactions.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>{t('gamification.recentActivity')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {gamificationStatus.recentTransactions.map((transaction) => (
                      <div key={transaction.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                        <div>
                          <p className="font-medium text-foreground">
                            {getPointReasonText(transaction.reason)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {formatDate(transaction.createdAt)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className={`font-bold ${transaction.points > 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {transaction.points > 0 ? '+' : ''}{transaction.points} pts
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-12 text-center">
                  <i className="fas fa-history text-4xl text-muted-foreground mb-4"></i>
                  <h3 className="text-xl font-semibold text-foreground mb-2">{t('gamification.recentActivity')}</h3>
                  <p className="text-muted-foreground">
                    {t('gamification.recentActivity')}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Leaderboard Tab */}
          <TabsContent value="leaderboard" className="space-y-4">
            {leaderboardLoading ? (
              <Card>
                <CardContent className="p-6">
                  <div className="space-y-3">
                    {[...Array(5)].map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : leaderboard && leaderboard.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>{t('gamification.leaderboard')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {leaderboard.map((entry, index) => (
                      <div key={entry.user.id} className="flex items-center space-x-4 p-3 bg-muted/50 rounded-lg">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold">
                          {index + 1}
                        </div>
                        <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
                          <span className="text-sm font-bold text-primary">
                            {entry.user.firstName?.[0]}{entry.user.lastName?.[0]}
                          </span>
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-foreground">
                            {entry.user.firstName} {entry.user.lastName}
                          </p>
                          <div className="flex items-center space-x-2">
                            <Badge variant="secondary" className={getTierColor(entry.tierLevel)}>
                              {entry.tierLevel}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {entry.currentStreak} day streak
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-foreground">
                            {entry.totalPoints.toLocaleString()}
                          </p>
                          <p className="text-sm text-muted-foreground">points</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-12 text-center">
                  <i className="fas fa-users text-4xl text-muted-foreground mb-4"></i>
                  <h3 className="text-xl font-semibold text-foreground mb-2">{t('gamification.leaderboard')}</h3>
                  <p className="text-muted-foreground">
                    {t('gamification.subtitle')}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}