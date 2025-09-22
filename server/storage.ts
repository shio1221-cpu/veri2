import {
  users,
  brands,
  products,
  campaigns,
  campaignAssignments,
  campaignInvitations,
  reviews,
  reviewVotes,
  participationHistory,
  communityPosts,
  communityComments,
  communityPostLikes,
  communityCommentLikes,
  qrCodes,
  qrCodeUsage,
  userPoints,
  pointTransactions,
  skinQuizzes,
  skinQuizQuestions,
  skinQuizResponses,
  skinQuizResults,
  type User,
  type UpsertUser,
  type Brand,
  type InsertBrand,
  type Product,
  type Campaign,
  type CampaignAssignment,
  type CampaignInvitation,
  type InsertCampaignInvitation,
  type Review,
  type ReviewVote,
  type InsertReviewVote,
  type ParticipationHistory,
  type InsertParticipationHistory,
  type ProfileSetup,
  type ShippingAddress,
  type ReviewSubmission,
  type CommunityPost,
  type CommunityComment,
  type InsertCommunityPost,
  type InsertCommunityComment,
  type CampaignFilters,
  type QRCode,
  type QRCodeUsage,
  type InsertQRCode,
  type InsertQRCodeUsage,
  type QRCodeConsumeResponse,
  type SkinQuiz,
  type SkinQuizQuestion,
  type SkinQuizResponse,
  type SkinQuizResult,
  QR_CODE_ERROR_CODES,
  checkCampaignEligibility,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, sql, desc, gte, lte, like, inArray, isNull, isNotNull, avg, count, sum } from "drizzle-orm";
