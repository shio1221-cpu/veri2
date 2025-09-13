import { db } from "./db";
import { storage } from "./storage";
import {
  users,
  userPoints,
  pointTransactions,
  achievements,
  userAchievements,
  tierRewards,
  type InsertPointTransaction,
  type InsertUserAchievement,
} from "@shared/schema";
import { eq, and, sql, desc } from "drizzle-orm";

// Points values for different actions
export const POINT_VALUES = {
  PROFILE_COMPLETED: 100,
  FIRST_REVIEW: 200,
  REVIEW_SUBMITTED: 150,
  COMMUNITY_POST: 50,
  COMMUNITY_COMMENT: 25,
  COMMUNITY_LIKE_RECEIVED: 10,
  DAILY_LOGIN: 20,
  STREAK_BONUS: 50, // bonus for maintaining streaks
  ACHIEVEMENT_EARNED: 0, // varies by achievement
} as const;

// Tier thresholds
export const TIER_THRESHOLDS = {
  bronze: { min: 0, max: 499, name: "Bronze Explorer", color: "#cd7f32", icon: "fas fa-medal" },
  silver: { min: 500, max: 1499, name: "Silver Reviewer", color: "#c0c0c0", icon: "fas fa-award" },
  gold: { min: 1500, max: 3999, name: "Gold Influencer", color: "#ffd700", icon: "fas fa-crown" },
  platinum: { min: 4000, max: 9999, name: "Platinum Expert", color: "#e5e4e2", icon: "fas fa-gem" },
  diamond: { min: 10000, max: null, name: "Diamond Elite", color: "#b9f2ff", icon: "fas fa-diamond" },
} as const;

// Achievement definitions
export const ACHIEVEMENT_DEFINITIONS = [
  {
    key: "welcome_aboard",
    name: "Welcome Aboard!",
    description: "Complete your profile setup",
    icon: "fas fa-user-check",
    color: "#22c55e",
    points: 100,
    category: "milestone",
  },
  {
    key: "first_review",
    name: "First Review",
    description: "Submit your first product review",
    icon: "fas fa-star",
    color: "#3b82f6",
    points: 200,
    category: "milestone",
  },
  {
    key: "social_butterfly",
    name: "Social Butterfly",
    description: "Create your first community post",
    icon: "fas fa-comments",
    color: "#ec4899",
    points: 50,
    category: "social",
  },
  {
    key: "helpful_reviewer",
    name: "Helpful Reviewer",
    description: "Submit 5 product reviews",
    icon: "fas fa-hands-helping",
    color: "#f59e0b",
    points: 300,
    category: "engagement",
  },
  {
    key: "community_contributor",
    name: "Community Contributor",
    description: "Create 10 community posts",
    icon: "fas fa-bullhorn",
    color: "#8b5cf6",
    points: 200,
    category: "social",
  },
  {
    key: "streak_master",
    name: "Streak Master",
    description: "Maintain a 7-day activity streak",
    icon: "fas fa-fire",
    color: "#ef4444",
    points: 500,
    category: "streak",
  },
  {
    key: "expert_reviewer",
    name: "Expert Reviewer",
    description: "Submit 25 product reviews",
    icon: "fas fa-graduation-cap",
    color: "#06b6d4",
    points: 1000,
    category: "engagement",
  },
  {
    key: "influencer",
    name: "Influencer",
    description: "Reach 50 community likes received",
    icon: "fas fa-heart",
    color: "#f43f5e",
    points: 750,
    category: "social",
  },
] as const;

export class GamificationService {
  // Initialize user points record
  async initializeUserPoints(userId: string): Promise<void> {
    const existingPoints = await db
      .select()
      .from(userPoints)
      .where(eq(userPoints.userId, userId))
      .limit(1);

    if (existingPoints.length === 0) {
      await db.insert(userPoints).values({
        userId,
        totalPoints: 0,
        tierLevel: "bronze",
        currentStreak: 0,
        longestStreak: 0,
      });
    }
  }

