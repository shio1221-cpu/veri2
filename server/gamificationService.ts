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
  APPLICATION_SUBMITTED: 50,
  CAMPAIGN_ACCEPTED: 75,
  SHIPPING_CONFIRMED: 25,
  FIRST_REVIEW: 200,
  REVIEW_SUBMITTED: 150,
  CAMPAIGN_COMPLETED: 300,
  COMMUNITY_POST: 50,
  COMMUNITY_COMMENT: 25,
  COMMUNITY_LIKE_RECEIVED: 10,
  DAILY_LOGIN: 20,
  STREAK_BONUS: 50, // bonus for maintaining streaks
  ACHIEVEMENT_EARNED: 0, // varies by achievement
  HELPFUL_VOTE_RECEIVED: 10, // 10 points for each helpful vote received
  HELPFUL_VOTE_MILESTONE_5: 50, // bonus for reaching 5 helpful votes
  HELPFUL_VOTE_MILESTONE_10: 100, // bonus for reaching 10 helpful votes
  HELPFUL_VOTE_MILESTONE_25: 250, // bonus for reaching 25 helpful votes
  HELPFUL_VOTE_MILESTONE_50: 500, // bonus for reaching 50 helpful votes
  SKIN_QUIZ_COMPLETED: 50, // points for completing skin quiz
} as const;

// Tier thresholds
export const TIER_THRESHOLDS = {
  bronze: { min: 0, max: 499, name: "Bronze Explorer", color: "#cd7f32" },
  silver: { min: 500, max: 1499, name: "Silver Reviewer", color: "#c0c0c0" },
  gold: { min: 1500, max: 3999, name: "Gold Influencer", color: "#ffd700" },
  platinum: { min: 4000, max: 9999, name: "Platinum Expert", color: "#e5e4e2" },
  diamond: { min: 10000, max: null, name: "Diamond Elite", color: "#b9f2ff" },
} as const;

