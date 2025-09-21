import { 
  type User, 
  type Campaign, 
  type CrewRecommendationScore, 
  type CampaignRecommendationRequest 
} from "@shared/schema";
import { getStorage } from "./storageFactory";

const storage = getStorage();

/**
 * AI Crew Recommendation Service
 * 
 * Implements a 3-tier weighted scoring system for campaign crew recommendations:
 * 1. Pre-qualification Filter (Profile Match)
 * 2. Trust Factors Scoring (Completion Rate, Tier, Account Status)  
 * 3. Loyalty Factors Scoring (Brand Satisfaction, Review Quality)
 */
export class AIRecommendationService {
  
  /**
   * Get AI-powered crew recommendations for a campaign
   */
  async getCampaignRecommendations(request: CampaignRecommendationRequest): Promise<CrewRecommendationScore[]> {
    const { campaignId, limit = 20, filters = {} } = request;
    
    // Get campaign details for targeting conditions
    const campaign = await storage.getCampaign(campaignId);
    if (!campaign) {
      throw new Error(`Campaign not found: ${campaignId}`);
    }

    // Get all eligible crew members
    const allCrew = await storage.getCrewMembers();
    
    // Apply recommendations and scoring
    const recommendations: CrewRecommendationScore[] = [];
    
    for (const crewMember of allCrew) {
      // Skip if excluded by filters
      if (filters.excludeRecentParticipants) {
        const recentParticipation = await this.hasRecentParticipation(crewMember.id, campaignId);
        if (recentParticipation) continue;
      }

      // Calculate recommendation score
      const score = await this.calculateCrewScore(crewMember, campaign);
      
      // Apply minimum score filter
      if (filters.minScore && score.totalScore < filters.minScore) continue;
      
      // Apply profile match requirement
      if (filters.requireProfileMatch && !score.scoreBreakdown.profileMatch) continue;
      
      recommendations.push(score);
    }
    
    // Sort by total score (highest first) and limit results
    return recommendations
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, limit);
  }

  /**
   * Calculate comprehensive crew recommendation score
   */
  private async calculateCrewScore(user: User, campaign: Campaign): Promise<CrewRecommendationScore> {
    const reasons: Array<{ category: 'profile' | 'trust' | 'loyalty', reason: string, points: number }> = [];
    
    // Tier 1: Pre-qualification Filter (Profile Match)
    const profileResult = await this.calculateProfileScore(user, campaign, reasons);
    
    // Tier 2: Trust Factors Scoring
    const trustResult = await this.calculateTrustScore(user, reasons);
    
    // Tier 3: Loyalty Factors Scoring  
    const loyaltyResult = await this.calculateLoyaltyScore(user, campaign, reasons);
    
    const totalScore = profileResult.score + trustResult.score + loyaltyResult.score;
    
    return {
      userId: user.id,
      profileScore: profileResult.score,
      trustScore: trustResult.score,
      loyaltyScore: loyaltyResult.score,
      totalScore,
      scoreBreakdown: {
        profileMatch: profileResult.match,
        completionRate: trustResult.completionRate,
        crewTier: trustResult.tier,
        accountStatus: user.accountStatus || 'active',
        pastBrandSatisfaction: loyaltyResult.brandSatisfaction,
        reviewQuality: loyaltyResult.reviewQuality,
      },
      reasons
    };
  }

  /**
   * Tier 1: Pre-qualification Filter
   * Ensures campaign targeting conditions match user profile
   */
  private async calculateProfileScore(
    user: User, 
    campaign: Campaign, 
    reasons: Array<{ category: 'profile' | 'trust' | 'loyalty', reason: string, points: number }>
  ): Promise<{ score: number, match: boolean }> {
    
    const targetingConditions = campaign.targetingConditions as any;
    if (!targetingConditions) {
      // No specific targeting conditions - profile match by default
      reasons.push({
        category: 'profile',
        reason: 'No specific targeting requirements',
        points: 50
      });
      return { score: 50, match: true };
    }

    let matches = true;
    let score = 0;

    // Check skin type match
    if (targetingConditions.skinTypes && targetingConditions.skinTypes.length > 0) {
      if (user.skinType && targetingConditions.skinTypes.includes(user.skinType)) {
        score += 20;
        reasons.push({
          category: 'profile',
          reason: `Skin type match: ${user.skinType}`,
          points: 20
        });
      } else {
        matches = false;
      }
    }

    // Check skin concerns match
    if (targetingConditions.skinConcerns && targetingConditions.skinConcerns.length > 0) {
      const userConcerns = user.skinConcerns || [];
      const matchingConcerns = userConcerns.filter(concern => 
        targetingConditions.skinConcerns.includes(concern)
      );
      
      if (matchingConcerns.length > 0) {
        const concernScore = Math.min(15, matchingConcerns.length * 5);
        score += concernScore;
        reasons.push({
          category: 'profile',
          reason: `Skin concerns match: ${matchingConcerns.join(', ')}`,
          points: concernScore
        });
      } else if (targetingConditions.skinConcerns.length > 0) {
        matches = false;
      }
    }

    // Check location match
    if (targetingConditions.locations && targetingConditions.locations.length > 0) {
      const locationMatch = targetingConditions.locations.some((location: any) => {
        if (location.country !== user.country) return false;
        if (location.states && location.states.length > 0 && !location.states.includes(user.state)) return false;
        if (location.cities && location.cities.length > 0 && !location.cities.includes(user.city)) return false;
        return true;
      });
      
      if (locationMatch) {
        score += 15;
        reasons.push({
          category: 'profile',
          reason: `Location match: ${user.country}, ${user.state}`,
          points: 15
        });
      } else {
        matches = false;
      }
    }

    if (!matches) {
      return { score: 0, match: false };
    }

    return { score: Math.max(score, 50), match: true };
  }

  /**
   * Tier 2: Trust Factors Scoring
   * Evaluates crew reliability and engagement
   */
  private async calculateTrustScore(
    user: User, 
    reasons: Array<{ category: 'profile' | 'trust' | 'loyalty', reason: string, points: number }>
  ): Promise<{ score: number, completionRate?: number, tier?: string }> {
    
    let score = 0;
    let completionRate: number | undefined;
    let tier: string | undefined;

    // Calculate completion rate
    const participationHistory = await storage.getUserParticipationHistory(user.id);
    if (participationHistory.length > 0) {
      const completedCount = participationHistory.length; // All entries in history are completed
      const totalAssignments = await this.getTotalUserAssignments(user.id);
      
      if (totalAssignments > 0) {
        completionRate = (completedCount / totalAssignments) * 100;
        
        if (completionRate >= 95) {
          score += 20;
          reasons.push({
            category: 'trust',
            reason: `Excellent completion rate: ${completionRate.toFixed(1)}%`,
            points: 20
          });
        } else if (completionRate >= 85) {
          score += 15;
          reasons.push({
            category: 'trust',
            reason: `Good completion rate: ${completionRate.toFixed(1)}%`,
            points: 15
          });
        } else if (completionRate >= 70) {
          score += 10;
          reasons.push({
            category: 'trust',
            reason: `Fair completion rate: ${completionRate.toFixed(1)}%`,
            points: 10
          });
        }
      }
    }

    // Crew tier scoring (based on user points)
    const userPoints = await storage.getUserTotalHelpfulVotes(user.id);
    if (userPoints >= 1000) {
      tier = 'Diamond';
      score += 25;
      reasons.push({
        category: 'trust',
        reason: 'Diamond tier crew member',
        points: 25
      });
    } else if (userPoints >= 500) {
      tier = 'Platinum';
      score += 20;
      reasons.push({
        category: 'trust',
        reason: 'Platinum tier crew member',
        points: 20
      });
    } else if (userPoints >= 200) {
      tier = 'Gold';
      score += 15;
      reasons.push({
        category: 'trust',
        reason: 'Gold tier crew member',
        points: 15
      });
    } else if (userPoints >= 50) {
      tier = 'Silver';
      score += 10;
      reasons.push({
        category: 'trust',
        reason: 'Silver tier crew member',
        points: 10
      });
    } else {
      tier = 'Bronze';
      score += 5;
      reasons.push({
        category: 'trust',
        reason: 'Bronze tier crew member',
        points: 5
      });
    }

    // Account status check
    const accountStatus = user.accountStatus || 'active';
    if (accountStatus === 'active') {
      score += 10;
      reasons.push({
        category: 'trust',
        reason: 'Active account status',
        points: 10
      });
    } else if (accountStatus === 'suspended' || accountStatus === 'restricted') {
      // Heavily penalize problematic accounts
      score = Math.max(0, score - 50);
      reasons.push({
        category: 'trust',
        reason: `Account status penalty: ${accountStatus}`,
        points: -50
      });
    }

    return { score, completionRate, tier };
  }

  /**
   * Tier 3: Loyalty Factors Scoring
   * Evaluates brand affinity and review quality
   */
  private async calculateLoyaltyScore(
    user: User, 
    campaign: Campaign, 
    reasons: Array<{ category: 'profile' | 'trust' | 'loyalty', reason: string, points: number }>
  ): Promise<{ score: number, brandSatisfaction?: number, reviewQuality?: number }> {
    
    let score = 0;
    let brandSatisfaction: number | undefined;
    let reviewQuality: number | undefined;

    // Past brand satisfaction
    const participationHistory = await storage.getUserParticipationHistory(user.id);
    const brandHistory = participationHistory.filter(p => p.brandId === campaign.brandId);
    
    if (brandHistory.length > 0) {
      const satisfactionScores = brandHistory
        .filter(p => p.satisfactionScore !== null && p.satisfactionScore !== undefined)
        .map(p => p.satisfactionScore!);
      
      if (satisfactionScores.length > 0) {
        brandSatisfaction = satisfactionScores.reduce((sum, score) => sum + score, 0) / satisfactionScores.length;
        
        if (brandSatisfaction >= 4) {
          score += 30;
          reasons.push({
            category: 'loyalty',
            reason: `High brand satisfaction: ${brandSatisfaction.toFixed(1)}/5 (${brandHistory.length} campaigns)`,
            points: 30
          });
        } else if (brandSatisfaction >= 3) {
          score += 15;
          reasons.push({
            category: 'loyalty',
            reason: `Good brand satisfaction: ${brandSatisfaction.toFixed(1)}/5`,
            points: 15
          });
        }
      }
    }

    // Review quality scoring based on helpful votes
    const totalHelpfulVotes = await storage.getUserTotalHelpfulVotes(user.id);
    if (totalHelpfulVotes > 0) {
      if (totalHelpfulVotes >= 20) {
        reviewQuality = 5;
        score += 20;
        reasons.push({
          category: 'loyalty',
          reason: `High-quality reviews: ${totalHelpfulVotes} helpful votes`,
          points: 20
        });
      } else if (totalHelpfulVotes >= 10) {
        reviewQuality = 4;
        score += 15;
        reasons.push({
          category: 'loyalty',
          reason: `Good review quality: ${totalHelpfulVotes} helpful votes`,
          points: 15
        });
      } else if (totalHelpfulVotes >= 5) {
        reviewQuality = 3;
        score += 10;
        reasons.push({
          category: 'loyalty',
          reason: `Decent review quality: ${totalHelpfulVotes} helpful votes`,
          points: 10
        });
      }
    }

    return { score, brandSatisfaction, reviewQuality };
  }

  /**
   * Check if user has recent participation that should exclude them
   */
  private async hasRecentParticipation(userId: string, campaignId: string): Promise<boolean> {
    try {
      return await storage.checkUserCampaignParticipation(userId, campaignId);
    } catch (error) {
      // If we can't check, err on the side of caution
      return false;
    }
  }

  /**
   * Get total number of assignments for completion rate calculation
   */
  private async getTotalUserAssignments(userId: string): Promise<number> {
    try {
      // This would need to be implemented in storage
      // For now, estimate based on participation history + some buffer
      const participationHistory = await storage.getUserParticipationHistory(userId);
      return Math.max(participationHistory.length, 1); // Avoid division by zero
    } catch (error) {
      return 1;
    }
  }
}

export const aiRecommendationService = new AIRecommendationService();