import { gamificationService } from "./gamificationService";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, userData: Partial<User>): Promise<User>;

  // Profile operations
  updateUserProfile(userId: string, profile: ProfileSetup): Promise<User>;
  
  // Brand operations
  createBrand(brand: Omit<Brand, 'id' | 'createdAt' | 'updatedAt'>): Promise<Brand>;
  getBrands(): Promise<Brand[]>;
  getBrand(id: string): Promise<Brand | undefined>;
  getBrandByName(name: string): Promise<Brand | undefined>;
  updateBrand(id: string, brand: Partial<Brand>): Promise<Brand>;
  deleteBrand(id: string): Promise<void>;
  
  // Product operations
  createProduct(product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product>;
  getProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  updateProduct(id: string, product: Partial<Product>): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  checkProductDependencies(id: string): Promise<{ canDelete: boolean; dependencies: string[] }>;
  
  // Campaign operations
  createCampaign(campaign: Omit<Campaign, 'id' | 'createdAt' | 'updatedAt'>): Promise<Campaign>;
  getCampaigns(): Promise<Campaign[]>;
  getCampaign(id: string): Promise<Campaign | undefined>;
  updateCampaign(id: string, campaign: Partial<Campaign>): Promise<Campaign>;
  deleteCampaign(id: string): Promise<void>;
  checkCampaignDependencies(id: string): Promise<{ canDelete: boolean; dependencies: string[] }>;
  
  // IHG-inspired campaign discovery and application methods
  listCampaigns(filters?: CampaignFilters): Promise<any[]>;
  applyToCampaign(campaignId: string, userId: string): Promise<CampaignAssignment>;
  listBrands(): Promise<string[]>;
  
  // Campaign assignment operations
  createCampaignAssignment(assignment: Omit<CampaignAssignment, 'id' | 'createdAt' | 'updatedAt'>): Promise<CampaignAssignment>;
  getCampaignAssignments(): Promise<CampaignAssignment[]>;
  getUserCampaignAssignments(userId: string): Promise<CampaignAssignment[]>;
  getCampaignAssignment(id: string): Promise<CampaignAssignment | undefined>;
  verifyAssignmentOwnership(assignmentId: string, userId: string): Promise<boolean>;
  updateCampaignAssignmentStatus(id: string, status: string, additionalData?: any): Promise<CampaignAssignment>;
  updateShippingAddress(assignmentId: string, address: ShippingAddress): Promise<CampaignAssignment>;
  
  // Campaign invitation operations
  createCampaignInvitation(invitation: InsertCampaignInvitation): Promise<CampaignInvitation>;
  getCampaignInvitation(invitationId: string): Promise<CampaignInvitation | undefined>;
  getCampaignInvitations(campaignId: string): Promise<CampaignInvitation[]>;
  getCampaignInvitationWithCampaign(invitationId: string): Promise<(CampaignInvitation & { campaign?: Campaign & { product?: Product } }) | undefined>;
  updateInvitationStatus(invitationId: string, status: string, userId?: string): Promise<CampaignInvitation>;
  acceptCampaignInvitation(invitationId: string, userId: string): Promise<{ success: boolean; assignmentId?: string; error?: string }>;
  
  // Review operations
  createReview(review: Omit<Review, 'id' | 'createdAt' | 'updatedAt'>): Promise<Review>;
  getReviews(): Promise<Review[]>;
  getReviewsByProduct(productId: string): Promise<Review[]>;
  getReviewById(reviewId: string): Promise<Review | null>;
  getReviewsWithVotes(limit?: number): Promise<any[]>;
  
  // Review vote operations
  createReviewVote(vote: Omit<ReviewVote, 'id' | 'createdAt'>): Promise<ReviewVote | null>;
  deleteReviewVote(reviewId: string, userId: string): Promise<void>;
  getReviewVote(reviewId: string, userId: string): Promise<ReviewVote | null>;
  updateReviewHelpfulCount(reviewId: string, increment: number): Promise<void>;

  // Participation History operations
  createParticipationHistoryRecord(assignmentId: string, reviewId?: string): Promise<void>;
  getUserParticipationHistory(userId: string): Promise<ParticipationHistory[]>;
  checkUserCampaignParticipation(userId: string, campaignId: string): Promise<boolean>;

  // Brand-based Recommendation operations
  getBrandBasedRecommendations(userId: string, limit?: number): Promise<Campaign[]>;
  getUserSatisfiedBrands(userId: string): Promise<string[]>;
  getAIRecommendations(userId: string, limit?: number): Promise<{ recommendations: (Campaign & { aiScore: number; scoreReasons: Array<{ reason: string; points: number; }>; })[]; totalCampaigns: number; }>;
  
  // Helpful vote statistics (for gamification)
  getUserTotalHelpfulVotes(userId: string): Promise<number>;
  getReviewAuthor(reviewId: string): Promise<string>;
  
  // Admin operations
  getCrewMembers(filters?: { country?: string; skinType?: string }): Promise<User[]>;
  getSubmissionResults(): Promise<Review[]>;
  getCampaignMetrics(): Promise<any>;
  getAdminCampaigns(filters?: any): Promise<any>;
  
  // Admin assignment operations
  getAdminCampaignAssignments(filters?: { 
    status?: string; 
    campaignId?: string; 
    userId?: string; 
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<any>;
  markAssignmentAsShipped(assignmentId: string, adminUserId: string): Promise<CampaignAssignment>;
  
  // Admin management operations
  getAdminUsers(): Promise<User[]>;
  grantAdminPermission(userId: string): Promise<User>;
  revokeAdminPermission(userId: string): Promise<User>;
  searchUsers(query: string): Promise<User[]>;
  
  // User moderation operations
  updateUserRole(userId: string, isAdmin: boolean): Promise<User>;
  banUser(userId: string, reason?: string): Promise<User>;
  unbanUser(userId: string): Promise<User>;

  // Campaign invitation operations
  createCampaignInvitation(invitation: InsertCampaignInvitation): Promise<CampaignInvitation>;
  getCampaignInvitations(campaignId: string): Promise<CampaignInvitation[]>;
  getCampaignInvitationByLink(uniqueLink: string): Promise<CampaignInvitation | undefined>;
  updateCampaignInvitationStatus(invitationId: string, status: string, statusData?: any): Promise<CampaignInvitation>;

  // Community operations
  getCommunityPosts(filters?: { category?: string }, userId?: string): Promise<any[]>;
  createCommunityPost(post: InsertCommunityPost): Promise<CommunityPost>;
  getCommunityComments(postId: string, userId?: string): Promise<any[]>;
  createCommunityComment(comment: InsertCommunityComment): Promise<CommunityComment>;
  toggleCommunityPostLike(postId: string, userId: string): Promise<{ liked: boolean; likesCount: number }>;
  toggleCommunityCommentLike(commentId: string, userId: string): Promise<{ liked: boolean; likesCount: number }>;
  getCommunityPostOwner(postId: string): Promise<string | undefined>;
  getCommunityCommentOwner(commentId: string): Promise<string | undefined>;

  // QR Code operations
  createQRCode(qrCode: InsertQRCode): Promise<QRCode>;
  getQRCodes(): Promise<QRCode[]>;
  getQRCodeByCode(code: string): Promise<QRCode | undefined>;
  getQRCode(id: string): Promise<QRCode | undefined>;
  updateQRCodeUsage(qrCodeId: string, increment?: number): Promise<QRCode>;
  deactivateQRCode(id: string): Promise<QRCode>;
  
  // QR Code usage tracking
  createQRCodeUsage(usage: InsertQRCodeUsage): Promise<QRCodeUsage>;
  getQRCodeUsage(qrCodeId: string): Promise<QRCodeUsage[]>;
  markQRCodeUsageAsRegistered(usageId: string, userId: string): Promise<QRCodeUsage>;
  
  // QR Code validation (deprecated - use consumeQRCode instead)
  validateQRCode(code: string): Promise<{ valid: boolean; qrCode?: QRCode; reason?: string }>;
  
  // Atomic QR Code consume (validation + increment + usage tracking in single transaction)
  consumeQRCode(
    code: string, 
    userAgent?: string, 
    ipAddress?: string, 
    userId?: string
  ): Promise<QRCodeConsumeResponse>;
  
  // Reports operations
  getReportsData(type: 'campaigns' | 'crew' | 'reviews' | 'shipping', filters?: any): Promise<any[]>;
  getCampaignReportsData(filters?: { dateFrom?: string; dateTo?: string; campaignId?: string; status?: string }): Promise<any[]>;
  getCrewReportsData(filters?: { dateFrom?: string; dateTo?: string; country?: string; skinType?: string }): Promise<any[]>;
  getReviewsReportsData(filters?: { dateFrom?: string; dateTo?: string; campaignId?: string; productId?: string }): Promise<any[]>;
  getShippingReportsData(filters?: { dateFrom?: string; dateTo?: string; status?: string; country?: string }): Promise<any[]>;
  getReportsMetrics(): Promise<{
    totalCampaigns: number;
    activeCampaigns: number;
    totalCrewMembers: number;
    activeCrewMembers: number;
    totalReviews: number;
    avgRating: number;
    completionRate: number;
    pendingShipments: number;
  }>;

  // Chart data operations
  getUserGrowthChart(startDate?: string, endDate?: string): Promise<{ date: string; count: number }[]>;
  getCampaignStatusChart(startDate?: string, endDate?: string): Promise<{ status: string; count: number; label: string }[]>;
  getReviewSubmissionsChart(startDate?: string, endDate?: string): Promise<{ date: string; count: number }[]>;
  getRatingDistributionChart(startDate?: string, endDate?: string): Promise<{ rating: string; count: number }[]>;
  getCampaignCreationChart(startDate?: string, endDate?: string): Promise<{ month: string; count: number }[]>;

  // Advanced metrics operations
  getTimeSeriesMetrics(startDate: Date, endDate: Date, interval: 'day' | 'week' | 'month'): Promise<{
    date: string;
    userCount: number;
    reviewCount: number;
    voteCount: number;
    campaignCount: number;
    applicationCount: number;
  }[]>;
  getUserTierDistribution(): Promise<{
    tier: string;
    count: number;
    percentage: number;
  }[]>;
  getTopReviews(limit: number): Promise<{
    reviewId: string;
    userId: string;
    userName: string;
    productName: string;
    helpfulVotes: number;
    rating: number;
    createdAt: string;
    reviewText: string;
  }[]>;
  getInfluentialCrew(limit: number): Promise<{
    userId: string;
    userName: string;
    tier: string;
    verryPoints: number;
    totalReviews: number;
    totalHelpfulVotes: number;
    averageRating: number;
    influenceScore: number;
  }[]>;
  getCampaignPerformance(startDate?: Date, endDate?: Date): Promise<{
    campaignId: string;
    campaignName: string;
    status: string;
    applicationsCount: number;
    reviewsCount: number;
    averageRating: number;
    completionRate: number;
  }[]>;
  getDashboardSummary(): Promise<{
    totalUsers: number;
    totalReviews: number;
    totalVotes: number;
    activeCampaigns: number;
    pendingApplications: number;
    recentActivity: {
      type: string;
      timestamp: string;
      description: string;
    }[];
    trends: {
      usersGrowth: number;
      reviewsGrowth: number;
      votesGrowth: number;
    };
  }>;

  // Skin Quiz operations
  getActiveSkinQuiz(): Promise<SkinQuiz | undefined>;
  getSkinQuizQuestions(quizId: string): Promise<SkinQuizQuestion[]>;
  getUserSkinQuizStatus(userId: string, quizId: string): Promise<{ hasCompleted: boolean; lastResponse?: SkinQuizResult }>;
  saveSkinQuizResponses(responses: Omit<SkinQuizResponse, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<SkinQuizResponse[]>;
  generateSkinQuizResult(userId: string, quizId: string, responses: SkinQuizResponse[]): Promise<SkinQuizResult>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUser(id: string, userData: Partial<User>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        ...userData,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async updateUserProfile(userId: string, profile: ProfileSetup): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        ...profile,
        profileCompleted: true,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Brand operations
  async createBrand(brand: Omit<Brand, 'id' | 'createdAt' | 'updatedAt'>): Promise<Brand> {
    const [newBrand] = await db.insert(brands).values(brand).returning();
    return newBrand;
  }

  async getBrands(): Promise<Brand[]> {
    return await db.select().from(brands).where(eq(brands.isActive, true));
  }

  async getBrand(id: string): Promise<Brand | undefined> {
    const [brand] = await db.select().from(brands).where(eq(brands.id, id));
    return brand;
  }

  async getBrandByName(name: string): Promise<Brand | undefined> {
    const [brand] = await db.select().from(brands).where(eq(brands.name, name));
    return brand;
  }

  async updateBrand(id: string, brand: Partial<Brand>): Promise<Brand> {
    const [updatedBrand] = await db
      .update(brands)
      .set({ ...brand, updatedAt: new Date() })
      .where(eq(brands.id, id))
      .returning();
    return updatedBrand;
  }

  async deleteBrand(id: string): Promise<void> {
    await db.update(brands).set({ isActive: false, updatedAt: new Date() }).where(eq(brands.id, id));
  }

  // Product operations
  async createProduct(product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async getProducts(): Promise<Product[]> {
    return await db.select().from(products);
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async updateProduct(id: string, product: Partial<Product>): Promise<Product> {
    const [updatedProduct] = await db
      .update(products)
      .set({ ...product, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    return updatedProduct;
  }

  async deleteProduct(id: string): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  }

  async checkProductDependencies(id: string): Promise<{ canDelete: boolean; dependencies: string[] }> {
    // Check if product is used in any campaigns
    const campaignsUsingProduct = await db
      .select({ id: campaigns.id, name: campaigns.name })
      .from(campaigns)
      .where(eq(campaigns.productId, id));

    const dependencies = campaignsUsingProduct.map(campaign => `Campaign: ${campaign.name}`);
    
    return {
      canDelete: dependencies.length === 0,
      dependencies
    };
  }

  // Campaign operations
  async createCampaign(campaign: Omit<Campaign, 'id' | 'createdAt' | 'updatedAt'>): Promise<Campaign> {
    const [newCampaign] = await db.insert(campaigns).values(campaign).returning();
    return newCampaign;
  }

  async getCampaigns(): Promise<Campaign[]> {
    return await db.select().from(campaigns);
  }

  async getCampaign(id: string): Promise<Campaign | undefined> {
    const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, id));
    return campaign;
  }

  async updateCampaign(id: string, campaign: Partial<Campaign>): Promise<Campaign> {
    const [updatedCampaign] = await db
      .update(campaigns)
      .set({ ...campaign, updatedAt: new Date() })
      .where(eq(campaigns.id, id))
      .returning();
    return updatedCampaign;
  }

  async deleteCampaign(id: string): Promise<void> {
    await db.delete(campaigns).where(eq(campaigns.id, id));
  }

  async checkCampaignDependencies(id: string): Promise<{ canDelete: boolean; dependencies: string[] }> {
    // Check if campaign has any assignments
    const assignmentsUsingCampaign = await db
      .select({ id: campaignAssignments.id, status: campaignAssignments.status })
      .from(campaignAssignments)
      .where(eq(campaignAssignments.campaignId, id));

    const dependencies = assignmentsUsingCampaign.map(assignment => `Assignment (${assignment.status}): ${assignment.id}`);
    
    return {
      canDelete: dependencies.length === 0,
      dependencies
    };
  }

  // IHG-inspired campaign discovery and application methods
  async listCampaigns(filters?: CampaignFilters): Promise<any[]> {
    const baseQuery = db
      .select({
        id: campaigns.id,
        name: campaigns.name,
        description: campaigns.description,
        brand: campaigns.brand,
        region: campaigns.region,
        perks: campaigns.perks,
        slotsTotal: campaigns.slotsTotal,
        slotsRemaining: campaigns.slotsRemaining,
        applicationStart: campaigns.applicationStart,
        applicationEnd: campaigns.applicationEnd,
        bannerImageUrl: campaigns.bannerImageUrl,
        status: campaigns.status,
        testingPeriodDays: campaigns.testingPeriodDays,
        createdAt: campaigns.createdAt,
        // Premium campaign eligibility fields with backward compatibility
        requiredTier: campaigns.requiredTier,
        requiredVerry: campaigns.requiredVerry,
        isPremium: campaigns.isPremium,
        product: {
          id: products.id,
          name: products.name,
          category: products.category,
          targetSkinTypes: products.targetSkinTypes,
          targetConcerns: products.targetConcerns,
          imageUrl: products.imageUrl,
        },
      })
      .from(campaigns)
      .leftJoin(products, eq(campaigns.productId, products.id))
      .orderBy(desc(campaigns.createdAt));

    const whereConditions: any[] = [];

    if (filters) {
      if (filters.brand) {
        whereConditions.push(eq(campaigns.brand, filters.brand));
      }
      if (filters.region) {
        whereConditions.push(eq(campaigns.region, filters.region));
      }
      if (filters.status) {
        whereConditions.push(eq(campaigns.status, filters.status));
      }
      if (filters.category) {
        whereConditions.push(eq(products.category, filters.category));
      }
      if (filters.skinType) {
        whereConditions.push(sql`${products.targetSkinTypes} && ARRAY[${filters.skinType}]`);
      }
    }

    if (whereConditions.length > 0) {
      return await baseQuery.where(and(...whereConditions));
    }

    return await baseQuery;
  }

  async applyToCampaign(campaignId: string, userId: string): Promise<CampaignAssignment> {
    // 🔒 STEP 1: Check if user has already completed this campaign (participation history)
    const hasParticipated = await this.checkUserCampaignParticipation(userId, campaignId);
    if (hasParticipated) {
      throw new Error("이미 참여하신 캠페인입니다."); // "You have already participated in this campaign."
    }

    // 🔒 STEP 2: Check if user already has an active assignment for this campaign
    const existingAssignment = await db
      .select()
      .from(campaignAssignments)
      .where(and(
        eq(campaignAssignments.campaignId, campaignId),
        eq(campaignAssignments.userId, userId)
      ));

    if (existingAssignment.length > 0) {
      throw new Error("이미 신청하신 캠페인입니다."); // "You have already applied to this campaign."
    }

    // Check if campaign has remaining slots
    const campaign = await this.getCampaign(campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    if ((campaign.slotsRemaining ?? 0) <= 0) {
      throw new Error("No remaining slots for this campaign");
    }

    // Check if application window is open
    const now = new Date();
    if (now < campaign.applicationStart || now > campaign.applicationEnd) {
      throw new Error("Application window is not open");
    }

    // Check premium campaign eligibility
    if (campaign.isPremium || campaign.requiredTier || (campaign.requiredVerry && campaign.requiredVerry > 0)) {
      try {
        // Get user's current gamification status
        const userStatus = await gamificationService.getUserGamificationStatus(userId);
        const userTier = userStatus.currentTier;
        const userPoints = userStatus.totalPoints;
        
        // Check eligibility using shared validation function
        const isEligible = checkCampaignEligibility(
          userTier,
          userPoints,
          campaign.requiredTier,
          campaign.requiredVerry || 0
        );
        
        if (!isEligible) {
          // Create detailed error message
          const errorDetails = {
            isPremium: Boolean(campaign.isPremium),
            requiredTier: campaign.requiredTier,
            requiredVerry: campaign.requiredVerry || 0,
            userTier,
            userPoints,
          };
          
          throw new Error(`Premium campaign eligibility not met: ${JSON.stringify(errorDetails)}`);
        }
      } catch (error) {
        // Re-throw eligibility errors as-is
        if (error instanceof Error && error.message.includes('Premium campaign eligibility not met')) {
          throw error;
        }
        
        // Handle other errors (like gamification service issues)
        throw new Error("Unable to verify campaign eligibility");
      }
    }

    // Create the assignment
    const [newAssignment] = await db
      .insert(campaignAssignments)
      .values({
        campaignId,
        userId,
        status: 'invited',
      })
      .returning();

    // Decrease remaining slots
    await db
      .update(campaigns)
      .set({
        slotsRemaining: sql`${campaigns.slotsRemaining} - 1`,
        updatedAt: new Date(),
      })
      .where(eq(campaigns.id, campaignId));

    return newAssignment;
  }

  async listBrands(): Promise<string[]> {
    const brandsList = await this.getBrands();
    return brandsList.map(brand => brand.name);
  }

  // Campaign assignment operations
  async createCampaignAssignment(assignment: Omit<CampaignAssignment, 'id' | 'createdAt' | 'updatedAt'>): Promise<CampaignAssignment> {
    const [newAssignment] = await db.insert(campaignAssignments).values(assignment).returning();
    return newAssignment;
  }

  async getCampaignAssignments(): Promise<CampaignAssignment[]> {
    return await db.select().from(campaignAssignments);
  }

  async getUserCampaignAssignments(userId: string): Promise<any[]> {
    const assignments = await db
      .select({
        id: campaignAssignments.id,
        campaignId: campaignAssignments.campaignId,
        userId: campaignAssignments.userId,
        status: campaignAssignments.status,
        shippingAddress: campaignAssignments.shippingAddress,
        assignedAt: campaignAssignments.assignedAt,
        acceptedAt: campaignAssignments.acceptedAt,
        shippingConfirmedAt: campaignAssignments.shippingConfirmedAt,
        reviewSubmittedAt: campaignAssignments.reviewSubmittedAt,
        completedAt: campaignAssignments.completedAt,
        createdAt: campaignAssignments.createdAt,
        updatedAt: campaignAssignments.updatedAt,
        campaign: {
          id: campaigns.id,
          name: campaigns.name,
          description: campaigns.description,
          brand: campaigns.brand,
          region: campaigns.region,
          perks: campaigns.perks,
          slotsTotal: campaigns.slotsTotal,
          slotsRemaining: campaigns.slotsRemaining,
          applicationStart: campaigns.applicationStart,
          applicationEnd: campaigns.applicationEnd,
          bannerImageUrl: campaigns.bannerImageUrl,
          status: campaigns.status,
          testingPeriodDays: campaigns.testingPeriodDays,
          createdAt: campaigns.createdAt,
          productId: products.id,
          productName: products.name,
          productCategory: products.category,
          productTargetSkinTypes: products.targetSkinTypes,
          productTargetConcerns: products.targetConcerns,
          productImageUrl: products.imageUrl
        }
      })
      .from(campaignAssignments)
      .leftJoin(campaigns, eq(campaignAssignments.campaignId, campaigns.id))
      .leftJoin(products, eq(campaigns.productId, products.id))
      .where(eq(campaignAssignments.userId, userId));
    
    return assignments;
  }

  async getCampaignAssignment(id: string): Promise<CampaignAssignment | undefined> {
    const [assignment] = await db.select().from(campaignAssignments).where(eq(campaignAssignments.id, id));
    return assignment;
  }

  async verifyAssignmentOwnership(assignmentId: string, userId: string): Promise<boolean> {
    const assignment = await this.getCampaignAssignment(assignmentId);
    return assignment?.userId === userId;
  }

  async updateCampaignAssignmentStatus(id: string, status: string, additionalData?: any): Promise<CampaignAssignment> {
    const updateData: any = { status, updatedAt: new Date() };
    
    if (status === 'accepted') {
      updateData.acceptedAt = new Date();
    } else if (status === 'shipping_confirmed') {
      updateData.shippingConfirmedAt = new Date();
    } else if (status === 'review_submitted') {
      updateData.reviewSubmittedAt = new Date();
    } else if (status === 'completed') {
      updateData.completedAt = new Date();
    }

    if (additionalData) {
      Object.assign(updateData, additionalData);
    }

    const [assignment] = await db
      .update(campaignAssignments)
      .set(updateData)
      .where(eq(campaignAssignments.id, id))
      .returning();
    return assignment;
  }

  async updateShippingAddress(assignmentId: string, address: ShippingAddress): Promise<CampaignAssignment> {
    const [assignment] = await db
      .update(campaignAssignments)
      .set({
        shippingAddress: address,
        status: 'shipping_confirmed',
        shippingConfirmedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(campaignAssignments.id, assignmentId))
      .returning();
    return assignment;
  }

  // Campaign invitation operations
  async createCampaignInvitation(invitation: InsertCampaignInvitation): Promise<CampaignInvitation> {
    // Generate unique invitation link
    const uniqueLink = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const [newInvitation] = await db
      .insert(campaignInvitations)
      .values({
        ...invitation,
        uniqueLink,
        status: 'pending',
        sentAt: new Date(),
      })
      .returning();
    
    return newInvitation;
  }

  async getCampaignInvitation(invitationId: string): Promise<CampaignInvitation | undefined> {
    const [invitation] = await db
      .select()
      .from(campaignInvitations)
      .where(eq(campaignInvitations.id, invitationId));
    
    return invitation;
  }

  async getCampaignInvitationWithCampaign(invitationId: string): Promise<(CampaignInvitation & { campaign?: Campaign & { product?: Product } }) | undefined> {
    const [result] = await db
      .select({
        // Invitation fields
        id: campaignInvitations.id,
        campaignId: campaignInvitations.campaignId,
        userId: campaignInvitations.userId,
        status: campaignInvitations.status,
        expiresAt: campaignInvitations.expiresAt,
        uniqueLink: campaignInvitations.uniqueLink,
        createdAt: campaignInvitations.createdAt,
        // Campaign fields
        campaign: {
          id: campaigns.id,
          name: campaigns.name,
          description: campaigns.description,
          productId: campaigns.productId,
          status: campaigns.status,
          region: campaigns.region,
          slotsTotal: campaigns.slotsTotal,
          slotsRemaining: campaigns.slotsRemaining,
          testingPeriodDays: campaigns.testingPeriodDays,
          perks: campaigns.perks,
          createdAt: campaigns.createdAt,
          updatedAt: campaigns.updatedAt,
          // Product fields nested in campaign
          product: products.id ? {
            id: products.id,
            name: products.name,
            description: products.description,
            category: products.category,
            targetSkinTypes: products.targetSkinTypes,
            brandId: products.brandId
          } : undefined
        }
      })
      .from(campaignInvitations)
      .leftJoin(campaigns, eq(campaignInvitations.campaignId, campaigns.id))
      .leftJoin(products, eq(campaigns.productId, products.id))
      .where(eq(campaignInvitations.id, invitationId));
    
    if (!result) return undefined;

    return {
      id: result.id,
      campaignId: result.campaignId,
      userId: result.userId,
      status: result.status,
      expiresAt: result.expiresAt,
      uniqueLink: result.uniqueLink,
      createdAt: result.createdAt,
      campaign: result.campaign
    };
  }

  async acceptCampaignInvitation(invitationId: string, userId: string): Promise<{ success: boolean; assignmentId?: string; error?: string }> {
    try {
      // Get invitation with campaign details
      const invitationWithCampaign = await this.getCampaignInvitationWithCampaign(invitationId);
      
      if (!invitationWithCampaign) {
        return { success: false, error: 'Invitation not found' };
      }

      if (!invitationWithCampaign.campaign) {
        return { success: false, error: 'Campaign not found' };
      }

      // Check if invitation is valid
      if (invitationWithCampaign.status !== 'pending') {
        return { success: false, error: 'Invitation already processed' };
      }

      // Check if invitation has expired
      if (invitationWithCampaign.expiresAt && new Date() > new Date(invitationWithCampaign.expiresAt)) {
        return { success: false, error: 'Invitation has expired' };
      }

      // Check if campaign is still active and has slots
      if (invitationWithCampaign.campaign.status !== 'active') {
        return { success: false, error: 'Campaign is no longer active' };
      }

      if (invitationWithCampaign.campaign.slotsRemaining <= 0) {
        return { success: false, error: 'Campaign is full' };
      }

      // Check if user is already assigned to this campaign
      const existingAssignment = await db
        .select()
        .from(campaignAssignments)
        .where(and(
          eq(campaignAssignments.campaignId, invitationWithCampaign.campaignId),
          eq(campaignAssignments.userId, userId)
        ));

      if (existingAssignment.length > 0) {
        return { success: false, error: 'User is already assigned to this campaign' };
      }

      // Begin transaction
      return await db.transaction(async (tx) => {
        // Update invitation status
        await tx
          .update(campaignInvitations)
          .set({ 
            status: 'accepted',
            userId: userId // Update userId if not set
          })
          .where(eq(campaignInvitations.id, invitationId));

        // Create campaign assignment
        const [newAssignment] = await tx
          .insert(campaignAssignments)
          .values({
            campaignId: invitationWithCampaign.campaignId,
            userId: userId,
            status: 'assigned',
            assignedAt: new Date()
          })
          .returning();

        // Update campaign slots
        await tx
          .update(campaigns)
          .set({ 
            slotsRemaining: sql`${campaigns.slotsRemaining} - 1`
          })
          .where(eq(campaigns.id, invitationWithCampaign.campaignId));

        return { success: true, assignmentId: newAssignment.id };
      });

    } catch (error) {
      return { success: false, error: 'Failed to accept invitation' };
    }
  }

  async getCampaignInvitations(campaignId: string): Promise<CampaignInvitation[]> {
    return await db
      .select()
      .from(campaignInvitations)
      .where(eq(campaignInvitations.campaignId, campaignId));
  }

  async getCampaignInvitationByLink(uniqueLink: string): Promise<CampaignInvitation | undefined> {
    const [invitation] = await db
      .select()
      .from(campaignInvitations)
      .where(eq(campaignInvitations.uniqueLink, uniqueLink));
    
    return invitation;
  }

  async updateCampaignInvitationStatus(invitationId: string, status: string, statusData?: any): Promise<CampaignInvitation> {
    const updateData: any = { 
      status, 
      updatedAt: new Date() 
    };
    
    // statusData가 있으면 추가 필드들 업데이트
    if (statusData) {
      Object.assign(updateData, statusData);
    }
    
    const [updatedInvitation] = await db
      .update(campaignInvitations)
      .set(updateData)
      .where(eq(campaignInvitations.id, invitationId))
      .returning();
    
    return updatedInvitation;
  }

  async updateInvitationStatus(invitationId: string, status: string, userId?: string): Promise<CampaignInvitation> {
    const updateData: any = { 
      status, 
      updatedAt: new Date() 
    };
    
    if (userId) {
      updateData.userId = userId;
    }
    
    if (status === 'accepted') {
      updateData.acceptedAt = new Date();
    }
    
    const [invitation] = await db
      .update(campaignInvitations)
      .set(updateData)
      .where(eq(campaignInvitations.id, invitationId))
      .returning();
    
    return invitation;
  }

  // Review operations
  async createReview(review: Omit<Review, 'id' | 'createdAt' | 'updatedAt'>): Promise<Review> {
    const [newReview] = await db.insert(reviews).values(review).returning();
    
    // Update campaign assignment status
    await this.updateCampaignAssignmentStatus(review.assignmentId, 'review_submitted');
    
    // Create participation history record when review is submitted (campaign completion)
    await this.createParticipationHistoryRecord(review.assignmentId, newReview.id);
    
    return newReview;
  }

  async getReviews(): Promise<Review[]> {
    return await db.select().from(reviews);
  }

  async getReviewsByProduct(productId: string): Promise<Review[]> {
    return await db.select().from(reviews).where(eq(reviews.productId, productId));
  }

  // Participation History Methods
  async createParticipationHistoryRecord(assignmentId: string, reviewId?: string): Promise<void> {
    try {
      // Get assignment details with campaign and product info
      const assignment = await db
        .select({
          id: campaignAssignments.id,
          userId: campaignAssignments.userId,
          campaignId: campaignAssignments.campaignId,
          status: campaignAssignments.status,
          reviewSubmittedAt: campaignAssignments.reviewSubmittedAt,
          completedAt: campaignAssignments.completedAt,
          campaignBrandId: campaigns.brandId,
          campaignProductId: campaigns.productId,
          productCategory: products.category,
          productName: products.name,
          reviewSatisfactionScore: reviewId ? reviews.satisfactionScore : sql`null`.as('reviewSatisfactionScore'),
        })
        .from(campaignAssignments)
        .leftJoin(campaigns, eq(campaignAssignments.campaignId, campaigns.id))
        .leftJoin(products, eq(campaigns.productId, products.id))
        .leftJoin(reviews, reviewId ? eq(reviews.id, reviewId) : sql`1=0`)
        .where(eq(campaignAssignments.id, assignmentId))
        .limit(1);

      if (!assignment || assignment.length === 0) {
        return; // Assignment not found, skip
      }

      const assignmentData = assignment[0];
      
      // Check if participation history already exists
      const existingHistory = await db
        .select()
        .from(participationHistory)
        .where(
          and(
            eq(participationHistory.userId, assignmentData.userId),
            eq(participationHistory.campaignId, assignmentData.campaignId)
          )
        )
        .limit(1);

      if (existingHistory.length > 0) {
        return; // Already recorded, skip to prevent duplicates
      }

      // Determine product type from name (simple heuristic)
      const productName = assignmentData.productName?.toLowerCase() || '';
      let productType = 'other';
      if (productName.includes('serum')) productType = 'serum';
      else if (productName.includes('cream') || productName.includes('moisturizer')) productType = 'cream';
      else if (productName.includes('cleanser') || productName.includes('cleansing')) productType = 'cleanser';
      else if (productName.includes('toner')) productType = 'toner';
      else if (productName.includes('essence')) productType = 'essence';
      else if (productName.includes('mask')) productType = 'mask';

      // Create participation history record
      await db.insert(participationHistory).values({
        userId: assignmentData.userId,
        campaignId: assignmentData.campaignId,
        brandId: assignmentData.campaignBrandId!,
        assignmentId: assignmentId,
        reviewId: reviewId || null,
        completedAt: new Date(),
        satisfactionScore: assignmentData.reviewSatisfactionScore || null,
        productCategory: assignmentData.productCategory || null,
        productType: productType,
      });

    } catch (error) {
      // Log error but don't throw to prevent breaking the main flow
    }
  }

  // Brand-based Recommendation Methods
  async getUserSatisfiedBrands(userId: string): Promise<string[]> {
    try {
      // Get brands from participation history where satisfactionScore >= 4
      const satisfiedBrands = await db
        .select({
          brandId: participationHistory.brandId,
        })
        .from(participationHistory)
        .where(and(
          eq(participationHistory.userId, userId),
          gte(participationHistory.satisfactionScore, 4)
        ))
        .groupBy(participationHistory.brandId);

      return satisfiedBrands.map(brand => brand.brandId).filter(id => id !== null) as string[];
    } catch (error) {
      console.error('Error getting user satisfied brands:', error);
      return [];
    }
  }

  async getBrandBasedRecommendations(userId: string, limit: number = 10): Promise<Campaign[]> {
    try {
      // Get brands the user was satisfied with (satisfaction score >= 4)
      const satisfiedBrandIds = await this.getUserSatisfiedBrands(userId);
      
      if (satisfiedBrandIds.length === 0) {
        return []; // No satisfied brands, no recommendations
      }

      // Get campaigns from those satisfied brands that:
      // 1. User hasn't participated in yet (not in participationHistory)
      // 2. User hasn't applied to yet (not in campaignAssignments)
      // 3. Are currently active
      const recommendations = await db
        .select({
          id: campaigns.id,
          brandId: campaigns.brandId,
          productId: campaigns.productId,
          title: campaigns.title,
          description: campaigns.description,
          applicationStart: campaigns.applicationStart,
          applicationEnd: campaigns.applicationEnd,
          testingPeriodStart: campaigns.testingPeriodStart,
          testingPeriodEnd: campaigns.testingPeriodEnd,
          slotsTotal: campaigns.slotsTotal,
          slotsRemaining: campaigns.slotsRemaining,
          isPremium: campaigns.isPremium,
          requiredTier: campaigns.requiredTier,
          requiredVerry: campaigns.requiredVerry,
          createdAt: campaigns.createdAt,
          updatedAt: campaigns.updatedAt,
          brandName: brands.name,
          productName: products.name,
          productCategory: products.category,
          productImageUrl: products.imageUrl,
        })
        .from(campaigns)
        .leftJoin(brands, eq(campaigns.brandId, brands.id))
        .leftJoin(products, eq(campaigns.productId, products.id))
        .where(and(
          inArray(campaigns.brandId, satisfiedBrandIds),
          gte(campaigns.slotsRemaining, 1),
          lte(campaigns.applicationStart, new Date()),
          gte(campaigns.applicationEnd, new Date()),
          // Exclude campaigns user has already participated in
          sql`${campaigns.id} NOT IN (
            SELECT ${participationHistory.campaignId} 
            FROM ${participationHistory} 
            WHERE ${participationHistory.userId} = ${userId}
          )`,
          // Exclude campaigns user has already applied to
          sql`${campaigns.id} NOT IN (
            SELECT ${campaignAssignments.campaignId} 
            FROM ${campaignAssignments} 
            WHERE ${campaignAssignments.userId} = ${userId}
          )`
        ))
        .orderBy(desc(campaigns.createdAt))
        .limit(limit);

      return recommendations as Campaign[];
    } catch (error) {
      console.error('Error getting brand-based recommendations:', error);
      return [];
    }
  }

  // 🧠 AI 매칭 엔진: 가중치 기반 스코어링 시스템
  async getAIRecommendations(userId: string, limit: number = 10): Promise<{
    recommendations: (Campaign & { 
      aiScore: number; 
      scoreReasons: Array<{ reason: string; points: number; }>;
    })[];
    totalCampaigns: number;
  }> {
    try {
      // 1. 사용자 프로필 정보 가져오기
      const [userProfile] = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!userProfile) {
        return { recommendations: [], totalCampaigns: 0 };
      }

      // 2. 사용자 gamification 상태 가져오기 (크루 등급)
      const gamificationService = (await import('./gamificationService')).gamificationService;
      const userGamification = await gamificationService.getUserGamificationStatus(userId);

      // 3. 사용자 만족도 브랜드 가져오기
      const satisfiedBrandIds = await this.getUserSatisfiedBrands(userId);

      // 4. 모든 활성 캠페인 가져오기 (참여하지 않은 것만)
      const allCampaigns = await db
        .select({
          id: campaigns.id,
          brandId: campaigns.brandId,
          productId: campaigns.productId,
          title: campaigns.title,
          description: campaigns.description,
          applicationStart: campaigns.applicationStart,
          applicationEnd: campaigns.applicationEnd,
          testingPeriodStart: campaigns.testingPeriodStart,
          testingPeriodEnd: campaigns.testingPeriodEnd,
          slotsTotal: campaigns.slotsTotal,
          slotsRemaining: campaigns.slotsRemaining,
          isPremium: campaigns.isPremium,
          requiredTier: campaigns.requiredTier,
          requiredVerry: campaigns.requiredVerry,
          targetingConditions: campaigns.targetingConditions,
          createdAt: campaigns.createdAt,
          updatedAt: campaigns.updatedAt,
          brandName: brands.name,
          productName: products.name,
          productCategory: products.category,
          productImageUrl: products.imageUrl,
          targetSkinTypes: products.targetSkinTypes,
          targetConcerns: products.targetConcerns,
        })
        .from(campaigns)
        .leftJoin(brands, eq(campaigns.brandId, brands.id))
        .leftJoin(products, eq(campaigns.productId, products.id))
        .where(and(
          gte(campaigns.slotsRemaining, 1),
          lte(campaigns.applicationStart, new Date()),
          gte(campaigns.applicationEnd, new Date()),
          // Exclude campaigns user has already participated in
          sql`${campaigns.id} NOT IN (
            SELECT ${participationHistory.campaignId} 
            FROM ${participationHistory} 
            WHERE ${participationHistory.userId} = ${userId}
          )`,
          // Exclude campaigns user has already applied to
          sql`${campaigns.id} NOT IN (
            SELECT ${campaignAssignments.campaignId} 
            FROM ${campaignAssignments} 
            WHERE ${campaignAssignments.userId} = ${userId}
          )`
        ));

      // 5. 각 캠페인에 대해 AI 스코어 계산
      const scoredCampaigns = allCampaigns.map(campaign => {
        let totalScore = 0;
        const scoreReasons: Array<{ reason: string; points: number; }> = [];

        // 🎯 가중치 1: 기본 프로필 일치도 (가중치 높음: +50점)
        if (userProfile.skinType && campaign.targetSkinTypes?.includes(userProfile.skinType)) {
          totalScore += 50;
          scoreReasons.push({ 
            reason: `'${userProfile.skinType}' 피부에 최적화`, 
            points: 50 
          });
        }

        // 피부 고민 일치도 체크 (추가 +25점)
        if (userProfile.skinConcerns && campaign.targetConcerns) {
          const matchingConcerns = userProfile.skinConcerns.filter(concern => 
            campaign.targetConcerns?.includes(concern)
          );
          if (matchingConcerns.length > 0) {
            const concernsScore = Math.min(25, matchingConcerns.length * 10);
            totalScore += concernsScore;
            scoreReasons.push({ 
              reason: `${matchingConcerns.join(', ')} 고민 해결에 도움`, 
              points: concernsScore 
            });
          }
        }

        // 🎯 가중치 2: 과거 브랜드 만족도 (가중치 중간: +30점)
        if (satisfiedBrandIds.includes(campaign.brandId)) {
          totalScore += 30;
          scoreReasons.push({ 
            reason: `${campaign.brandName} 브랜드를 좋아하시는군요!`, 
            points: 30 
          });
        }

        // 🎯 가중치 3: 크루 등급 (가중치 중간: 등급별 차등)
        const tierBonus = this.getTierBonus(userGamification.currentTier);
        if (tierBonus > 0) {
          totalScore += tierBonus;
          scoreReasons.push({ 
            reason: `${userGamification.tierInfo?.name} 등급 혜택`, 
            points: tierBonus 
          });
        }

        // 🎯 추가 가중치: 긴급도 (+10점)
        const daysLeft = Math.ceil((new Date(campaign.applicationEnd).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
        if (daysLeft <= 3) {
          totalScore += 10;
          scoreReasons.push({ 
            reason: `마감 임박 (${daysLeft}일 남음)`, 
            points: 10 
          });
        }

        // 🎯 추가 가중치: 프리미엄 캠페인 (+15점)
        if (campaign.isPremium) {
          totalScore += 15;
          scoreReasons.push({ 
            reason: '프리미엄 캠페인', 
            points: 15 
          });
        }

        return {
          ...campaign,
          aiScore: totalScore,
          scoreReasons
        };
      });

      // 6. 스코어 순으로 정렬 후 상위 결과 반환
      const topRecommendations = scoredCampaigns
        .sort((a, b) => b.aiScore - a.aiScore)
        .slice(0, limit);

      return {
        recommendations: topRecommendations as any,
        totalCampaigns: allCampaigns.length
      };

    } catch (error) {
      console.error('Error getting AI recommendations:', error);
      return { recommendations: [], totalCampaigns: 0 };
    }
  }

  // 크루 등급별 보너스 점수 계산
  private getTierBonus(tierLevel: string): number {
    const tierBonuses = {
      'bronze': 5,
      'silver': 10,
      'gold': 20,
      'platinum': 30,
      'diamond': 40
    };
    return tierBonuses[tierLevel as keyof typeof tierBonuses] || 0;
  }

  async getUserParticipationHistory(userId: string): Promise<ParticipationHistory[]> {
    return await db
      .select()
      .from(participationHistory)
      .where(eq(participationHistory.userId, userId))
      .orderBy(sql`${participationHistory.completedAt} DESC`);
  }

  async checkUserCampaignParticipation(userId: string, campaignId: string): Promise<boolean> {
    const history = await db
      .select()
      .from(participationHistory)
      .where(
        and(
          eq(participationHistory.userId, userId),
          eq(participationHistory.campaignId, campaignId)
        )
      )
      .limit(1);

    return history.length > 0;
  }

  async getReviewById(reviewId: string): Promise<Review | null> {
    const [review] = await db
      .select()
      .from(reviews)
      .where(eq(reviews.id, reviewId))
      .limit(1);
    
    return review || null;
  }

  // Review vote operations
  async createReviewVote(vote: Omit<ReviewVote, 'id' | 'createdAt'>): Promise<ReviewVote | null> {
    // Separate transaction for DB operations and gamification for better integrity
    const result = await db.transaction(async (tx) => {
      const [newVote] = await tx.insert(reviewVotes)
        .values(vote)
        .onConflictDoNothing({ 
          target: [reviewVotes.reviewId, reviewVotes.userId] 
        })
        .returning();
      
      if (newVote) {
        // Increment helpful count within the same transaction
        await tx.update(reviews)
          .set({ 
            helpfulCount: sql`${reviews.helpfulCount} + 1`,
            updatedAt: sql`NOW()`
          })
          .where(eq(reviews.id, vote.reviewId));
        
        return newVote;
      }
      
      // If conflict occurred, return the existing vote
      const [existingVote] = await tx.select()
        .from(reviewVotes)
        .where(and(eq(reviewVotes.reviewId, vote.reviewId), eq(reviewVotes.userId, vote.userId)))
        .limit(1);
      
      return existingVote || null;
    });

    // Award helpful vote points outside transaction to prevent DB integrity issues
    if (result && result.id) {
      try {
        // 🎯 Award helpful vote points using both voteId and reviewId
        await gamificationService.awardHelpfulVotePoints(result.id, vote.reviewId);
      } catch (error) {
        // Don't fail the vote creation if gamification fails
      }
    }
    
    return result;
  }

  async deleteReviewVote(reviewId: string, userId: string): Promise<void> {
    const deletedVotes = await db.transaction(async (tx) => {
      const deleted = await tx.delete(reviewVotes)
        .where(and(eq(reviewVotes.reviewId, reviewId), eq(reviewVotes.userId, userId)))
        .returning({ id: reviewVotes.id });
      
      // Only decrease helpfulCount if a vote was actually deleted
      if (deleted.length > 0) {
        await tx.update(reviews)
          .set({ 
            helpfulCount: sql`GREATEST(0, ${reviews.helpfulCount} - ${deleted.length})`,
            updatedAt: sql`NOW()`
          })
          .where(eq(reviews.id, reviewId));
      }
      
      return deleted;
    });

    // TODO: Consider point deduction policy for deleted votes
    // Current policy: Points are kept even if votes are deleted
    // Alternative: Deduct points when votes are removed
    /* 
    if (deletedVotes.length > 0) {
      try {
        const authorId = await this.getReviewAuthor(reviewId);
        await gamificationService.deductHelpfulVotePoints(deletedVotes[0].id, authorId);
      } catch (error) {
      }
    }
    */
  }

  async getReviewVote(reviewId: string, userId: string): Promise<ReviewVote | null> {
    const [vote] = await db.select()
      .from(reviewVotes)
      .where(and(eq(reviewVotes.reviewId, reviewId), eq(reviewVotes.userId, userId)))
      .limit(1);
    
    return vote || null;
  }

  async updateReviewHelpfulCount(reviewId: string, increment: number): Promise<void> {
    if (increment < 0) {
      // When decrementing, ensure count doesn't go below 0
      await db.update(reviews)
        .set({ 
          helpfulCount: sql`GREATEST(0, ${reviews.helpfulCount} + ${increment})`,
          updatedAt: sql`NOW()`
        })
        .where(eq(reviews.id, reviewId));
    } else {
      // When incrementing, proceed normally
      await db.update(reviews)
        .set({ 
          helpfulCount: sql`${reviews.helpfulCount} + ${increment}`,
          updatedAt: sql`NOW()`
        })
        .where(eq(reviews.id, reviewId));
    }
  }

  // Helpful vote statistics for gamification
  async getUserTotalHelpfulVotes(userId: string): Promise<number> {
    const result = await db
      .select({ count: sql`COUNT(*)`.mapWith(Number) })
      .from(reviewVotes)
      .innerJoin(reviews, eq(reviewVotes.reviewId, reviews.id))
      .where(eq(reviews.userId, userId));
    
    return result[0]?.count || 0;
  }

  async getReviewAuthor(reviewId: string): Promise<string> {
    const [review] = await db
      .select({ userId: reviews.userId })
      .from(reviews)
      .where(eq(reviews.id, reviewId))
      .limit(1);
    
    if (!review) {
      throw new Error(`Review not found: ${reviewId}`);
    }
    
    return review.userId;
  }

  // Data integrity reconciliation helper
  async reconcileReviewHelpfulCount(reviewId: string): Promise<number> {
    const actualCount = await db.select({ count: sql<number>`count(*)` })
      .from(reviewVotes)
      .where(eq(reviewVotes.reviewId, reviewId));
    
    const actualCountValue = Number(actualCount[0]?.count) || 0;
    
    await db.update(reviews)
      .set({ 
        helpfulCount: actualCountValue,
        updatedAt: sql`NOW()`
      })
      .where(eq(reviews.id, reviewId));
    
    return actualCountValue;
  }

  // Get reviews with current user's vote status for public viewing
  async getReviewsWithVotes(
    userId?: string, 
    options: {
      sortBy?: string;
      limit?: number;
      offset?: number;
      productId?: string;
      campaignId?: string;
    } = {}
  ): Promise<any[]> {
    const { sortBy = 'newest', limit = 20, offset = 0, productId, campaignId } = options;

    let query = db
      .select({
        id: reviews.id,
        overallRating: reviews.overallRating,
        recommendation: reviews.recommendation,
        overallReview: reviews.overallReview,
        photoUrls: reviews.photoUrls,
        helpfulCount: reviews.helpfulCount,
        createdAt: reviews.createdAt,
        reviewData: reviews.reviewData,
        // User info
        user: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
          skinType: users.skinType,
        },
        // Product info
        product: {
          id: products.id,
          name: products.name,
          category: products.category,
          imageUrl: products.imageUrl,
        },
        // Vote status for current user (if authenticated)
        hasVoted: userId 
          ? sql<boolean>`CASE WHEN ${reviewVotes.id} IS NOT NULL THEN true ELSE false END`
          : sql<boolean>`false`,
      })
      .from(reviews)
      .leftJoin(users, eq(reviews.userId, users.id))
      .leftJoin(products, eq(reviews.productId, products.id));

    // Add user's vote status if authenticated
    if (userId) {
      query = query.leftJoin(
        reviewVotes,
        and(
          eq(reviewVotes.reviewId, reviews.id),
          eq(reviewVotes.userId, userId)
        )
      );
    }

    // Add filters
    const whereConditions: any[] = [];
    if (productId) {
      whereConditions.push(eq(reviews.productId, productId));
    }
    if (campaignId) {
      // Join with campaign assignments to filter by campaign
      whereConditions.push(
        sql`${reviews.assignmentId} IN (
          SELECT id FROM ${campaignAssignments} 
          WHERE campaign_id = ${campaignId}
        )`
      );
    }

    if (whereConditions.length > 0) {
      query = query.where(and(...whereConditions));
    }

    // Apply sorting
    switch (sortBy) {
      case 'helpful':
        query = query.orderBy(sql`${reviews.helpfulCount} DESC, ${reviews.createdAt} DESC`);
        break;
      case 'rating':
        query = query.orderBy(sql`${reviews.overallRating} DESC, ${reviews.createdAt} DESC`);
        break;
      case 'newest':
      default:
        query = query.orderBy(sql`${reviews.createdAt} DESC`);
        break;
    }

    // Apply pagination
    query = query.limit(limit).offset(offset);

    const results = await query;

    return results;
  }

  // Admin operations
  async getCrewMembers(filters?: { country?: string; skinType?: string }): Promise<User[]> {
    let whereConditions: any[] = [eq(users.profileCompleted, true)];
    
    if (filters?.skinType) {
      whereConditions.push(eq(users.skinType, filters.skinType));
    }
    
    if (filters?.country) {
      whereConditions.push(eq(users.country, filters.country));
    }
    
    return await db.select().from(users).where(and(...whereConditions));
  }

  async getSubmissionResults(): Promise<Review[]> {
    return await db.select().from(reviews);
  }

  // Community operations
  async getCommunityPosts(filters?: { category?: string }, userId?: string): Promise<any[]> {
    const baseQuery = db
      .select({
        id: communityPosts.id,
        title: communityPosts.title,
        content: communityPosts.content,
        category: communityPosts.category,
        tags: communityPosts.tags,
        likes: communityPosts.likes,
        comments: communityPosts.commentsCount,
        createdAt: communityPosts.createdAt,
        author: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          skinType: users.skinType,
        },
      })
      .from(communityPosts)
      .leftJoin(users, eq(communityPosts.userId, users.id))
      .orderBy(sql`${communityPosts.createdAt} DESC`);

    const posts = filters?.category 
      ? await baseQuery.where(eq(communityPosts.category, filters.category))
      : await baseQuery;
    
    // If userId is provided, check which posts are liked by the user
    if (userId) {
      const userLikes = await db
        .select({ postId: communityPostLikes.postId })
        .from(communityPostLikes)
        .where(eq(communityPostLikes.userId, userId));
      
      const likedPostIds = new Set(userLikes.map(like => like.postId));
      
      return posts.map(post => ({
        ...post,
        isLiked: likedPostIds.has(post.id)
      }));
    }
    
    return posts.map(post => ({ ...post, isLiked: false }));
  }

  async createCommunityPost(post: InsertCommunityPost): Promise<CommunityPost> {
    const [newPost] = await db.insert(communityPosts).values(post).returning();
    return newPost;
  }

  async getCommunityComments(postId: string, userId?: string): Promise<any[]> {
    const comments = await db
      .select({
        id: communityComments.id,
        content: communityComments.content,
        likes: communityComments.likes,
        createdAt: communityComments.createdAt,
        author: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          skinType: users.skinType,
        },
      })
      .from(communityComments)
      .leftJoin(users, eq(communityComments.userId, users.id))
      .where(eq(communityComments.postId, postId))
      .orderBy(sql`${communityComments.createdAt} ASC`);
    
    // If userId is provided, check which comments are liked by the user
    if (userId) {
      const userLikes = await db
        .select({ commentId: communityCommentLikes.commentId })
        .from(communityCommentLikes)
        .where(eq(communityCommentLikes.userId, userId));
      
      const likedCommentIds = new Set(userLikes.map(like => like.commentId));
      
      return comments.map(comment => ({
        ...comment,
        isLiked: likedCommentIds.has(comment.id)
      }));
    }
    
    return comments.map(comment => ({ ...comment, isLiked: false }));
  }

  async createCommunityComment(comment: InsertCommunityComment): Promise<CommunityComment> {
    const [newComment] = await db.insert(communityComments).values(comment).returning();
    
    // Increment comments count on the post
    await db
      .update(communityPosts)
      .set({ commentsCount: sql`${communityPosts.commentsCount} + 1` })
      .where(eq(communityPosts.id, comment.postId));
    
    return newComment;
  }

  async toggleCommunityPostLike(postId: string, userId: string): Promise<{ liked: boolean; likesCount: number }> {
    // Check if like already exists
    const [existingLike] = await db
      .select()
      .from(communityPostLikes)
      .where(and(eq(communityPostLikes.postId, postId), eq(communityPostLikes.userId, userId)));

    if (existingLike) {
      // Remove like
      await db
        .delete(communityPostLikes)
        .where(and(eq(communityPostLikes.postId, postId), eq(communityPostLikes.userId, userId)));
      
      // Decrement likes count
      await db
        .update(communityPosts)
        .set({ likes: sql`${communityPosts.likes} - 1` })
        .where(eq(communityPosts.id, postId));
      
      const [post] = await db.select({ likes: communityPosts.likes }).from(communityPosts).where(eq(communityPosts.id, postId));
      
      return { liked: false, likesCount: post.likes || 0 };
    } else {
      // Add like
      await db.insert(communityPostLikes).values({ postId, userId });
      
      // Increment likes count
      await db
        .update(communityPosts)
        .set({ likes: sql`${communityPosts.likes} + 1` })
        .where(eq(communityPosts.id, postId));
      
      // Get the post to award points to the author
      const [post] = await db
        .select({ likes: communityPosts.likes, userId: communityPosts.userId })
        .from(communityPosts)
        .where(eq(communityPosts.id, postId));
      
      
      return { liked: true, likesCount: post.likes || 0 };
    }
  }

  async toggleCommunityCommentLike(commentId: string, userId: string): Promise<{ liked: boolean; likesCount: number }> {
    // Check if like already exists
    const [existingLike] = await db
      .select()
      .from(communityCommentLikes)
      .where(and(eq(communityCommentLikes.commentId, commentId), eq(communityCommentLikes.userId, userId)));

    if (existingLike) {
      // Remove like
      await db
        .delete(communityCommentLikes)
        .where(and(eq(communityCommentLikes.commentId, commentId), eq(communityCommentLikes.userId, userId)));
      
      // Decrement likes count
      await db
        .update(communityComments)
        .set({ likes: sql`${communityComments.likes} - 1` })
        .where(eq(communityComments.id, commentId));
      
      const [comment] = await db.select({ likes: communityComments.likes }).from(communityComments).where(eq(communityComments.id, commentId));
      
      return { liked: false, likesCount: comment.likes || 0 };
    } else {
      // Add like
      await db.insert(communityCommentLikes).values({ commentId, userId });
      
      // Increment likes count
      await db
        .update(communityComments)
        .set({ likes: sql`${communityComments.likes} + 1` })
        .where(eq(communityComments.id, commentId));
      
      // Get the comment to award points to the author
      const [comment] = await db
        .select({ likes: communityComments.likes, userId: communityComments.userId })
        .from(communityComments)
        .where(eq(communityComments.id, commentId));
      
      
      return { liked: true, likesCount: comment.likes || 0 };
    }
  }

  async getCommunityPostOwner(postId: string): Promise<string | undefined> {
    const [post] = await db
      .select({ userId: communityPosts.userId })
      .from(communityPosts)
      .where(eq(communityPosts.id, postId));
    return post?.userId;
  }

  async getCommunityCommentOwner(commentId: string): Promise<string | undefined> {
    const [comment] = await db
      .select({ userId: communityComments.userId })
      .from(communityComments)
      .where(eq(communityComments.id, commentId));
    return comment?.userId;
  }

  // Admin Campaign Dashboard methods
  async getCampaignMetrics(): Promise<any> {
    // Get campaign counts by status
    const allCampaigns = await db.select().from(campaigns);
    
    const totalCampaigns = allCampaigns.length;
    const activeCampaigns = allCampaigns.filter(c => c.status === 'active').length;
    const draftCampaigns = allCampaigns.filter(c => c.status === 'draft').length;
    const completedCampaigns = allCampaigns.filter(c => c.status === 'completed').length;
    
    // Calculate aggregated metrics
    const totalApplicants = allCampaigns.reduce((sum, c) => sum + (c.totalApplicants || 0), 0);
    const totalReviews = allCampaigns.reduce((sum, c) => sum + (c.totalCompleted || 0), 0);
    
    // Calculate average completion rate
    const campaignsWithApplicants = allCampaigns.filter(c => (c.totalApplicants || 0) > 0);
    const avgCompletionRate = campaignsWithApplicants.length > 0 
      ? campaignsWithApplicants.reduce((sum, c) => {
          const rate = c.totalApplicants && c.totalApplicants > 0 
            ? (c.totalCompleted || 0) / c.totalApplicants * 100 
            : 0;
          return sum + rate;
        }, 0) / campaignsWithApplicants.length
      : 0;

    return {
      totalCampaigns,
      activeCampaigns,
      draftCampaigns,
      completedCampaigns,
      totalApplicants,
      totalReviews,
      avgCompletionRate
    };
  }

  async getAdminCampaigns(filters?: any): Promise<any> {
    const baseQuery = db
      .select({
        id: campaigns.id,
        name: campaigns.name,
        description: campaigns.description,
        brand: campaigns.brand,
        brandId: campaigns.brandId,
        status: campaigns.status,
        region: campaigns.region,
        perks: campaigns.perks,
        slotsTotal: campaigns.slotsTotal,
        slotsRemaining: campaigns.slotsRemaining,
        applicationStart: campaigns.applicationStart,
        applicationEnd: campaigns.applicationEnd,
        testingPeriodDays: campaigns.testingPeriodDays,
        bannerImageUrl: campaigns.bannerImageUrl,
        totalApplicants: campaigns.totalApplicants,
        totalAccepted: campaigns.totalAccepted,
        totalCompleted: campaigns.totalCompleted,
        reviewSubmissionRate: campaigns.reviewSubmissionRate,
        createdAt: campaigns.createdAt,
        product: {
          id: products.id,
          name: products.name,
          category: products.category,
          imageUrl: products.imageUrl,
        },
      })
      .from(campaigns)
      .leftJoin(products, eq(campaigns.productId, products.id))
      .orderBy(desc(campaigns.createdAt));

    const whereConditions: any[] = [];

    if (filters) {
      if (filters.status && filters.status !== 'all') {
        whereConditions.push(eq(campaigns.status, filters.status));
      }
      if (filters.brand && filters.brand !== 'all') {
        whereConditions.push(eq(campaigns.brand, filters.brand));
      }
      if (filters.region && filters.region !== 'all') {
        whereConditions.push(eq(campaigns.region, filters.region));
      }
      if (filters.search) {
        whereConditions.push(
          sql`(${campaigns.name} ILIKE ${`%${filters.search}%`} OR ${campaigns.brand} ILIKE ${`%${filters.search}%`})`
        );
      }
    }

    // Build final query with all conditions
    let finalQuery: any = whereConditions.length > 0 
      ? baseQuery.where(and(...whereConditions))
      : baseQuery;

    // Apply pagination if specified
    if (filters?.limit && filters?.offset) {
      finalQuery = finalQuery.limit(filters.limit).offset(filters.offset);
    } else if (filters?.limit) {
      finalQuery = finalQuery.limit(filters.limit);
    } else if (filters?.offset) {
      finalQuery = finalQuery.offset(filters.offset);
    }

    const result = await finalQuery;
    
    return {
      campaigns: result,
      total: result.length, // In a real implementation, you'd want a separate count query
      limit: filters?.limit || 50,
      offset: filters?.offset || 0,
    };
  }

  // Admin management operations
  async getAdminUsers(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.isAdmin, true));
  }

  async grantAdminPermission(userId: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        isAdmin: true,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async revokeAdminPermission(userId: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        isAdmin: false,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async searchUsers(query: string): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(
        sql`${users.firstName} ILIKE ${'%' + query + '%'} OR 
            ${users.lastName} ILIKE ${'%' + query + '%'} OR 
            ${users.email} ILIKE ${'%' + query + '%'}`
      )
      .limit(20);
  }

  // User moderation operations implementation
  async updateUserRole(userId: string, isAdmin: boolean): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        isAdmin,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async banUser(userId: string, reason?: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        isBanned: true,
        bannedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async unbanUser(userId: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        isBanned: false,
        bannedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // QR Code operations
  async createQRCode(qrCodeData: InsertQRCode): Promise<QRCode> {
    const [qrCode] = await db.insert(qrCodes).values(qrCodeData).returning();
    return qrCode;
  }

  async getQRCodes(): Promise<QRCode[]> {
    return await db.select().from(qrCodes).orderBy(desc(qrCodes.createdAt));
  }

  async getQRCodeByCode(code: string): Promise<QRCode | undefined> {
    const [qrCode] = await db.select().from(qrCodes).where(eq(qrCodes.code, code));
    return qrCode;
  }

  async getQRCode(id: string): Promise<QRCode | undefined> {
    const [qrCode] = await db.select().from(qrCodes).where(eq(qrCodes.id, id));
    return qrCode;
  }

  async updateQRCodeUsage(qrCodeId: string, increment: number = 1): Promise<QRCode> {
    const [qrCode] = await db
      .update(qrCodes)
      .set({
        currentUses: sql`${qrCodes.currentUses} + ${increment}`,
        updatedAt: new Date(),
      })
      .where(eq(qrCodes.id, qrCodeId))
      .returning();
    return qrCode;
  }

  async deactivateQRCode(id: string): Promise<QRCode> {
    const [qrCode] = await db
      .update(qrCodes)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(qrCodes.id, id))
      .returning();
    return qrCode;
  }

  // QR Code usage tracking
  async createQRCodeUsage(usageData: InsertQRCodeUsage): Promise<QRCodeUsage> {
    const [usage] = await db.insert(qrCodeUsage).values(usageData).returning();
    return usage;
  }

  async getQRCodeUsage(qrCodeId: string): Promise<QRCodeUsage[]> {
    return await db
      .select()
      .from(qrCodeUsage)
      .where(eq(qrCodeUsage.qrCodeId, qrCodeId))
      .orderBy(desc(qrCodeUsage.scannedAt));
  }

  async markQRCodeUsageAsRegistered(usageId: string, userId: string): Promise<QRCodeUsage> {
    const [usage] = await db
      .update(qrCodeUsage)
      .set({
        userId,
        registrationCompleted: true,
        registrationCompletedAt: new Date(),
      })
      .where(eq(qrCodeUsage.id, usageId))
      .returning();
    return usage;
  }

  // QR Code validation (deprecated - use consumeQRCode for atomic operations)
  async validateQRCode(code: string): Promise<{ valid: boolean; qrCode?: QRCode; reason?: string }> {
    const qrCode = await this.getQRCodeByCode(code);
    
    if (!qrCode) {
      return { valid: false, reason: "QR code not found" };
    }

    if (!qrCode.isActive) {
      return { valid: false, qrCode, reason: "QR code is deactivated" };
    }

    if (qrCode.expiresAt && new Date() > qrCode.expiresAt) {
      return { valid: false, qrCode, reason: "QR code has expired" };
    }

    if (qrCode.maxUses && (qrCode.currentUses ?? 0) >= qrCode.maxUses) {
      return { valid: false, qrCode, reason: "QR code usage limit exceeded" };
    }

    return { valid: true, qrCode };
  }

  // Atomic QR Code consume - prevents race conditions with row-level locking
  async consumeQRCode(
    code: string, 
    userAgent?: string, 
    ipAddress?: string, 
    userId?: string
  ): Promise<QRCodeConsumeResponse> {
    try {
      return await db.transaction(async (tx) => {
        // 1. Fetch QR code with row-level locking to prevent race conditions
        const qrCodeResult = await tx
          .select()
          .from(qrCodes)
          .where(eq(qrCodes.code, code))
          .for('update')
          .limit(1);

        if (qrCodeResult.length === 0) {
          return {
            success: false,
            code: QR_CODE_ERROR_CODES.NOT_FOUND,
            message: "QR code not found"
          };
        }

        const qrCode = qrCodeResult[0];

        // 2. Validate QR code status
        if (!qrCode.isActive) {
          return {
            success: false,
            code: QR_CODE_ERROR_CODES.INACTIVE,
            message: "QR code is deactivated",
            qrCode: {
              id: qrCode.id,
              type: qrCode.type,
              title: qrCode.title,
              description: qrCode.description,
              data: qrCode.data as Record<string, any> | null,
            }
          };
        }

        // 3. Check expiration
        if (qrCode.expiresAt && new Date() > qrCode.expiresAt) {
          return {
            success: false,
            code: QR_CODE_ERROR_CODES.EXPIRED,
            message: "QR code has expired",
            qrCode: {
              id: qrCode.id,
              type: qrCode.type,
              title: qrCode.title,
              description: qrCode.description,
              data: qrCode.data as Record<string, any> | null,
            }
          };
        }

        // 4. Check usage limits
        const currentUses = qrCode.currentUses ?? 0;
        if (qrCode.maxUses && currentUses >= qrCode.maxUses) {
          return {
            success: false,
            code: QR_CODE_ERROR_CODES.LIMIT_EXCEEDED,
            message: "QR code usage limit exceeded",
            qrCode: {
              id: qrCode.id,
              type: qrCode.type,
              title: qrCode.title,
              description: qrCode.description,
              data: qrCode.data as Record<string, any> | null,
            }
          };
        }

        // 5. For authenticated users, check if already used (prevent duplicate onboarding)
        if (userId) {
          const existingUsage = await tx
            .select()
            .from(qrCodeUsage)
            .where(
              and(
                eq(qrCodeUsage.qrCodeId, qrCode.id),
                eq(qrCodeUsage.userId, userId),
                eq(qrCodeUsage.registrationCompleted, true)
              )
            )
            .limit(1);

          if (existingUsage.length > 0) {
            return {
              success: false,
              code: QR_CODE_ERROR_CODES.ALREADY_USED,
              message: "QR code already used by this user",
              qrCode: {
                id: qrCode.id,
                type: qrCode.type,
                title: qrCode.title,
                description: qrCode.description,
                data: qrCode.data as Record<string, any> | null,
              }
            };
          }
        }

        // 6. Atomically increment usage count
        const updatedQRCodeResult = await tx
          .update(qrCodes)
          .set({
            currentUses: sql`${qrCodes.currentUses} + 1`,
            updatedAt: new Date(),
          })
          .where(eq(qrCodes.id, qrCode.id))
          .returning();

        if (updatedQRCodeResult.length === 0) {
          throw new Error("Failed to update QR code usage");
        }

        // 7. Create usage tracking record
        const usageResult = await tx
          .insert(qrCodeUsage)
          .values({
            qrCodeId: qrCode.id,
            userId: userId || null,
            ipAddress: ipAddress || null,
            userAgent: userAgent || null,
            registrationCompleted: false, // Will be updated later when registration completes
          })
          .returning();

        if (usageResult.length === 0) {
          throw new Error("Failed to create usage record");
        }

        const usage = usageResult[0];

        // 8. Return success response
        return {
          success: true,
          code: QR_CODE_ERROR_CODES.SUCCESS,
          message: "QR code consumed successfully",
          qrCode: {
            id: qrCode.id,
            type: qrCode.type,
            title: qrCode.title,
            description: qrCode.description,
            data: qrCode.data as Record<string, any> | null,
          },
          usage: {
            id: usage.id,
            qrCodeId: usage.qrCodeId,
            userId: usage.userId,
            scannedAt: usage.scannedAt?.toISOString() || new Date().toISOString(),
          }
        };
      });
    } catch (error) {
      return {
        success: false,
        code: QR_CODE_ERROR_CODES.UNAUTHORIZED,
        message: "Internal server error during QR code consumption"
      };
    }
  }

  // Reports operations
  async getReportsData(type: 'campaigns' | 'crew' | 'reviews' | 'shipping', filters?: any): Promise<any[]> {
    switch (type) {
      case 'campaigns':
        return await this.getCampaignReportsData(filters);
      case 'crew':
        return await this.getCrewReportsData(filters);
      case 'reviews':
        return await this.getReviewsReportsData(filters);
      case 'shipping':
        return await this.getShippingReportsData(filters);
      default:
        return [];
    }
  }

  async getCampaignReportsData(filters?: { dateFrom?: string; dateTo?: string; campaignId?: string; status?: string }): Promise<any[]> {
    const baseQuery = db
      .select({
        campaignId: campaigns.id,
        campaignName: campaigns.name,
        campaignDescription: campaigns.description,
        brandName: brands.name,
        productName: products.name,
        status: campaigns.status,
        slotsTotal: campaigns.slotsTotal,
        slotsRemaining: campaigns.slotsRemaining,
        region: campaigns.region,
        applicationStart: campaigns.applicationStart,
        applicationEnd: campaigns.applicationEnd,
        testingPeriodDays: campaigns.testingPeriodDays,
        createdAt: campaigns.createdAt,
        totalAssignments: sql<number>`count(${campaignAssignments.id})`,
        completedAssignments: sql<number>`count(case when ${campaignAssignments.status} = 'completed' then 1 end)`,
        acceptedAssignments: sql<number>`count(case when ${campaignAssignments.status} = 'accepted' then 1 end)`,
        avgReviewRating: sql<number>`avg(${reviews.overallRating})`,
      })
      .from(campaigns)
      .leftJoin(brands, eq(campaigns.brandId, brands.id))
      .leftJoin(products, eq(campaigns.productId, products.id))
      .leftJoin(campaignAssignments, eq(campaigns.id, campaignAssignments.campaignId))
      .leftJoin(reviews, eq(campaignAssignments.id, reviews.assignmentId))
      .groupBy(campaigns.id, brands.name, products.name);

    const whereConditions: any[] = [];
    if (filters?.dateFrom) {
      whereConditions.push(gte(campaigns.createdAt, new Date(filters.dateFrom)));
    }
    if (filters?.dateTo) {
      whereConditions.push(lte(campaigns.createdAt, new Date(filters.dateTo)));
    }
    if (filters?.campaignId) {
      whereConditions.push(eq(campaigns.id, filters.campaignId));
    }
    if (filters?.status) {
      whereConditions.push(eq(campaigns.status, filters.status));
    }
    
    const query = whereConditions.length > 0 
      ? baseQuery.where(and(...whereConditions))
      : baseQuery;

    return await query;
  }

  async getCrewReportsData(filters?: { dateFrom?: string; dateTo?: string; country?: string; skinType?: string }): Promise<any[]> {
    const baseQuery = db
      .select({
        userId: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        country: users.country,
        state: users.state,
        city: users.city,
        skinType: users.skinType,
        skinConcerns: users.skinConcerns,
        profileCompleted: users.profileCompleted,
        createdAt: users.createdAt,
        totalAssignments: sql<number>`count(${campaignAssignments.id})`,
        completedAssignments: sql<number>`count(case when ${campaignAssignments.status} = 'completed' then 1 end)`,
        acceptedAssignments: sql<number>`count(case when ${campaignAssignments.status} = 'accepted' then 1 end)`,
        pendingAssignments: sql<number>`count(case when ${campaignAssignments.status} = 'invited' then 1 end)`,
        totalReviews: sql<number>`count(${reviews.id})`,
        avgReviewRating: sql<number>`avg(${reviews.overallRating})`,
      })
      .from(users)
      .leftJoin(campaignAssignments, eq(users.id, campaignAssignments.userId))
      .leftJoin(reviews, eq(campaignAssignments.id, reviews.assignmentId))
      .groupBy(users.id);

    const whereConditions: any[] = [eq(users.profileCompleted, true)];
    if (filters?.dateFrom) {
      whereConditions.push(gte(users.createdAt, new Date(filters.dateFrom)));
    }
    if (filters?.dateTo) {
      whereConditions.push(lte(users.createdAt, new Date(filters.dateTo)));
    }
    if (filters?.country) {
      whereConditions.push(eq(users.country, filters.country));
    }
    if (filters?.skinType) {
      whereConditions.push(eq(users.skinType, filters.skinType));
    }
    
    const query = baseQuery.where(and(...whereConditions));

    return await query;
  }

  async getReviewsReportsData(filters?: { dateFrom?: string; dateTo?: string; campaignId?: string; productId?: string }): Promise<any[]> {
    const baseQuery = db
      .select({
        reviewId: reviews.id,
        userId: users.id,
        userName: sql<string>`${users.firstName} || ' ' || ${users.lastName}`,
        userEmail: users.email,
        campaignId: campaigns.id,
        campaignName: campaigns.name,
        productId: products.id,
        productName: products.name,
        brandName: brands.name,
        rating: reviews.overallRating,
        reviewText: reviews.overallReview,
        recommendation: reviews.recommendation,
        reviewData: reviews.reviewData,
        photoUrls: reviews.photoUrls,
        createdAt: reviews.createdAt,
        assignmentStatus: campaignAssignments.status,
      })
      .from(reviews)
      .leftJoin(campaignAssignments, eq(reviews.assignmentId, campaignAssignments.id))
      .leftJoin(users, eq(campaignAssignments.userId, users.id))
      .leftJoin(campaigns, eq(campaignAssignments.campaignId, campaigns.id))
      .leftJoin(products, eq(campaigns.productId, products.id))
      .leftJoin(brands, eq(products.brandId, brands.id));

    const whereConditions: any[] = [];
    if (filters?.dateFrom) {
      whereConditions.push(gte(reviews.createdAt, new Date(filters.dateFrom)));
    }
    if (filters?.dateTo) {
      whereConditions.push(lte(reviews.createdAt, new Date(filters.dateTo)));
    }
    if (filters?.campaignId) {
      whereConditions.push(eq(campaigns.id, filters.campaignId));
    }
    if (filters?.productId) {
      whereConditions.push(eq(products.id, filters.productId));
    }
    
    const query = whereConditions.length > 0 
      ? baseQuery.where(and(...whereConditions))
      : baseQuery;

    return await query;
  }

  async getShippingReportsData(filters?: { dateFrom?: string; dateTo?: string; status?: string; country?: string }): Promise<any[]> {
    const baseQuery = db
      .select({
        assignmentId: campaignAssignments.id,
        userId: users.id,
        userName: sql<string>`${users.firstName} || ' ' || ${users.lastName}`,
        userEmail: users.email,
        campaignId: campaigns.id,
        campaignName: campaigns.name,
        productName: products.name,
        brandName: brands.name,
        status: campaignAssignments.status,
        shippingAddress: campaignAssignments.shippingAddress,
        assignedAt: campaignAssignments.assignedAt,
        acceptedAt: campaignAssignments.acceptedAt,
        shippingConfirmedAt: campaignAssignments.shippingConfirmedAt,
        reviewSubmittedAt: campaignAssignments.reviewSubmittedAt,
        completedAt: campaignAssignments.completedAt,
        userCountry: users.country,
        userState: users.state,
        userCity: users.city,
      })
      .from(campaignAssignments)
      .leftJoin(users, eq(campaignAssignments.userId, users.id))
      .leftJoin(campaigns, eq(campaignAssignments.campaignId, campaigns.id))
      .leftJoin(products, eq(campaigns.productId, products.id))
      .leftJoin(brands, eq(products.brandId, brands.id));

    const whereConditions: any[] = [];
    if (filters?.dateFrom) {
      whereConditions.push(gte(campaignAssignments.assignedAt, new Date(filters.dateFrom)));
    }
    if (filters?.dateTo) {
      whereConditions.push(lte(campaignAssignments.assignedAt, new Date(filters.dateTo)));
    }
    if (filters?.status) {
      whereConditions.push(eq(campaignAssignments.status, filters.status));
    }
    if (filters?.country) {
      whereConditions.push(eq(users.country, filters.country));
    }
    
    const query = whereConditions.length > 0 
      ? baseQuery.where(and(...whereConditions))
      : baseQuery;

    return await query;
  }

  async getReportsMetrics(): Promise<{
    totalCampaigns: number;
    activeCampaigns: number;
    totalCrewMembers: number;
    activeCrewMembers: number;
    totalReviews: number;
    avgRating: number;
    completionRate: number;
    pendingShipments: number;
  }> {
    const [campaignMetrics] = await db
      .select({
        totalCampaigns: sql<number>`count(*)`,
        activeCampaigns: sql<number>`count(case when status = 'active' then 1 end)`,
      })
      .from(campaigns);

    const [crewMetrics] = await db
      .select({
        totalCrewMembers: sql<number>`count(*)`,
        activeCrewMembers: sql<number>`count(case when profile_completed = true then 1 end)`,
      })
      .from(users);

    const [reviewMetrics] = await db
      .select({
        totalReviews: sql<number>`count(*)`,
        avgRating: sql<number>`round(avg(overall_rating), 2)`,
      })
      .from(reviews);

    const [assignmentMetrics] = await db
      .select({
        totalAssignments: sql<number>`count(*)`,
        completedAssignments: sql<number>`count(case when status = 'completed' then 1 end)`,
        pendingShipments: sql<number>`count(case when status IN ('accepted', 'shipping_confirmed') then 1 end)`,
      })
      .from(campaignAssignments);

    const completionRate = assignmentMetrics.totalAssignments > 0 
      ? Math.round((assignmentMetrics.completedAssignments / assignmentMetrics.totalAssignments) * 100)
      : 0;

    return {
      totalCampaigns: campaignMetrics.totalCampaigns || 0,
      activeCampaigns: campaignMetrics.activeCampaigns || 0,
      totalCrewMembers: crewMetrics.totalCrewMembers || 0,
      activeCrewMembers: crewMetrics.activeCrewMembers || 0,
      totalReviews: reviewMetrics.totalReviews || 0,
      avgRating: reviewMetrics.avgRating || 0,
      completionRate,
      pendingShipments: assignmentMetrics.pendingShipments || 0,
    };
  }

  // Admin assignment operations
  async getAdminCampaignAssignments(filters?: { 
    status?: string; 
    campaignId?: string; 
    userId?: string; 
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<any> {
    const limit = filters?.limit || 50;
    const offset = filters?.offset || 0;

    const baseQuery = db
      .select({
        id: campaignAssignments.id,
        campaignId: campaignAssignments.campaignId,
        userId: campaignAssignments.userId,
        status: campaignAssignments.status,
        shippingAddress: campaignAssignments.shippingAddress,
        assignedAt: campaignAssignments.assignedAt,
        acceptedAt: campaignAssignments.acceptedAt,
        shippingConfirmedAt: campaignAssignments.shippingConfirmedAt,
        reviewSubmittedAt: campaignAssignments.reviewSubmittedAt,
        completedAt: campaignAssignments.completedAt,
        createdAt: campaignAssignments.createdAt,
        updatedAt: campaignAssignments.updatedAt,
        // User details
        userFirstName: users.firstName,
        userLastName: users.lastName,
        userEmail: users.email,
        userCountry: users.country,
        userState: users.state,
        userCity: users.city,
        userSkinType: users.skinType,
        // Campaign details
        campaignName: campaigns.name,
        campaignStatus: campaigns.status,
        campaignRegion: campaigns.region,
        campaignTestingPeriodDays: campaigns.testingPeriodDays,
        // Product details
        productName: products.name,
        productCategory: products.category,
        productImageUrl: products.imageUrl,
        // Brand details
        brandName: brands.name,
      })
      .from(campaignAssignments)
      .leftJoin(users, eq(campaignAssignments.userId, users.id))
      .leftJoin(campaigns, eq(campaignAssignments.campaignId, campaigns.id))
      .leftJoin(products, eq(campaigns.productId, products.id))
      .leftJoin(brands, eq(products.brandId, brands.id));

    const whereConditions: any[] = [];
    
    if (filters?.status && filters.status !== 'all') {
      whereConditions.push(eq(campaignAssignments.status, filters.status));
    }
    
    if (filters?.campaignId) {
      whereConditions.push(eq(campaignAssignments.campaignId, filters.campaignId));
    }
    
    if (filters?.userId) {
      whereConditions.push(eq(campaignAssignments.userId, filters.userId));
    }
    
    if (filters?.search) {
      whereConditions.push(
        sql`(${users.firstName} ILIKE ${'%' + filters.search + '%'} OR 
            ${users.lastName} ILIKE ${'%' + filters.search + '%'} OR 
            ${users.email} ILIKE ${'%' + filters.search + '%'} OR
            ${campaigns.name} ILIKE ${'%' + filters.search + '%'} OR
            ${products.name} ILIKE ${'%' + filters.search + '%'} OR
            ${brands.name} ILIKE ${'%' + filters.search + '%'})`
      );
    }

    let query = whereConditions.length > 0 
      ? baseQuery.where(and(...whereConditions))
      : baseQuery;

    // Get total count for pagination
    const countQuery = whereConditions.length > 0 
      ? db.select({ count: sql<number>`count(*)` }).from(campaignAssignments)
          .leftJoin(users, eq(campaignAssignments.userId, users.id))
          .leftJoin(campaigns, eq(campaignAssignments.campaignId, campaigns.id))
          .leftJoin(products, eq(campaigns.productId, products.id))
          .leftJoin(brands, eq(products.brandId, brands.id))
          .where(and(...whereConditions))
      : db.select({ count: sql<number>`count(*)` }).from(campaignAssignments);

    const [countResult] = await countQuery;
    const total = countResult?.count || 0;

    // Apply ordering, limit and offset
    const assignments = await query
      .orderBy(desc(campaignAssignments.createdAt))
      .limit(limit)
      .offset(offset);

    return {
      assignments,
      total,
      limit,
      offset,
    };
  }

  async markAssignmentAsShipped(assignmentId: string, adminUserId: string): Promise<CampaignAssignment> {
    const [assignment] = await db
      .update(campaignAssignments)
      .set({
        status: 'shipped',
        updatedAt: new Date(),
      })
      .where(eq(campaignAssignments.id, assignmentId))
      .returning();
    
    if (!assignment) {
      throw new Error('Assignment not found');
    }
    
    return assignment;
  }

  // Chart data operations
  async getUserGrowthChart(startDate?: string, endDate?: string): Promise<{ date: string; count: number }[]> {
    const baseQuery = db
      .select({
        date: sql<string>`DATE_TRUNC('day', ${users.createdAt})::date`,
        count: sql<number>`count(*)::int`,
      })
      .from(users);

    let query = baseQuery;
    if (startDate && endDate) {
      query = query.where(and(
        gte(users.createdAt, new Date(startDate)),
        lte(users.createdAt, new Date(endDate + 'T23:59:59.999Z'))
      ));
    }

    const result = await query
      .groupBy(sql`DATE_TRUNC('day', ${users.createdAt})`)
      .orderBy(sql`DATE_TRUNC('day', ${users.createdAt})`);

    return result.map(row => ({
      date: row.date,
      count: row.count
    }));
  }

  async getCampaignStatusChart(startDate?: string, endDate?: string): Promise<{ status: string; count: number; label: string }[]> {
    const baseQuery = db
      .select({
        status: campaigns.status,
        count: sql<number>`count(*)::int`,
      })
      .from(campaigns);

    let query = baseQuery;
    if (startDate && endDate) {
      query = query.where(and(
        gte(campaigns.createdAt, new Date(startDate)),
        lte(campaigns.createdAt, new Date(endDate + 'T23:59:59.999Z'))
      ));
    }

    const result = await query
      .groupBy(campaigns.status)
      .orderBy(campaigns.status);

    // Add localized labels for campaign statuses
    const statusLabels: Record<string, string> = {
      'draft': '초안',
      'active': '진행중',
      'paused': '일시정지',
      'completed': '완료',
      'urgent': '긴급',
      'cancelled': '취소됨'
    };

    return result.map(row => ({
      status: row.status || 'unknown',
      count: row.count,
      label: statusLabels[row.status || ''] || row.status || 'Unknown'
    }));
  }

  async getReviewSubmissionsChart(startDate?: string, endDate?: string): Promise<{ date: string; count: number }[]> {
    const baseQuery = db
      .select({
        date: sql<string>`DATE_TRUNC('day', ${reviews.createdAt})::date`,
        count: sql<number>`count(*)::int`,
      })
      .from(reviews);

    let query = baseQuery;
    if (startDate && endDate) {
      query = query.where(and(
        gte(reviews.createdAt, new Date(startDate)),
        lte(reviews.createdAt, new Date(endDate + 'T23:59:59.999Z'))
      ));
    }

    const result = await query
      .groupBy(sql`DATE_TRUNC('day', ${reviews.createdAt})`)
      .orderBy(sql`DATE_TRUNC('day', ${reviews.createdAt})`);

    return result.map(row => ({
      date: row.date,
      count: row.count
    }));
  }

  async getRatingDistributionChart(startDate?: string, endDate?: string): Promise<{ rating: string; count: number }[]> {
    const baseQuery = db
      .select({
        rating: reviews.overallRating,
        count: sql<number>`count(*)::int`,
      })
      .from(reviews);

    let query = baseQuery;
    if (startDate && endDate) {
      query = query.where(and(
        gte(reviews.createdAt, new Date(startDate)),
        lte(reviews.createdAt, new Date(endDate + 'T23:59:59.999Z'))
      ));
    }

    const result = await query
      .groupBy(reviews.overallRating)
      .orderBy(reviews.overallRating);

    return result.map(row => ({
      rating: row.rating?.toString() || '0',
      count: row.count
    }));
  }

  async getCampaignCreationChart(startDate?: string, endDate?: string): Promise<{ month: string; count: number }[]> {
    const baseQuery = db
      .select({
        month: sql<string>`TO_CHAR(DATE_TRUNC('month', ${campaigns.createdAt}), 'YYYY-MM')`,
        count: sql<number>`count(*)::int`,
      })
      .from(campaigns);

    let query = baseQuery;
    if (startDate && endDate) {
      query = query.where(and(
        gte(campaigns.createdAt, new Date(startDate)),
        lte(campaigns.createdAt, new Date(endDate + 'T23:59:59.999Z'))
      ));
    }

    const result = await query
      .groupBy(sql`DATE_TRUNC('month', ${campaigns.createdAt})`)
      .orderBy(sql`DATE_TRUNC('month', ${campaigns.createdAt})`);

    return result.map(row => ({
      month: row.month,
      count: row.count
    }));
  }

  // Advanced metrics operations
  async getTimeSeriesMetrics(startDate: Date, endDate: Date, interval: 'day' | 'week' | 'month'): Promise<{
    date: string;
    userCount: number;
    reviewCount: number;
    voteCount: number;
    campaignCount: number;
    applicationCount: number;
  }[]> {
    const truncFunction = interval === 'day' ? 'day' : interval === 'week' ? 'week' : 'month';
    
    // Get user metrics with date truncation
    const userMetrics = await db
      .select({
        date: sql<string>`TO_CHAR(DATE_TRUNC('${sql.raw(truncFunction)}', ${users.createdAt}), 'YYYY-MM-DD')`,
        count: sql<number>`count(*)::int`,
      })
      .from(users)
      .where(and(
        gte(users.createdAt, startDate),
        lte(users.createdAt, endDate),
        eq(users.profileCompleted, true)
      ))
      .groupBy(sql`DATE_TRUNC('${sql.raw(truncFunction)}', ${users.createdAt})`)
      .orderBy(sql`DATE_TRUNC('${sql.raw(truncFunction)}', ${users.createdAt})`);

    // Get review metrics
    const reviewMetrics = await db
      .select({
        date: sql<string>`TO_CHAR(DATE_TRUNC('${sql.raw(truncFunction)}', ${reviews.createdAt}), 'YYYY-MM-DD')`,
        count: sql<number>`count(*)::int`,
      })
      .from(reviews)
      .where(and(
        gte(reviews.createdAt, startDate),
        lte(reviews.createdAt, endDate)
      ))
      .groupBy(sql`DATE_TRUNC('${sql.raw(truncFunction)}', ${reviews.createdAt})`)
      .orderBy(sql`DATE_TRUNC('${sql.raw(truncFunction)}', ${reviews.createdAt})`);

    // Get vote metrics
    const voteMetrics = await db
      .select({
        date: sql<string>`TO_CHAR(DATE_TRUNC('${sql.raw(truncFunction)}', ${reviewVotes.createdAt}), 'YYYY-MM-DD')`,
        count: sql<number>`count(*)::int`,
      })
      .from(reviewVotes)
      .where(and(
        gte(reviewVotes.createdAt, startDate),
        lte(reviewVotes.createdAt, endDate)
      ))
      .groupBy(sql`DATE_TRUNC('${sql.raw(truncFunction)}', ${reviewVotes.createdAt})`)
      .orderBy(sql`DATE_TRUNC('${sql.raw(truncFunction)}', ${reviewVotes.createdAt})`);

    // Get campaign metrics
    const campaignMetrics = await db
      .select({
        date: sql<string>`TO_CHAR(DATE_TRUNC('${sql.raw(truncFunction)}', ${campaigns.createdAt}), 'YYYY-MM-DD')`,
        count: sql<number>`count(*)::int`,
      })
      .from(campaigns)
      .where(and(
        gte(campaigns.createdAt, startDate),
        lte(campaigns.createdAt, endDate)
      ))
      .groupBy(sql`DATE_TRUNC('${sql.raw(truncFunction)}', ${campaigns.createdAt})`)
      .orderBy(sql`DATE_TRUNC('${sql.raw(truncFunction)}', ${campaigns.createdAt})`);

    // Get application metrics
    const applicationMetrics = await db
      .select({
        date: sql<string>`TO_CHAR(DATE_TRUNC('${sql.raw(truncFunction)}', ${campaignAssignments.createdAt}), 'YYYY-MM-DD')`,
        count: sql<number>`count(*)::int`,
      })
      .from(campaignAssignments)
      .where(and(
        gte(campaignAssignments.createdAt, startDate),
        lte(campaignAssignments.createdAt, endDate)
      ))
      .groupBy(sql`DATE_TRUNC('${sql.raw(truncFunction)}', ${campaignAssignments.createdAt})`)
      .orderBy(sql`DATE_TRUNC('${sql.raw(truncFunction)}', ${campaignAssignments.createdAt})`);

    // Create a map of all dates to merge data
    const dateMap = new Map<string, any>();
    
    // Initialize with all dates in range
    const current = new Date(startDate);
    while (current <= endDate) {
      const dateStr = current.toISOString().split('T')[0];
      dateMap.set(dateStr, {
        date: dateStr,
        userCount: 0,
        reviewCount: 0,
        voteCount: 0,
        campaignCount: 0,
        applicationCount: 0,
      });
      
      if (interval === 'day') {
        current.setDate(current.getDate() + 1);
      } else if (interval === 'week') {
        current.setDate(current.getDate() + 7);
      } else {
        current.setMonth(current.getMonth() + 1);
      }
    }

    // Merge metrics data
    userMetrics.forEach(m => {
      const existing = dateMap.get(m.date);
      if (existing) existing.userCount = m.count;
    });

    reviewMetrics.forEach(m => {
      const existing = dateMap.get(m.date);
      if (existing) existing.reviewCount = m.count;
    });

    voteMetrics.forEach(m => {
      const existing = dateMap.get(m.date);
      if (existing) existing.voteCount = m.count;
    });

    campaignMetrics.forEach(m => {
      const existing = dateMap.get(m.date);
      if (existing) existing.campaignCount = m.count;
    });

    applicationMetrics.forEach(m => {
      const existing = dateMap.get(m.date);
      if (existing) existing.applicationCount = m.count;
    });

    return Array.from(dateMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  }

  async getUserTierDistribution(): Promise<{
    tier: string;
    count: number;
    percentage: number;
  }[]> {
    const tierCounts = await db
      .select({
        tier: userPoints.tierLevel,
        count: sql<number>`count(*)::int`,
      })
      .from(userPoints)
      .leftJoin(users, eq(userPoints.userId, users.id))
      .where(eq(users.profileCompleted, true))
      .groupBy(userPoints.tierLevel);

    const total = tierCounts.reduce((sum, tier) => sum + tier.count, 0);

    return tierCounts.map(tier => ({
      tier: tier.tier || 'bronze',
      count: tier.count,
      percentage: total > 0 ? Math.round((tier.count / total) * 100) : 0,
    })).sort((a, b) => {
      // Sort by tier order: bronze, silver, gold, platinum, diamond
      const tierOrder = { bronze: 1, silver: 2, gold: 3, platinum: 4, diamond: 5 };
      return (tierOrder[a.tier as keyof typeof tierOrder] || 0) - (tierOrder[b.tier as keyof typeof tierOrder] || 0);
    });
  }

  async getTopReviews(limit: number): Promise<{
    reviewId: string;
    userId: string;
    userName: string;
    productName: string;
    helpfulVotes: number;
    rating: number;
    createdAt: string;
    reviewText: string;
  }[]> {
    const topReviews = await db
      .select({
        reviewId: reviews.id,
        userId: reviews.userId,
        userName: sql<string>`CONCAT(${users.firstName}, ' ', ${users.lastName})`,
        productName: products.name,
        helpfulVotes: reviews.helpfulCount,
        rating: reviews.overallRating,
        createdAt: reviews.createdAt,
        reviewText: reviews.overallReview,
      })
      .from(reviews)
      .leftJoin(users, eq(reviews.userId, users.id))
      .leftJoin(products, eq(reviews.productId, products.id))
      .where(isNotNull(reviews.helpfulCount))
      .orderBy(desc(reviews.helpfulCount), desc(reviews.createdAt))
      .limit(limit);

    return topReviews.map(review => ({
      reviewId: review.reviewId,
      userId: review.userId,
      userName: review.userName || 'Anonymous',
      productName: review.productName || 'Unknown Product',
      helpfulVotes: review.helpfulVotes || 0,
      rating: review.rating || 0,
      createdAt: review.createdAt?.toISOString() || '',
      reviewText: review.reviewText ? review.reviewText.substring(0, 100) + (review.reviewText.length > 100 ? '...' : '') : '',
    }));
  }

  async getInfluentialCrew(limit: number): Promise<{
    userId: string;
    userName: string;
    tier: string;
    verryPoints: number;
    totalReviews: number;
    totalHelpfulVotes: number;
    averageRating: number;
    influenceScore: number;
  }[]> {
    const influentialCrew = await db
      .select({
        userId: users.id,
        userName: sql<string>`CONCAT(${users.firstName}, ' ', ${users.lastName})`,
        tier: userPoints.tierLevel,
        verryPoints: userPoints.totalPoints,
        totalReviews: sql<number>`count(${reviews.id})::int`,
        totalHelpfulVotes: sql<number>`COALESCE(sum(${reviews.helpfulCount}), 0)::int`,
        averageRating: sql<number>`COALESCE(avg(${reviews.overallRating}), 0)::numeric`,
      })
      .from(users)
      .leftJoin(userPoints, eq(users.id, userPoints.userId))
      .leftJoin(reviews, eq(users.id, reviews.userId))
      .where(eq(users.profileCompleted, true))
      .groupBy(users.id, users.firstName, users.lastName, userPoints.tierLevel, userPoints.totalPoints)
      .orderBy(desc(userPoints.totalPoints))
      .limit(limit);

    return influentialCrew.map(crew => {
      // Calculate influence score: weighted combination of points, reviews, and helpful votes
      const pointsWeight = (crew.verryPoints || 0) * 0.4;
      const reviewsWeight = (crew.totalReviews || 0) * 10;
      const votesWeight = (crew.totalHelpfulVotes || 0) * 5;
      const ratingWeight = (parseFloat(crew.averageRating?.toString() || '0')) * 20;
      
      const influenceScore = Math.round(pointsWeight + reviewsWeight + votesWeight + ratingWeight);

      return {
        userId: crew.userId,
        userName: crew.userName || 'Anonymous',
        tier: crew.tier || 'bronze',
        verryPoints: crew.verryPoints || 0,
        totalReviews: crew.totalReviews || 0,
        totalHelpfulVotes: crew.totalHelpfulVotes || 0,
        averageRating: parseFloat(crew.averageRating?.toString() || '0'),
        influenceScore,
      };
    }).sort((a, b) => b.influenceScore - a.influenceScore);
  }

  async getCampaignPerformance(startDate?: Date, endDate?: Date): Promise<{
    campaignId: string;
    campaignName: string;
    status: string;
    applicationsCount: number;
    reviewsCount: number;
    averageRating: number;
    completionRate: number;
  }[]> {
    let baseQuery = db
      .select({
        campaignId: campaigns.id,
        campaignName: campaigns.name,
        status: campaigns.status,
        applicationsCount: sql<number>`count(${campaignAssignments.id})::int`,
        reviewsCount: sql<number>`count(${reviews.id})::int`,
        averageRating: sql<number>`COALESCE(avg(${reviews.overallRating}), 0)::numeric`,
        completedAssignments: sql<number>`count(CASE WHEN ${campaignAssignments.status} = 'completed' THEN 1 END)::int`,
      })
      .from(campaigns)
      .leftJoin(campaignAssignments, eq(campaigns.id, campaignAssignments.campaignId))
      .leftJoin(reviews, eq(campaignAssignments.id, reviews.assignmentId))
      .groupBy(campaigns.id, campaigns.name, campaigns.status);

    if (startDate && endDate) {
      baseQuery = baseQuery.where(and(
        gte(campaigns.createdAt, startDate),
        lte(campaigns.createdAt, endDate)
      ));
    }

    const results = await baseQuery.orderBy(desc(sql`count(${campaignAssignments.id})`));

    return results.map(result => ({
      campaignId: result.campaignId,
      campaignName: result.campaignName,
      status: result.status,
      applicationsCount: result.applicationsCount,
      reviewsCount: result.reviewsCount,
      averageRating: parseFloat(result.averageRating?.toString() || '0'),
      completionRate: result.applicationsCount > 0 
        ? Math.round((result.completedAssignments / result.applicationsCount) * 100)
        : 0,
    }));
  }

  async getDashboardSummary(): Promise<{
    totalUsers: number;
    totalReviews: number;
    totalVotes: number;
    activeCampaigns: number;
    pendingApplications: number;
    recentActivity: {
      type: string;
      timestamp: string;
      description: string;
    }[];
    trends: {
      usersGrowth: number;
      reviewsGrowth: number;
      votesGrowth: number;
    };
  }> {
    // Get current totals
    const [totalUsersResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(eq(users.profileCompleted, true));

    const [totalReviewsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(reviews);

    const [totalVotesResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(reviewVotes);

    const [activeCampaignsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(campaigns)
      .where(eq(campaigns.status, 'active'));

    const [pendingApplicationsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(campaignAssignments)
      .where(eq(campaignAssignments.status, 'invited'));

    // Calculate growth trends (last 30 days vs previous 30 days)
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    // Current period (last 30 days)
    const [currentUsersResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(and(
        gte(users.createdAt, thirtyDaysAgo),
        eq(users.profileCompleted, true)
      ));

    const [currentReviewsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(reviews)
      .where(gte(reviews.createdAt, thirtyDaysAgo));

    const [currentVotesResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(reviewVotes)
      .where(gte(reviewVotes.createdAt, thirtyDaysAgo));

    // Previous period (30-60 days ago)
    const [previousUsersResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(and(
        gte(users.createdAt, sixtyDaysAgo),
        lte(users.createdAt, thirtyDaysAgo),
        eq(users.profileCompleted, true)
      ));

    const [previousReviewsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(reviews)
      .where(and(
        gte(reviews.createdAt, sixtyDaysAgo),
        lte(reviews.createdAt, thirtyDaysAgo)
      ));

    const [previousVotesResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(reviewVotes)
      .where(and(
        gte(reviewVotes.createdAt, sixtyDaysAgo),
        lte(reviewVotes.createdAt, thirtyDaysAgo)
      ));

    // Calculate growth percentages
    const calculateGrowth = (current: number, previous: number): number => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return Math.round(((current - previous) / previous) * 100);
    };

    // Get recent activity
    const recentActivity: any[] = [];

    // Recent user joins
    const recentUsers = await db
      .select({
        firstName: users.firstName,
        lastName: users.lastName,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(and(
        gte(users.createdAt, new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)),
        eq(users.profileCompleted, true)
      ))
      .orderBy(desc(users.createdAt))
      .limit(3);

    recentUsers.forEach(user => {
      recentActivity.push({
        type: 'user_joined',
        timestamp: user.createdAt?.toISOString() || '',
        description: `${user.firstName} ${user.lastName} joined the crew`,
      });
    });

    // Recent reviews
    const recentReviews = await db
      .select({
        userName: sql<string>`CONCAT(${users.firstName}, ' ', ${users.lastName})`,
        productName: products.name,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .leftJoin(users, eq(reviews.userId, users.id))
      .leftJoin(products, eq(reviews.productId, products.id))
      .where(gte(reviews.createdAt, new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)))
      .orderBy(desc(reviews.createdAt))
      .limit(3);

    recentReviews.forEach(review => {
      recentActivity.push({
        type: 'review_created',
        timestamp: review.createdAt?.toISOString() || '',
        description: `${review.userName} reviewed ${review.productName}`,
      });
    });

    // Sort recent activity by timestamp
    recentActivity.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return {
      totalUsers: totalUsersResult.count || 0,
      totalReviews: totalReviewsResult.count || 0,
      totalVotes: totalVotesResult.count || 0,
      activeCampaigns: activeCampaignsResult.count || 0,
      pendingApplications: pendingApplicationsResult.count || 0,
      recentActivity: recentActivity.slice(0, 5),
      trends: {
        usersGrowth: calculateGrowth(currentUsersResult.count || 0, previousUsersResult.count || 0),
        reviewsGrowth: calculateGrowth(currentReviewsResult.count || 0, previousReviewsResult.count || 0),
        votesGrowth: calculateGrowth(currentVotesResult.count || 0, previousVotesResult.count || 0),
      },
    };
  }

  // Skin Quiz operations
  async getActiveSkinQuiz(): Promise<SkinQuiz | undefined> {
    const [quiz] = await db
      .select()
      .from(skinQuizzes)
      .where(
        and(
          eq(skinQuizzes.isActive, true),
          sql`${skinQuizzes.validFrom} <= NOW()`,
          sql`(${skinQuizzes.validUntil} IS NULL OR ${skinQuizzes.validUntil} >= NOW())`
        )
      )
      .orderBy(desc(skinQuizzes.createdAt))
      .limit(1);
    return quiz;
  }

  async getSkinQuizQuestions(quizId: string): Promise<SkinQuizQuestion[]> {
    return await db
      .select()
      .from(skinQuizQuestions)
      .where(eq(skinQuizQuestions.quizId, quizId))
      .orderBy(skinQuizQuestions.displayOrder);
  }

  async getUserSkinQuizStatus(userId: string, quizId: string): Promise<{ hasCompleted: boolean; lastResponse?: SkinQuizResult }> {
    const [result] = await db
      .select()
      .from(skinQuizResults)
      .where(
        and(
          eq(skinQuizResults.userId, userId),
          eq(skinQuizResults.quizId, quizId)
        )
      )
      .orderBy(desc(skinQuizResults.completedAt))
      .limit(1);
    
    return {
      hasCompleted: !!result,
      lastResponse: result
    };
  }

  async saveSkinQuizResponses(responses: Omit<SkinQuizResponse, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<SkinQuizResponse[]> {
    if (responses.length === 0) return [];
    
    return await db
      .insert(skinQuizResponses)
      .values(responses)
      .onConflictDoUpdate({
        target: [skinQuizResponses.userId, skinQuizResponses.questionId],
        set: {
          response: sql`EXCLUDED.response`,
          responseText: sql`EXCLUDED.response_text`,
          updatedAt: new Date(),
        },
      })
      .returning();
  }

  async generateSkinQuizResult(userId: string, quizId: string, responses: SkinQuizResponse[]): Promise<SkinQuizResult> {
    // Simple implementation for now - can be enhanced with actual AI analysis
    const profileChanges = this.analyzeProfileChanges(responses);
    const confidenceScore = this.calculateConfidenceScore(responses);
    const resultSummary = this.generateResultSummary(profileChanges);
    
    const [result] = await db
      .insert(skinQuizResults)
      .values({
        userId,
        quizId,
        profileChanges,
        confidenceScore,
        pointsAwarded: 50, // Default points for quiz completion
        resultSummary,
      })
      .returning();
    
    return result;
  }

  private analyzeProfileChanges(responses: SkinQuizResponse[]): any {
    // 히어로 성분 찾기 퀴즈 결과 분석
    const primaryConcernResponse = responses.find(r => r.response && 
      ["칙칙하고 얼룩덜룩한 피부 톤", "세수만 하면 붉어지는 민감함", "점점 신경 쓰이는 잔주름과 탄력"].includes(r.response)
    );
    
    const textureResponse = responses.find(r => r.response && 
      ["속부터 차오르는 듯한 '물광' 피부", "벨벳처럼 부드럽고 '보송'한 마무리"].includes(r.response)
    );

    let heroIngredient = "vitamin_c";
    let skinConcerns = ["brightening"];
    
    if (primaryConcernResponse) {
      switch (primaryConcernResponse.response) {
        case "칙칙하고 얼룩덜룩한 피부 톤":
          heroIngredient = "vitamin_c";
          skinConcerns = ["brightening", "dark_spots"];
          break;
        case "세수만 하면 붉어지는 민감함":
          heroIngredient = "cica";
          skinConcerns = ["sensitivity", "redness"];
          break;
        case "점점 신경 쓰이는 잔주름과 탄력":
          heroIngredient = "retinol";
          skinConcerns = ["aging", "elasticity"];
          break;
      }
    }

    return {
      heroIngredient: { ingredient: heroIngredient, confidence: 95 },
      skinConcerns: { 
        added: skinConcerns, 
        removed: [],
        confidence: 90 
      },
      texturePreference: textureResponse?.response || null
    };
  }

  private calculateConfidenceScore(responses: SkinQuizResponse[]): number {
    // 2개 필수 질문 모두 답변했으면 높은 신뢰도
    const requiredAnswers = responses.filter(r => r.response && r.response.length > 0).length;
    return requiredAnswers >= 2 ? 95 : requiredAnswers * 40;
  }

  private generateResultSummary(profileChanges: any): any {
    const heroIngredient = profileChanges.heroIngredient?.ingredient;
    
    const personas = {
      vitamin_c: {
        title: "비타민C 광채 특공대",
        description: "칙칙한 피부 톤을 환하게 밝히는 당신의 임무! 감귤류 추출물이 함유된 제품으로 세상을 빛내주세요.",
        highlights: [
          "비타민C로 피부 톤 개선",
          "브라이트닝 케어 전문가",
          "안티옥시던트 효과로 피부 보호"
        ]
      },
      cica: {
        title: "시카(CICA) 평화유지군",
        description: "붉게 성난 피부를 잠재우는 당신은 진정한 평화의 수호자! 병풀 추출물로 피부에 안정을 되찾아주세요.",
        highlights: [
          "시카 성분으로 진정 케어",
          "민감성 피부 진정 전문가",
          "항염 효과로 트러블 완화"
        ]
      },
      retinol: {
        title: "레티놀 시간구조대",
        description: "시간의 흐름에 맞서는 당신은 피부의 히어로! 레티놀 성분으로 탄력 있는 내일을 지켜주세요.",
        highlights: [
          "레티놀로 안티에이징 케어",
          "주름 개선 및 탄력 강화",
          "세포 재생력 향상"
        ]
      }
    };

    return personas[heroIngredient] || personas.vitamin_c;
  }
}

export const storage = new DatabaseStorage();

// Initialize with seed data for development
async function initializeSeedData() {
  try {
    // Check if campaigns already exist
    const existingCampaigns = await storage.getCampaigns();
    if (existingCampaigns.length > 0) {
      return; // Already seeded
    }

    // Create sample brands first
    const brand1 = await storage.createBrand({
      name: "Beauty Lab",
      description: "Innovation in skincare technology",
      logoUrl: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=200&h=200&fit=crop",
      website: "https://beautylab.kr",
      country: "South Korea",
      isActive: true,
    });

    const brand2 = await storage.createBrand({
      name: "Seoul Skincare",
      description: "Premium K-beauty for sensitive skin",
      logoUrl: "https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?w=200&h=200&fit=crop",
      website: "https://seoulskincare.com",
      country: "South Korea",
      isActive: true,
    });

    const brand3 = await storage.createBrand({
      name: "K-Beauty Co",
      description: "Authentic Korean cosmetics",
      logoUrl: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=200&h=200&fit=crop",
      website: "https://kbeautyco.kr",
      country: "South Korea",
      isActive: true,
    });

    const brand4 = await storage.createBrand({
      name: "Premium Care",
      description: "Luxury anti-aging solutions",
      logoUrl: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=200&h=200&fit=crop",
      website: "https://premiumcare.kr",
      country: "South Korea",
      isActive: true,
    });

    const brand5 = await storage.createBrand({
      name: "Gentle Touch",
      description: "Hypoallergenic skincare for sensitive skin",
      logoUrl: "https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?w=200&h=200&fit=crop",
      website: "https://gentletouch.kr",
      country: "South Korea",
      isActive: true,
    });

    // Create sample products with brand references
    const product1 = await storage.createProduct({
      brandId: brand1.id,
      name: "Glow Serum",
      description: "A radiant vitamin C serum",
      category: "Skincare",
      imageUrl: "https://images.unsplash.com/photo-1617897903246-719242758050?w=300&h=300&fit=crop",
      targetSkinTypes: ["dry", "normal"],
      targetConcerns: ["dullness", "anti-aging"]
    });

    const product2 = await storage.createProduct({
      brandId: brand2.id,
      name: "Hydrating Cream",
      description: "Deep moisturizing face cream",
      category: "Skincare", 
      imageUrl: "https://images.unsplash.com/photo-1596755389378-c31d21fd1273?w=300&h=300&fit=crop",
      targetSkinTypes: ["dry", "sensitive"],
      targetConcerns: ["hydration", "barrier-repair"]
    });

    const product3 = await storage.createProduct({
      brandId: brand3.id,
      name: "BB Cushion",
      description: "Natural coverage BB cushion",
      category: "Makeup",
      imageUrl: "https://images.unsplash.com/photo-1587467512961-120760940315?w=300&h=300&fit=crop", 
      targetSkinTypes: ["normal", "oily"],
      targetConcerns: ["coverage", "sun-protection"]
    });

    // Create sample campaigns
    const now = new Date();
    const startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // 7 days ago
    const endDate = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000); // 14 days from now

    await storage.createCampaign({
      name: "Glow Serum Discovery",
      description: "Experience the power of vitamin C for radiant skin",
      productId: product1.id,
      brandId: brand1.id,
      surveyFormId: null,
      status: "active",
      brand: "Beauty Lab", // Legacy field for backward compatibility
      region: "Global",
      perks: ["Free full-size product", "Early access to new launches"],
      slotsTotal: 50,
      slotsRemaining: 42,
      applicationStart: startDate,
      applicationEnd: endDate,
      testingPeriodDays: 14,
      bannerImageUrl: "https://images.unsplash.com/photo-1570554886111-e80fcca6a029?w=800&h=400&fit=crop",
      internalNotes: null,
      targetingConditions: null,
      totalApplicants: 0,
      totalInvited: 0,
      totalAccepted: 0,
      totalCompleted: 0,
      reviewSubmissionRate: 0
    });

    await storage.createCampaign({
      name: "Hydration Heroes",
      description: "Test our most moisturizing cream for dry skin",
      productId: product2.id,
      brandId: brand2.id,
      surveyFormId: null,
      status: "active", 
      brand: "Seoul Skincare", // Legacy field for backward compatibility
      region: "North America",
      perks: ["Exclusive skincare kit", "1-on-1 consultation"],
      slotsTotal: 30,
      slotsRemaining: 25,
      applicationStart: startDate,
      applicationEnd: endDate,
      testingPeriodDays: 21,
      bannerImageUrl: "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=800&h=400&fit=crop",
      internalNotes: null,
      targetingConditions: null,
      totalApplicants: 0,
      totalInvited: 0,
      totalAccepted: 0,
      totalCompleted: 0,
      reviewSubmissionRate: 0
    });

    await storage.createCampaign({
      name: "Perfect Match Foundation",
      description: "Find your perfect shade with our new BB cushion",
      productId: product3.id,
      brandId: brand3.id,
      surveyFormId: null,
      status: "active",
      brand: "K-Beauty Co", // Legacy field for backward compatibility
      region: "Asia Pacific", 
      perks: ["Custom shade matching", "Makeup artist tips"],
      slotsTotal: 75,
      slotsRemaining: 67,
      applicationStart: startDate,
      applicationEnd: endDate,
      testingPeriodDays: 10,
      bannerImageUrl: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&h=400&fit=crop",
      internalNotes: null,
      targetingConditions: null,
      totalApplicants: 0,
      totalInvited: 0,
      totalAccepted: 0,
      totalCompleted: 0,
      reviewSubmissionRate: 0
    });

    await storage.createCampaign({
      name: "Anti-Aging Innovation",
      description: "Revolutionary age-defying serum testing program",
      productId: product1.id,
      brandId: brand4.id,
      surveyFormId: null,
      status: "urgent",
      brand: "Premium Care", // Legacy field for backward compatibility
      region: "Europe",
      perks: ["Full skincare regimen", "Dermatologist consultation"], 
      slotsTotal: 20,
      slotsRemaining: 3,
      applicationStart: startDate,
      applicationEnd: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
      testingPeriodDays: 28,
      bannerImageUrl: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800&h=400&fit=crop",
      internalNotes: null,
      targetingConditions: null,
      totalApplicants: 0,
      totalInvited: 0,
      totalAccepted: 0,
      totalCompleted: 0,
      reviewSubmissionRate: 0
    });

    await storage.createCampaign({
      name: "Sensitive Skin Solutions",
      description: "Gentle care for sensitive and reactive skin",
      productId: product2.id,
      brandId: brand5.id,
      surveyFormId: null,
      status: "active",
      brand: "Gentle Touch", // Legacy field for backward compatibility
      region: "Global",
      perks: ["Hypoallergenic product set", "Skin sensitivity guide"],
      slotsTotal: 40,
      slotsRemaining: 35,
      applicationStart: startDate,
      applicationEnd: endDate,
      testingPeriodDays: 14,
      bannerImageUrl: "https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?w=800&h=400&fit=crop",
      internalNotes: null,
      targetingConditions: null,
      totalApplicants: 0,
      totalInvited: 0,
      totalAccepted: 0,
      totalCompleted: 0,
      reviewSubmissionRate: 0
    });

    // Create sample skin quiz
    const existingQuizzes = await db.select().from(skinQuizzes).limit(1);
    if (existingQuizzes.length === 0) {
      // Create "나의 스킨케어 히어로 성분 찾기" Quiz
      const now = new Date();
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
      
      const [skinQuiz] = await db.insert(skinQuizzes).values({
        title: "나의 스킨케어 히어로 성분 찾기",
        description: "간단한 2개 질문으로 당신만의 뷰티 페르소나를 발견하고, 피부 고민을 해결할 히어로 성분을 찾아보세요!",
        type: "monthly",
        maxRewardPoints: 50,
        validFrom: now,
        validUntil: nextMonth,
        isActive: true,
      }).returning();

      // Create quiz questions - 히어로 성분 찾기 퀴즈
      const questions = [
        {
          quizId: skinQuiz.id,
          questionText: "요즘 거울을 볼 때, 딱 한 가지만 해결할 수 있다면 무엇을 없애고 싶나요?",
          questionType: "single_choice" as const,
          options: [
            "칙칙하고 얼룩덜룩한 피부 톤",
            "세수만 하면 붉어지는 민감함",
            "점점 신경 쓰이는 잔주름과 탄력"
          ],
          displayOrder: 1,
          category: "primary_concern",
          isRequired: true,
        },
        {
          quizId: skinQuiz.id,
          questionText: "어떤 스킨케어 마무리를 가장 좋아하세요?",
          questionType: "single_choice" as const,
          options: [
            "속부터 차오르는 듯한 '물광' 피부",
            "벨벳처럼 부드럽고 '보송'한 마무리"
          ],
          displayOrder: 2,
          category: "texture_preference",
          isRequired: true,
        },
      ];

      for (const question of questions) {
        await db.insert(skinQuizQuestions).values(question);
      }

    }

  } catch (error) {
  }
}

// Initialize seed data
initializeSeedData();