// Achievement definitions
export const ACHIEVEMENT_DEFINITIONS = [
  {
    key: "welcome_aboard",
    name: "Welcome Aboard!",
    description: "Complete your profile setup",
    color: "#22c55e",
    points: 100,
    category: "milestone",
  },
  {
    key: "first_review",
    name: "First Review",
    description: "Submit your first product review",
    color: "#3b82f6",
    points: 200,
    category: "milestone",
  },
  {
    key: "social_butterfly",
    name: "Social Butterfly",
    description: "Create your first community post",
    color: "#ec4899",
    points: 50,
    category: "social",
  },
  {
    key: "helpful_reviewer",
    name: "Helpful Reviewer",
    description: "Submit 5 product reviews",
    color: "#f59e0b",
    points: 300,
    category: "engagement",
  },
  {
    key: "community_contributor",
    name: "Community Contributor",
    description: "Create 10 community posts",
    color: "#8b5cf6",
    points: 200,
    category: "social",
  },
  {
    key: "streak_master",
    name: "Streak Master",
    description: "Maintain a 7-day activity streak",
    color: "#ef4444",
    points: 500,
    category: "streak",
  },
  {
    key: "expert_reviewer",
    name: "Expert Reviewer",
    description: "Submit 25 product reviews",
    color: "#06b6d4",
    points: 1000,
    category: "engagement",
  },
  {
    key: "influencer",
    name: "Influencer",
    description: "Reach 50 community likes received",
    color: "#f43f5e",
    points: 750,
    category: "social",
  },
  {
    key: "first_application",
    name: "First Application",
    description: "Submit your first campaign application",
    color: "#10b981",
    points: 50,
    category: "milestone",
  },
  {
    key: "campaign_commitment",
    name: "Campaign Commitment",
    description: "Accept your first campaign assignment",
    color: "#3b82f6",
    points: 75,
    category: "milestone",
  },
  {
    key: "campaign_finisher",
    name: "Campaign Finisher",
    description: "Complete your first campaign successfully",
    color: "#6366f1",
    points: 300,
    category: "milestone",
  },
  {
    key: "serial_applicant",
    name: "Serial Applicant",
    description: "Apply to 5 different campaigns",
    color: "#f59e0b",
    points: 200,
    category: "engagement",
  },
  {
    key: "first_helpful_vote",
    name: "First Helpful Vote",
    description: "Receive your first 'helpful' vote on a review",
    color: "#10b981",
    points: 25,
    category: "milestone",
  },
  {
    key: "trusted_reviewer",
    name: "Trusted Reviewer",
    description: "Receive 10 helpful votes on your reviews",
    color: "#3b82f6",
    points: 150,
    category: "engagement",
  },
  {
    key: "community_favorite",
    name: "Community Favorite",
    description: "Receive 50 helpful votes on your reviews",
    color: "#8b5cf6",
    points: 750,
    category: "engagement",
  },
  {
    key: "helpful_mentor",
    name: "Helpful Mentor",
    description: "Receive 100 helpful votes on your reviews",
    color: "#f59e0b",
    points: 1500,
    category: "engagement",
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
    referenceType?: string,
    customPointValue?: number
  ): Promise<void> {
    try {
      await this.initializeUserPoints(userId);
      
      // Use custom point value if provided (for achievements), otherwise use predefined values
      const pointsToAward = customPointValue !== undefined 
        ? customPointValue 
        : POINT_VALUES[reason as keyof typeof POINT_VALUES];
      
      if (pointsToAward === undefined) {
        console.error(`Gamification Error: Unknown point type "${reason}" for user ${userId}. Available types: ${Object.keys(POINT_VALUES).join(', ')}`);
        return;
      }
      
      if (pointsToAward === 0 && reason !== "ACHIEVEMENT_EARNED") {
        return;
      }

      // Enhanced duplicate prevention logic
      let duplicateCheckConditions = [
        eq(pointTransactions.userId, userId),
        eq(pointTransactions.reason, reason)
      ];

      // Add reference-based duplicate prevention for campaign/review related events
      const referenceBasedActions = [
        "APPLICATION_SUBMITTED", 
        "CAMPAIGN_ACCEPTED", 
        "SHIPPING_CONFIRMED", 
        "CAMPAIGN_COMPLETED",
        "REVIEW_SUBMITTED",
        "ACHIEVEMENT_EARNED",
        "HELPFUL_VOTE_RECEIVED"
      ];

      if (referenceBasedActions.includes(reason) && referenceId) {
        duplicateCheckConditions.push(eq(pointTransactions.referenceId, referenceId));
        if (referenceType) {
          duplicateCheckConditions.push(eq(pointTransactions.referenceType, referenceType));
        }
      }

      // Check for existing transaction
      const existingTransaction = await db
        .select()
        .from(pointTransactions)
        .where(and(...duplicateCheckConditions))
        .limit(1);
      
      if (existingTransaction.length > 0) {
        console.log(`Gamification: Skipping duplicate transaction "${reason}" for user ${userId} (ref: ${referenceId}, type: ${referenceType})`);
        return; // Already awarded, skip
      }

      console.log(`Gamification: Awarding ${pointsToAward} points to user ${userId} for "${reason}" (ref: ${referenceId}, type: ${referenceType})`);

      // Validate transaction before creating
      if (pointsToAward < 0) {
        console.error(`Gamification Error: Cannot award negative points (${pointsToAward}) to user ${userId} for "${reason}"`);
        return;
      }

      if (pointsToAward > 10000) {
        console.warn(`Gamification Warning: Large point award (${pointsToAward}) to user ${userId} for "${reason}" - this might be a bug`);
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
      
      console.log(`Gamification: Successfully awarded ${pointsToAward} points to user ${userId} for "${reason}"`);
    } catch (error) {
      console.error(`Gamification Error: Failed to award points for "${reason}" to user ${userId}:`, error);
      // Don't throw error to prevent breaking the main flow
    }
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

    // Campaign achievements
    if (reason === "APPLICATION_SUBMITTED") {
      const applicationCount = await this.getUserApplicationCount(userId);
      if (applicationCount === 1) {
        achievementsToCheck.push("first_application");
      } else if (applicationCount === 5) {
        achievementsToCheck.push("serial_applicant");
      }
    }

    if (reason === "CAMPAIGN_ACCEPTED") {
      const acceptedCount = await this.getUserAcceptedCampaignCount(userId);
      if (acceptedCount === 1) {
        achievementsToCheck.push("campaign_commitment");
      }
    }

    if (reason === "CAMPAIGN_COMPLETED") {
      const completedCount = await this.getUserCompletedCampaignCount(userId);
      if (completedCount === 1) {
        achievementsToCheck.push("campaign_finisher");
      }
    }

    // Helpful vote achievements
    if (reason === "HELPFUL_VOTE_RECEIVED") {
      const totalHelpfulVotes = await storage.getUserTotalHelpfulVotes(userId);
      
      if (totalHelpfulVotes === 1) {
        achievementsToCheck.push("first_helpful_vote");
      } else if (totalHelpfulVotes === 10) {
        achievementsToCheck.push("trusted_reviewer");
      } else if (totalHelpfulVotes === 50) {
        achievementsToCheck.push("community_favorite");
      } else if (totalHelpfulVotes === 100) {
        achievementsToCheck.push("helpful_mentor");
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

    // Award achievement points
    if (achievement.points && achievement.points > 0) {
      await this.awardPoints(userId, "ACHIEVEMENT_EARNED", achievement.id, "achievement", achievement.points);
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
        await db.insert(achievements).values({
          key: achievementDef.key,
          name: achievementDef.name,
          description: achievementDef.description,
          icon: achievementDef.key, // Use key as icon identifier
          color: achievementDef.color,
          points: achievementDef.points,
          category: achievementDef.category,
        });
      }
    }
  }

  // Award helpful vote points to review authors
  async awardHelpfulVotePoints(voteId: string, reviewId: string): Promise<void> {
    try {
      // Get review author ID
      const authorId = await storage.getReviewAuthor(reviewId);
      
      // Award basic helpful vote points using voteId as reference to prevent duplicates
      await this.awardPoints(
        authorId, 
        "HELPFUL_VOTE_RECEIVED", 
        voteId, 
        "helpful_vote"
      );
      
      // Check and award milestone bonuses
      await this.checkHelpfulVoteMilestones(authorId);
      
      // Safety measure: Ensure achievement triggers are checked
      await this.checkAchievements(authorId, "HELPFUL_VOTE_RECEIVED", voteId, "vote");
      
    } catch (error) {
      console.error('Failed to award helpful vote points:', error);
    }
  }

  // Check and award milestone bonuses for helpful votes
  async checkHelpfulVoteMilestones(userId: string): Promise<void> {
    const totalHelpfulVotes = await storage.getUserTotalHelpfulVotes(userId);
    
    // Check milestone achievements
    if (totalHelpfulVotes === 5) {
      await this.awardPoints(userId, "HELPFUL_VOTE_MILESTONE_5", undefined, "helpful_milestone");
    } else if (totalHelpfulVotes === 10) {
      await this.awardPoints(userId, "HELPFUL_VOTE_MILESTONE_10", undefined, "helpful_milestone");
    } else if (totalHelpfulVotes === 25) {
      await this.awardPoints(userId, "HELPFUL_VOTE_MILESTONE_25", undefined, "helpful_milestone");
    } else if (totalHelpfulVotes === 50) {
      await this.awardPoints(userId, "HELPFUL_VOTE_MILESTONE_50", undefined, "helpful_milestone");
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

  private async getUserApplicationCount(userId: string): Promise<number> {
    const assignments = await storage.getUserCampaignAssignments(userId);
    return assignments.length;
  }

  private async getUserAcceptedCampaignCount(userId: string): Promise<number> {
    const assignments = await storage.getUserCampaignAssignments(userId);
    return assignments.filter(a => a.status === 'accepted' || a.status === 'shipping_confirmed' || a.status === 'review_submitted' || a.status === 'completed').length;
  }

  private async getUserCompletedCampaignCount(userId: string): Promise<number> {
    const assignments = await storage.getUserCampaignAssignments(userId);
    return assignments.filter(a => a.status === 'completed').length;
  }

  private getNextTier(currentTier: string): string | null {
    const tiers = ["bronze", "silver", "gold", "platinum", "diamond"];
    const currentIndex = tiers.indexOf(currentTier);
    return currentIndex < tiers.length - 1 ? tiers[currentIndex + 1] : null;
  }

  // Validate user points integrity
  async validateUserPointsIntegrity(userId: string): Promise<{
    isValid: boolean;
    calculatedTotal: number;
    storedTotal: number;
    discrepancy: number;
    issues: string[];
  }> {
    const issues: string[] = [];
    
    // Get all transactions for the user
    const transactions = await db
      .select()
      .from(pointTransactions)
      .where(eq(pointTransactions.userId, userId))
      .orderBy(pointTransactions.createdAt);

    // Calculate total from transactions
    const calculatedTotal = transactions.reduce((sum, tx) => sum + (tx.points || 0), 0);

    // Get stored total
    const [userPointsRecord] = await db
      .select()
      .from(userPoints)
      .where(eq(userPoints.userId, userId));

    const storedTotal = userPointsRecord?.totalPoints || 0;
    const discrepancy = Math.abs(calculatedTotal - storedTotal);

    // Check for duplicate transactions
    const duplicateCheck = new Map<string, number>();
    for (const tx of transactions) {
      const key = `${tx.reason}-${tx.referenceId || 'no-ref'}-${tx.referenceType || 'no-type'}`;
      duplicateCheck.set(key, (duplicateCheck.get(key) || 0) + 1);
    }

    for (const [key, count] of Array.from(duplicateCheck.entries())) {
      if (count > 1) {
        const [reason, refId, refType] = key.split('-');
        if (['APPLICATION_SUBMITTED', 'CAMPAIGN_ACCEPTED', 'SHIPPING_CONFIRMED', 'CAMPAIGN_COMPLETED', 'REVIEW_SUBMITTED', 'ACHIEVEMENT_EARNED'].includes(reason)) {
          issues.push(`Potential duplicate transactions for ${reason} (ref: ${refId}, type: ${refType}) - count: ${count}`);
        }
        // Helpful vote related duplicate checks
        if (['HELPFUL_VOTE_RECEIVED', 'HELPFUL_VOTE_MILESTONE_5', 'HELPFUL_VOTE_MILESTONE_10', 'HELPFUL_VOTE_MILESTONE_25', 'HELPFUL_VOTE_MILESTONE_50'].includes(reason)) {
          issues.push(`Potential duplicate helpful vote transactions for ${reason} (ref: ${refId}) - count: ${count}`);
        }
      }
    }

    const isValid = discrepancy === 0 && issues.length === 0;

    return {
      isValid,
      calculatedTotal,
      storedTotal,
      discrepancy,
      issues
    };
  }
}

export const gamificationService = new GamificationService();