  // Award points for various actions
  async awardPoints(
    userId: string, 
    reason: string, 
    referenceId?: string, 
    referenceType?: string
  ): Promise<void> {
    await this.initializeUserPoints(userId);
    
    const pointsToAward = POINT_VALUES[reason as keyof typeof POINT_VALUES] || 0;
    
    if (pointsToAward === 0) return;

    // Check for idempotency on one-time actions
    if (reason === "PROFILE_COMPLETED") {
      const existingTransaction = await db
        .select()
        .from(pointTransactions)
        .where(and(eq(pointTransactions.userId, userId), eq(pointTransactions.reason, reason)))
        .limit(1);
      
      if (existingTransaction.length > 0) {
        return; // Already awarded, skip
      }
    }

    if (reason === "FIRST_REVIEW") {
      const existingTransaction = await db
        .select()
        .from(pointTransactions)
        .where(and(eq(pointTransactions.userId, userId), eq(pointTransactions.reason, reason)))
        .limit(1);
      
      if (existingTransaction.length > 0) {
        return; // Already awarded, skip
      }
    }

    // Create point transaction
    await db.insert(pointTransactions).values({
      userId,
      points: pointsToAward,
      reason,
      referenceId,
      referenceType,
    });

    // Update user points
    await db
      .update(userPoints)
      .set({
        totalPoints: sql`${userPoints.totalPoints} + ${pointsToAward}`,
        updatedAt: new Date(),
      })
      .where(eq(userPoints.userId, userId));

    // Check for tier progression
    await this.updateUserTier(userId);

    // Check for achievements
    await this.checkAchievements(userId, reason, referenceId, referenceType);
  }

  // Update user tier based on total points
  async updateUserTier(userId: string): Promise<void> {
    const [userPointsRecord] = await db
      .select()
      .from(userPoints)
      .where(eq(userPoints.userId, userId));

    if (!userPointsRecord) return;

    const currentPoints = userPointsRecord.totalPoints || 0;
    let newTier = "bronze";

    for (const [tier, threshold] of Object.entries(TIER_THRESHOLDS)) {
      if (currentPoints >= threshold.min && (threshold.max === null || currentPoints <= threshold.max)) {
        newTier = tier;
        break;
      }
    }

    if (newTier !== userPointsRecord.tierLevel) {
      await db
        .update(userPoints)
        .set({
          tierLevel: newTier,
          updatedAt: new Date(),
        })
        .where(eq(userPoints.userId, userId));
    }
  }

  // Check and award achievements
  async checkAchievements(
    userId: string, 
    reason: string, 
    referenceId?: string, 
    referenceType?: string
  ): Promise<void> {
    const achievementsToCheck = [];

    // Profile completed achievement
    if (reason === "PROFILE_COMPLETED") {
      achievementsToCheck.push("welcome_aboard");
    }

    // First review achievement
    if (reason === "REVIEW_SUBMITTED") {
      const reviewCount = await this.getUserReviewCount(userId);
      if (reviewCount === 1) {
        achievementsToCheck.push("first_review");
        // Award bonus points for first review
        await this.awardPoints(userId, "FIRST_REVIEW", referenceId, "first_review_bonus");
      } else if (reviewCount === 5) {
        achievementsToCheck.push("helpful_reviewer");
      } else if (reviewCount === 25) {
        achievementsToCheck.push("expert_reviewer");
      }
    }

    // Community achievements
    if (reason === "COMMUNITY_POST") {
      const postCount = await this.getUserCommunityPostCount(userId);
      if (postCount === 1) {
        achievementsToCheck.push("social_butterfly");
      } else if (postCount === 10) {
        achievementsToCheck.push("community_contributor");
      }
    }

    // Award achievements
    for (const achievementKey of achievementsToCheck) {
      await this.awardAchievement(userId, achievementKey);
    }
  }

  // Award specific achievement to user
  async awardAchievement(userId: string, achievementKey: string): Promise<void> {
    // Check if user already has this achievement
    const existingAchievement = await db
      .select()
      .from(userAchievements)
      .leftJoin(achievements, eq(achievements.id, userAchievements.achievementId))
      .where(
        and(
          eq(userAchievements.userId, userId),
          eq(achievements.key, achievementKey)
        )
      )
      .limit(1);

    if (existingAchievement.length > 0) return;

    // Get achievement definition
    const [achievement] = await db
      .select()
      .from(achievements)
      .where(eq(achievements.key, achievementKey))
      .limit(1);

    if (!achievement) return;

    // Award the achievement
    await db.insert(userAchievements).values({
      userId,
      achievementId: achievement.id,
    });

    // Award bonus points for achievement
    if (achievement.points > 0) {
      await this.awardPoints(userId, "ACHIEVEMENT_EARNED", achievement.id, "achievement");
    }
  }

