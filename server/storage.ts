import {
  users,
  products,
  campaigns,
  campaignAssignments,
  reviews,
  type User,
  type UpsertUser,
  type Product,
  type Campaign,
  type CampaignAssignment,
  type Review,
  type ProfileSetup,
  type ShippingAddress,
  type ReviewSubmission,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Profile operations
  updateUserProfile(userId: string, profile: ProfileSetup): Promise<User>;
  
  // Product operations
  createProduct(product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product>;
  getProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  updateProduct(id: string, product: Partial<Product>): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  
  // Campaign operations
  createCampaign(campaign: Omit<Campaign, 'id' | 'createdAt' | 'updatedAt'>): Promise<Campaign>;
  getCampaigns(): Promise<Campaign[]>;
  getCampaign(id: string): Promise<Campaign | undefined>;
  
  // Campaign assignment operations
  createCampaignAssignment(assignment: Omit<CampaignAssignment, 'id' | 'createdAt' | 'updatedAt'>): Promise<CampaignAssignment>;
  getCampaignAssignments(): Promise<CampaignAssignment[]>;
  getUserCampaignAssignments(userId: string): Promise<CampaignAssignment[]>;
  getCampaignAssignment(id: string): Promise<CampaignAssignment | undefined>;
  verifyAssignmentOwnership(assignmentId: string, userId: string): Promise<boolean>;
  updateCampaignAssignmentStatus(id: string, status: string, additionalData?: any): Promise<CampaignAssignment>;
  updateShippingAddress(assignmentId: string, address: ShippingAddress): Promise<CampaignAssignment>;
  
  // Review operations
  createReview(review: Omit<Review, 'id' | 'createdAt' | 'updatedAt'>): Promise<Review>;
  getReviews(): Promise<Review[]>;
  getReviewsByProduct(productId: string): Promise<Review[]>;
  
  // Admin operations
  getCrewMembers(filters?: { location?: string; skinType?: string }): Promise<User[]>;
  getSubmissionResults(): Promise<Review[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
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

  // Campaign assignment operations
  async createCampaignAssignment(assignment: Omit<CampaignAssignment, 'id' | 'createdAt' | 'updatedAt'>): Promise<CampaignAssignment> {
    const [newAssignment] = await db.insert(campaignAssignments).values(assignment).returning();
    return newAssignment;
  }

  async getCampaignAssignments(): Promise<CampaignAssignment[]> {
    return await db.select().from(campaignAssignments);
  }

  async getUserCampaignAssignments(userId: string): Promise<CampaignAssignment[]> {
    return await db.select().from(campaignAssignments).where(eq(campaignAssignments.userId, userId));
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

  // Review operations
  async createReview(review: Omit<Review, 'id' | 'createdAt' | 'updatedAt'>): Promise<Review> {
    const [newReview] = await db.insert(reviews).values(review).returning();
    
    // Update campaign assignment status
    await this.updateCampaignAssignmentStatus(review.assignmentId, 'review_submitted');
    
    return newReview;
  }

  async getReviews(): Promise<Review[]> {
    return await db.select().from(reviews);
  }

  async getReviewsByProduct(productId: string): Promise<Review[]> {
    return await db.select().from(reviews).where(eq(reviews.productId, productId));
  }

  // Admin operations
  async getCrewMembers(filters?: { location?: string; skinType?: string }): Promise<User[]> {
    let whereConditions: any[] = [eq(users.profileCompleted, true)];
    
    if (filters?.skinType) {
      whereConditions.push(eq(users.skinType, filters.skinType));
    }
    
    if (filters?.location) {
      whereConditions.push(eq(users.state, filters.location));
    }
    
    return await db.select().from(users).where(and(...whereConditions));
  }

  async getSubmissionResults(): Promise<Review[]> {
    return await db.select().from(reviews);
  }
}

export const storage = new DatabaseStorage();