  // Update daily login streak
  async updateDailyStreak(userId: string): Promise<void> {
    await this.initializeUserPoints(userId);
    
    const [userPointsRecord] = await db
      .select()
      .from(userPoints)
      .where(eq(userPoints.userId, userId));

    if (!userPointsRecord) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const lastActivity = userPointsRecord.lastActivityDate;
    let newStreak = 1;
    
    if (lastActivity) {
      const lastActivityDate = new Date(lastActivity);
      lastActivityDate.setHours(0, 0, 0, 0);
      
      const daysDiff = Math.floor((today.getTime() - lastActivityDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysDiff === 1) {
        // Consecutive day
        newStreak = (userPointsRecord.currentStreak || 0) + 1;
      } else if (daysDiff === 0) {
        // Same day, maintain streak
        return;
      } else {
        // Streak broken
        newStreak = 1;
      }
    }

    const longestStreak = Math.max(newStreak, userPointsRecord.longestStreak || 0);

    await db
      .update(userPoints)
      .set({
        currentStreak: newStreak,
        longestStreak,
        lastActivityDate: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(userPoints.userId, userId));

    // Award daily login points
    await this.awardPoints(userId, "DAILY_LOGIN", userId, "daily_login");

    // Check for streak achievements
    if (newStreak === 7 && userPointsRecord.currentStreak !== 7) {
      await this.awardAchievement(userId, "streak_master");
    }
  }

  // Get user's current gamification status
  async getUserGamificationStatus(userId: string) {
    await this.initializeUserPoints(userId);

    const [userPointsRecord] = await db
      .select()
      .from(userPoints)
      .where(eq(userPoints.userId, userId));

    const userAchievementsList = await db
      .select({
        achievement: achievements,
        earnedAt: userAchievements.earnedAt,
      })
      .from(userAchievements)
      .leftJoin(achievements, eq(achievements.id, userAchievements.achievementId))
      .where(eq(userAchievements.userId, userId))
      .orderBy(desc(userAchievements.earnedAt));

    const recentTransactions = await db
      .select()
      .from(pointTransactions)
      .where(eq(pointTransactions.userId, userId))
      .orderBy(desc(pointTransactions.createdAt))
      .limit(10);

    const currentTier = userPointsRecord?.tierLevel || "bronze";
    const tierInfo = TIER_THRESHOLDS[currentTier as keyof typeof TIER_THRESHOLDS];
    
    // Calculate progress to next tier
    const currentPoints = userPointsRecord?.totalPoints || 0;
    const nextTierKey = this.getNextTier(currentTier);
    const nextTierInfo = nextTierKey ? TIER_THRESHOLDS[nextTierKey as keyof typeof TIER_THRESHOLDS] : null;
    const progressToNextTier = nextTierInfo 
      ? ((currentPoints - tierInfo.min) / (nextTierInfo.min - tierInfo.min)) * 100
      : 100;

    return {
      totalPoints: currentPoints,
      currentTier,
      tierInfo,
      nextTier: nextTierKey,
      nextTierInfo,
      progressToNextTier: Math.min(100, Math.max(0, progressToNextTier)),
      currentStreak: userPointsRecord?.currentStreak || 0,
      longestStreak: userPointsRecord?.longestStreak || 0,
      achievements: userAchievementsList,
      recentTransactions,
    };
  }

  // Get leaderboard
  async getLeaderboard(limit: number = 10) {
    return await db
      .select({
        user: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          skinType: users.skinType,
        },
        totalPoints: userPoints.totalPoints,
        tierLevel: userPoints.tierLevel,
        currentStreak: userPoints.currentStreak,
      })
      .from(userPoints)
      .leftJoin(users, eq(users.id, userPoints.userId))
      .orderBy(desc(userPoints.totalPoints))
      .limit(limit);
  }

  // Initialize achievements in database
  async initializeAchievements(): Promise<void> {
    for (const achievementDef of ACHIEVEMENT_DEFINITIONS) {
      const existing = await db
        .select()
        .from(achievements)
        .where(eq(achievements.key, achievementDef.key))
        .limit(1);

      if (existing.length === 0) {
        await db.insert(achievements).values(achievementDef);
      }
    }
  }

  // Helper methods
  private async getUserReviewCount(userId: string): Promise<number> {
    const reviews = await storage.getReviews();
    return reviews.filter(r => r.userId === userId).length;
  }

  private async getUserCommunityPostCount(userId: string): Promise<number> {
    const posts = await storage.getCommunityPosts({});
    return posts.filter(p => p.userId === userId).length;
  }

  private getNextTier(currentTier: string): string | null {
    const tiers = ["bronze", "silver", "gold", "platinum", "diamond"];
    const currentIndex = tiers.indexOf(currentTier);
    return currentIndex < tiers.length - 1 ? tiers[currentIndex + 1] : null;
  }
}

export const gamificationService = new GamificationService();