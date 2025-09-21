import {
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
import { IStorage } from "./storage";
import { 
  db, 
  collections, 
  firestoreHelpers, 
  runTransaction,
  queryHelpers,
  FirestoreError,
  type FirestoreUser,
  type FirestoreCampaign,
  type FirestoreReview
} from "./firestore";
import { gamificationService } from "./gamificationService";

export class FirestoreStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    try {
      const doc = await db.collection(collections.users).doc(id).get();
      if (!doc.exists) return undefined;
      
      const data = doc.data() as FirestoreUser;
      return this.convertFirestoreUser(data, doc.id);
    } catch (error) {
      throw new FirestoreError(`Failed to get user: ${id}`, 'get-user-error', error as Error);
    }
  }

  async updateUser(id: string, userData: Partial<User>): Promise<User> {
    try {
      const userRef = db.collection(collections.users).doc(id);
      const updateData = firestoreHelpers.withTimestamps(userData, true);
      
      await userRef.update(updateData);
      
      const updatedDoc = await userRef.get();
      if (!updatedDoc.exists) {
        throw new Error('User not found after update');
      }
      
      const data = updatedDoc.data() as FirestoreUser;
      return this.convertFirestoreUser(data, updatedDoc.id);
    } catch (error) {
      throw new FirestoreError(`Failed to update user: ${id}`, 'update-user-error', error as Error);
    }
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    try {
      const snapshot = await db.collection(collections.users)
        .where('email', '==', email)
        .limit(1)
        .get();
      
      if (snapshot.empty) return undefined;
      
      const doc = snapshot.docs[0];
      const data = doc.data() as FirestoreUser;
      return this.convertFirestoreUser(data, doc.id);
    } catch (error) {
      throw new FirestoreError(`Failed to get user by email: ${email}`, 'get-user-by-email-error', error as Error);
    }
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    try {
      const userRef = db.collection(collections.users).doc(userData.id!);
      const userDoc = await userRef.get();
      
      const firestoreData: Partial<FirestoreUser> = {
        email: userData.email || undefined,
        firstName: userData.firstName || undefined,
        lastName: userData.lastName || undefined,
        profileImageUrl: userData.profileImageUrl || undefined,
        skinType: userData.skinType || undefined,
        skinConcerns: userData.skinConcerns || undefined,
        birthYear: userData.birthYear || undefined,
        birthMonth: userData.birthMonth || undefined,
        country: userData.country || undefined,
        state: userData.state || undefined,
        city: userData.city || undefined,
        streetAddress: userData.streetAddress || undefined,
        postalCode: userData.postalCode || undefined,
        addressVerified: userData.addressVerified || undefined,
        addressVerifiedAt: userData.addressVerifiedAt ? firestoreHelpers.dateToTimestamp(userData.addressVerifiedAt) : undefined,
        profileCompleted: userData.profileCompleted || undefined,
        isAdmin: userData.isAdmin || undefined,
        isBanned: userData.isBanned || undefined,
        bannedAt: userData.bannedAt ? firestoreHelpers.dateToTimestamp(userData.bannedAt) : undefined,
        accountStatus: (userData.accountStatus as 'active' | 'suspended' | 'pending' | 'restricted') || 'active',
        roles: userData.roles || undefined,
      };

      if (userDoc.exists) {
        // Update existing user
        await userRef.update(firestoreHelpers.withTimestamps(firestoreData, true));
      } else {
        // Create new user
        await userRef.set(firestoreHelpers.withTimestamps(firestoreData, false));
      }

      const updatedDoc = await userRef.get();
      const updatedData = updatedDoc.data() as FirestoreUser;
      return this.convertFirestoreUser(updatedData, updatedDoc.id);
    } catch (error) {
      throw new FirestoreError(`Failed to upsert user: ${userData.id}`, 'upsert-user-error', error as Error);
    }
  }

  async updateUserProfile(userId: string, profile: ProfileSetup): Promise<User> {
    try {
      const userRef = db.collection(collections.users).doc(userId);
      const updateData: Partial<FirestoreUser> = {
        ...profile,
        profileCompleted: true,
      };

      await userRef.update(firestoreHelpers.withTimestamps(updateData, true));
      
      const updatedDoc = await userRef.get();
      if (!updatedDoc.exists) {
        throw new FirestoreError(`User not found: ${userId}`, 'user-not-found');
      }

      const updatedData = updatedDoc.data() as FirestoreUser;
      return this.convertFirestoreUser(updatedData, updatedDoc.id);
    } catch (error) {
      throw new FirestoreError(`Failed to update user profile: ${userId}`, 'update-profile-error', error as Error);
    }
  }

  // Brand operations
  async createBrand(brand: Omit<Brand, 'id' | 'createdAt' | 'updatedAt'>): Promise<Brand> {
    try {
      const brandRef = db.collection(collections.brands).doc();
      const brandData = firestoreHelpers.withTimestamps({
        name: brand.name,
        description: brand.description,
        logoUrl: brand.logoUrl,
        website: brand.website,
        country: brand.country || 'South Korea',
        isActive: brand.isActive ?? true,
      });

      await brandRef.set(brandData);
      
      const createdDoc = await brandRef.get();
      const createdData = createdDoc.data();
      return this.convertFirestoreBrand(createdData, createdDoc.id);
    } catch (error) {
      throw new FirestoreError(`Failed to create brand`, 'create-brand-error', error as Error);
    }
  }

  async getBrands(): Promise<Brand[]> {
    try {
      const snapshot = await db.collection(collections.brands)
        .where('isActive', '==', true)
        .get();
      
      return snapshot.docs.map(doc => 
        this.convertFirestoreBrand(doc.data(), doc.id)
      );
    } catch (error) {
      throw new FirestoreError(`Failed to get brands`, 'get-brands-error', error as Error);
    }
  }

  async getBrand(id: string): Promise<Brand | undefined> {
    try {
      const doc = await db.collection(collections.brands).doc(id).get();
      if (!doc.exists) return undefined;
      
      return this.convertFirestoreBrand(doc.data(), doc.id);
    } catch (error) {
      throw new FirestoreError(`Failed to get brand: ${id}`, 'get-brand-error', error as Error);
    }
  }

  async updateBrand(id: string, brand: Partial<Brand>): Promise<Brand> {
    try {
      const brandRef = db.collection(collections.brands).doc(id);
      await brandRef.update(firestoreHelpers.withTimestamps(brand, true));
      
      const updatedDoc = await brandRef.get();
      if (!updatedDoc.exists) {
        throw new FirestoreError(`Brand not found: ${id}`, 'brand-not-found');
      }

      return this.convertFirestoreBrand(updatedDoc.data(), updatedDoc.id);
    } catch (error) {
      throw new FirestoreError(`Failed to update brand: ${id}`, 'update-brand-error', error as Error);
    }
  }

  async deleteBrand(id: string): Promise<void> {
    try {
      const brandRef = db.collection(collections.brands).doc(id);
      await brandRef.update(firestoreHelpers.withTimestamps({
        isActive: false
      }, true));
    } catch (error) {
      throw new FirestoreError(`Failed to delete brand: ${id}`, 'delete-brand-error', error as Error);
    }
  }

  // Campaign operations
  async createCampaign(campaign: Omit<Campaign, 'id' | 'createdAt' | 'updatedAt'>): Promise<Campaign> {
    try {
      // Get brand and product info for denormalization
      const [brand, product] = await Promise.all([
        this.getBrand(campaign.brandId),
        this.getProduct(campaign.productId)
      ]);

      const campaignRef = db.collection(collections.campaigns).doc();
      const campaignData: Partial<FirestoreCampaign> = {
        name: campaign.name,
        brandId: campaign.brandId,
        brandName: brand?.name || undefined, // Denormalized
        productId: campaign.productId,
        productName: product?.name || undefined, // Denormalized
        description: campaign.description || undefined,
        internalNotes: campaign.internalNotes || undefined,
        status: campaign.status || 'draft',
        region: campaign.region,
        perks: campaign.perks || undefined,
        slotsTotal: campaign.slotsTotal,
        slotsRemaining: campaign.slotsRemaining || campaign.slotsTotal,
        applicationStart: firestoreHelpers.dateToTimestamp(campaign.applicationStart)!,
        applicationEnd: firestoreHelpers.dateToTimestamp(campaign.applicationEnd)!,
        bannerImageUrl: campaign.bannerImageUrl || undefined,
        testingPeriodDays: campaign.testingPeriodDays || undefined,
        targetingConditions: campaign.targetingConditions,
        totalApplicants: 0,
        totalInvited: 0,
        totalAccepted: 0,
        totalCompleted: 0,
        reviewSubmissionRate: 0,
        isPremium: campaign.isPremium || undefined,
        requiredTier: campaign.requiredTier || undefined,
        requiredVerry: campaign.requiredVerry || undefined,
      };

      await campaignRef.set(firestoreHelpers.withTimestamps(campaignData));
      
      const createdDoc = await campaignRef.get();
      return this.convertFirestoreCampaign(createdDoc.data() as FirestoreCampaign, createdDoc.id);
    } catch (error) {
      throw new FirestoreError(`Failed to create campaign`, 'create-campaign-error', error as Error);
    }
  }

  async getCampaigns(): Promise<Campaign[]> {
    try {
      const snapshot = await db.collection(collections.campaigns)
        .orderBy('createdAt', 'desc')
        .get();
      
      return snapshot.docs.map(doc => 
        this.convertFirestoreCampaign(doc.data() as FirestoreCampaign, doc.id)
      );
    } catch (error) {
      throw new FirestoreError(`Failed to get campaigns`, 'get-campaigns-error', error as Error);
    }
  }

  async getCampaign(id: string): Promise<Campaign | undefined> {
    try {
      const doc = await db.collection(collections.campaigns).doc(id).get();
      if (!doc.exists) return undefined;
      
      const data = doc.data() as FirestoreCampaign;
      return this.convertFirestoreCampaign(data, doc.id);
    } catch (error) {
      throw new FirestoreError(`Failed to get campaign: ${id}`, 'get-campaign-error', error as Error);
    }
  }

  async updateCampaign(id: string, campaign: Partial<Campaign>): Promise<Campaign> {
    try {
      const campaignRef = db.collection(collections.campaigns).doc(id);
      
      // If updating brandId or productId, get updated denormalized data
      const updates: any = { ...campaign };
      if (campaign.brandId || campaign.productId) {
        const [brand, product] = await Promise.all([
          campaign.brandId ? this.getBrand(campaign.brandId) : undefined,
          campaign.productId ? this.getProduct(campaign.productId) : undefined,
        ]);
        
        if (brand) updates.brandName = brand.name;
        if (product) updates.productName = product.name;
      }

      // Convert date fields to timestamps
      if (campaign.applicationStart) {
        updates.applicationStart = firestoreHelpers.dateToTimestamp(campaign.applicationStart);
      }
      if (campaign.applicationEnd) {
        updates.applicationEnd = firestoreHelpers.dateToTimestamp(campaign.applicationEnd);
      }

      await campaignRef.update(firestoreHelpers.withTimestamps(updates, true));
      
      const updatedDoc = await campaignRef.get();
      if (!updatedDoc.exists) {
        throw new FirestoreError(`Campaign not found: ${id}`, 'campaign-not-found');
      }

      return this.convertFirestoreCampaign(updatedDoc.data() as FirestoreCampaign, updatedDoc.id);
    } catch (error) {
      throw new FirestoreError(`Failed to update campaign: ${id}`, 'update-campaign-error', error as Error);
    }
  }

  async deleteCampaign(id: string): Promise<void> {
    try {
      // Check for dependencies first
      const { canDelete } = await this.checkCampaignDependencies(id);
      if (!canDelete) {
        throw new FirestoreError(`Cannot delete campaign with dependencies: ${id}`, 'campaign-has-dependencies');
      }

      await db.collection(collections.campaigns).doc(id).delete();
    } catch (error) {
      throw new FirestoreError(`Failed to delete campaign: ${id}`, 'delete-campaign-error', error as Error);
    }
  }

  async checkCampaignDependencies(id: string): Promise<{ canDelete: boolean; dependencies: string[] }> {
    try {
      const assignmentsSnapshot = await db.collection(collections.campaignAssignments)
        .where('campaignId', '==', id)
        .limit(10)
        .get();

      const dependencies = assignmentsSnapshot.docs.map(doc => 
        `Assignment (${doc.data().status}): ${doc.id}`
      );

      return {
        canDelete: dependencies.length === 0,
        dependencies
      };
    } catch (error) {
      throw new FirestoreError(`Failed to check campaign dependencies: ${id}`, 'check-dependencies-error', error as Error);
    }
  }

  // Apply to campaign with atomic transaction
  async applyToCampaign(campaignId: string, userId: string): Promise<CampaignAssignment> {
    try {
      return await runTransaction(async (transaction) => {
        const campaignRef = db.collection(collections.campaigns).doc(campaignId);
        const campaignDoc = await transaction.get(campaignRef);
        
        if (!campaignDoc.exists) {
          throw new Error("Campaign not found");
        }

        const campaign = campaignDoc.data() as FirestoreCampaign;
        
        // Check if user has already applied
        const existingAssignmentSnapshot = await db.collection(collections.campaignAssignments)
          .where('campaignId', '==', campaignId)
          .where('userId', '==', userId)
          .get();

        if (!existingAssignmentSnapshot.empty) {
          throw new Error("이미 신청하신 캠페인입니다."); // "You have already applied to this campaign."
        }

        // Check participation history
        const participationSnapshot = await db.collection(collections.participationHistory)
          .where('userId', '==', userId)
          .where('campaignId', '==', campaignId)
          .get();

        if (!participationSnapshot.empty) {
          throw new Error("이미 참여하신 캠페인입니다."); // "You have already participated in this campaign."
        }

        // Check remaining slots
        if ((campaign.slotsRemaining || 0) <= 0) {
          throw new Error("No remaining slots for this campaign");
        }

        // Check application window
        const now = new Date();
        const appStart = campaign.applicationStart.toDate();
        const appEnd = campaign.applicationEnd.toDate();
        
        if (now < appStart || now > appEnd) {
          throw new Error("Application window is not open");
        }

        // Check premium campaign eligibility
        if (campaign.isPremium || campaign.requiredTier || (campaign.requiredVerry && campaign.requiredVerry > 0)) {
          const userStatus = await gamificationService.getUserGamificationStatus(userId);
          const isEligible = checkCampaignEligibility(
            userStatus.currentTier,
            userStatus.totalPoints,
            campaign.requiredTier || null,
            campaign.requiredVerry || 0
          );
          
          if (!isEligible) {
            const errorDetails = {
              isPremium: Boolean(campaign.isPremium),
              requiredTier: campaign.requiredTier,
              requiredVerry: campaign.requiredVerry || 0,
              userTier: userStatus.currentTier,
              userPoints: userStatus.totalPoints,
            };
            throw new Error(`Premium campaign eligibility not met: ${JSON.stringify(errorDetails)}`);
          }
        }

        // Create assignment
        const assignmentRef = db.collection(collections.campaignAssignments).doc();
        const assignmentData = {
          campaignId,
          userId,
          status: 'invited',
          assignedAt: firestoreHelpers.dateToTimestamp(new Date())!,
        };

        transaction.set(assignmentRef, firestoreHelpers.withTimestamps(assignmentData));

        // Update campaign counters
        transaction.update(campaignRef, {
          slotsRemaining: firestoreHelpers.increment(-1),
          totalApplicants: firestoreHelpers.increment(1),
          updatedAt: firestoreHelpers.dateToTimestamp(new Date())!,
        });

        return {
          id: assignmentRef.id,
          ...assignmentData,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as CampaignAssignment;
      });
    } catch (error) {
      if (error instanceof Error) {
        throw new FirestoreError(`Failed to apply to campaign: ${error.message}`, 'apply-campaign-error', error);
      }
      throw new FirestoreError(`Failed to apply to campaign`, 'apply-campaign-error', error as Error);
    }
  }

  // Helper methods for data conversion
  private convertFirestoreUser(data: any, id: string): User {
    return {
      id,
      email: data.email,
      firstName: data.firstName,
      lastName: data.lastName,
      profileImageUrl: data.profileImageUrl,
      skinType: data.skinType,
      skinConcerns: data.skinConcerns,
      birthYear: data.birthYear,
      birthMonth: data.birthMonth,
      country: data.country,
      state: data.state,
      city: data.city,
      streetAddress: data.streetAddress,
      postalCode: data.postalCode,
      addressVerified: data.addressVerified,
      addressVerifiedAt: firestoreHelpers.timestampToDate(data.addressVerifiedAt),
      profileCompleted: data.profileCompleted,
      isAdmin: data.isAdmin,
      isBanned: data.isBanned,
      bannedAt: firestoreHelpers.timestampToDate(data.bannedAt),
      accountStatus: data.accountStatus || 'active',
      roles: data.roles,
      createdAt: firestoreHelpers.timestampToDate(data.createdAt),
      updatedAt: firestoreHelpers.timestampToDate(data.updatedAt),
    };
  }

  private convertFirestoreBrand(data: any, id: string): Brand {
    return {
      id,
      name: data.name,
      description: data.description,
      logoUrl: data.logoUrl,
      website: data.website,
      country: data.country,
      isActive: data.isActive,
      createdAt: firestoreHelpers.timestampToDate(data.createdAt),
      updatedAt: firestoreHelpers.timestampToDate(data.updatedAt),
    };
  }

  private convertFirestoreCampaign(data: FirestoreCampaign, id: string): Campaign {
    return {
      id,
      brand: data.brandName || null,
      name: data.name,
      brandId: data.brandId,
      productId: data.productId,
      description: data.description || null,
      internalNotes: data.internalNotes || null,
      status: data.status,
      region: data.region,
      perks: data.perks || null,
      slotsTotal: data.slotsTotal,
      slotsRemaining: data.slotsRemaining || null,
      applicationStart: firestoreHelpers.timestampToDate(data.applicationStart)!,
      applicationEnd: firestoreHelpers.timestampToDate(data.applicationEnd)!,
      bannerImageUrl: data.bannerImageUrl || null,
      testingPeriodDays: data.testingPeriodDays || null,
      targetingConditions: data.targetingConditions,
      totalApplicants: data.totalApplicants || null,
      totalInvited: data.totalInvited || null,
      totalAccepted: data.totalAccepted || null,
      totalCompleted: data.totalCompleted || null,
      reviewSubmissionRate: data.reviewSubmissionRate || null,
      isPremium: data.isPremium || null,
      requiredTier: data.requiredTier || null,
      requiredVerry: data.requiredVerry || null,
      surveyFormId: null, // Add missing field
      createdAt: firestoreHelpers.timestampToDate(data.createdAt),
      updatedAt: firestoreHelpers.timestampToDate(data.updatedAt),
    };
  }

  // Placeholder implementations for remaining methods
  // These will be implemented progressively

  async createProduct(product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
    try {
      const productRef = db.collection(collections.products).doc();
      const productData = firestoreHelpers.withTimestamps({
        name: product.name,
        brandId: product.brandId,
        description: product.description,
        category: product.category,
        targetSkinTypes: product.targetSkinTypes,
        targetConcerns: product.targetConcerns,
        imageUrl: product.imageUrl,
      });

      await productRef.set(productData);
      
      const createdDoc = await productRef.get();
      const createdData = createdDoc.data();
      return {
        id: createdDoc.id,
        name: createdData?.name,
        brandId: createdData?.brandId,
        description: createdData?.description,
        category: createdData?.category,
        targetSkinTypes: createdData?.targetSkinTypes,
        targetConcerns: createdData?.targetConcerns,
        imageUrl: createdData?.imageUrl,
        createdAt: firestoreHelpers.timestampToDate(createdData?.createdAt),
        updatedAt: firestoreHelpers.timestampToDate(createdData?.updatedAt),
      };
    } catch (error) {
      throw new FirestoreError(`Failed to create product`, 'create-product-error', error as Error);
    }
  }

  async getProducts(): Promise<Product[]> {
    try {
      const snapshot = await db.collection(collections.products).get();
      
      return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          name: data.name,
          brandId: data.brandId,
          description: data.description,
          category: data.category,
          targetSkinTypes: data.targetSkinTypes,
          targetConcerns: data.targetConcerns,
          imageUrl: data.imageUrl,
          createdAt: firestoreHelpers.timestampToDate(data.createdAt),
          updatedAt: firestoreHelpers.timestampToDate(data.updatedAt),
        };
      });
    } catch (error) {
      throw new FirestoreError(`Failed to get products`, 'get-products-error', error as Error);
    }
  }

  async getProduct(id: string): Promise<Product | undefined> {
    // Quick implementation needed for campaign creation
    try {
      const doc = await db.collection(collections.products).doc(id).get();
      if (!doc.exists) return undefined;
      
      const data = doc.data();
      return {
        id: doc.id,
        name: data?.name,
        brandId: data?.brandId,
        description: data?.description,
        category: data?.category,
        targetSkinTypes: data?.targetSkinTypes,
        targetConcerns: data?.targetConcerns,
        imageUrl: data?.imageUrl,
        createdAt: firestoreHelpers.timestampToDate(data?.createdAt),
        updatedAt: firestoreHelpers.timestampToDate(data?.updatedAt),
      };
    } catch (error) {
      throw new FirestoreError(`Failed to get product: ${id}`, 'get-product-error', error as Error);
    }
  }

  // Additional placeholder methods that need to be implemented
  async updateProduct(id: string, product: Partial<Product>): Promise<Product> { throw new Error('Method not implemented'); }
  async deleteProduct(id: string): Promise<void> { throw new Error('Method not implemented'); }
  async checkProductDependencies(id: string): Promise<{ canDelete: boolean; dependencies: string[] }> { throw new Error('Method not implemented'); }
  
  async listCampaigns(filters?: CampaignFilters): Promise<any[]> {
    try {
      let query = db.collection(collections.campaigns)
        .where('status', '==', 'active');
      
      if (filters?.region) {
        query = query.where('region', '==', filters.region);
      }
      
      const snapshot = await query
        .orderBy('createdAt', 'desc')
        .get();
      
      return snapshot.docs.map(doc => {
        const data = doc.data() as FirestoreCampaign;
        return this.convertFirestoreCampaign(data, doc.id);
      });
    } catch (error) {
      throw new FirestoreError(`Failed to list campaigns`, 'list-campaigns-error', error as Error);
    }
  }
  async listBrands(): Promise<string[]> {
    try {
      const snapshot = await db.collection(collections.brands)
        .where('isActive', '==', true)
        .get();
      
      return snapshot.docs.map(doc => doc.data().name).filter(name => name);
    } catch (error) {
      throw new FirestoreError(`Failed to list brands`, 'list-brands-error', error as Error);
    }
  }
  
  async createCampaignAssignment(assignment: Omit<CampaignAssignment, 'id' | 'createdAt' | 'updatedAt'>): Promise<CampaignAssignment> { throw new Error('Method not implemented'); }
  async getCampaignAssignments(): Promise<CampaignAssignment[]> { throw new Error('Method not implemented'); }
  async getUserCampaignAssignments(userId: string): Promise<CampaignAssignment[]> {
    try {
      const snapshot = await db.collection(collections.campaignAssignments)
        .where('userId', '==', userId)
        .orderBy('createdAt', 'desc')
        .get();
      
      return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          campaignId: data.campaignId,
          userId: data.userId,
          status: data.status,
          shippingAddress: data.shippingAddress || null,
          assignedAt: firestoreHelpers.timestampToDate(data.assignedAt),
          acceptedAt: firestoreHelpers.timestampToDate(data.acceptedAt),
          shippingConfirmedAt: firestoreHelpers.timestampToDate(data.shippingConfirmedAt),
          reviewSubmittedAt: firestoreHelpers.timestampToDate(data.reviewSubmittedAt),
          completedAt: firestoreHelpers.timestampToDate(data.completedAt),
          createdAt: firestoreHelpers.timestampToDate(data.createdAt),
          updatedAt: firestoreHelpers.timestampToDate(data.updatedAt),
        };
      });
    } catch (error) {
      throw new FirestoreError(`Failed to get user campaign assignments: ${userId}`, 'get-user-assignments-error', error as Error);
    }
  }
  async getCampaignAssignment(id: string): Promise<CampaignAssignment | undefined> { 
    try {
      const doc = await db.collection(collections.campaignAssignments).doc(id).get();
      if (!doc.exists) return undefined;
      
      const data = doc.data();
      return {
        id: doc.id,
        campaignId: data?.campaignId,
        userId: data?.userId,
        status: data?.status,
        shippingAddress: data?.shippingAddress || null,
        assignedAt: firestoreHelpers.timestampToDate(data?.assignedAt),
        acceptedAt: firestoreHelpers.timestampToDate(data?.acceptedAt),
        shippingConfirmedAt: firestoreHelpers.timestampToDate(data?.shippingConfirmedAt),
        reviewSubmittedAt: firestoreHelpers.timestampToDate(data?.reviewSubmittedAt),
        completedAt: firestoreHelpers.timestampToDate(data?.completedAt),
        createdAt: firestoreHelpers.timestampToDate(data?.createdAt),
        updatedAt: firestoreHelpers.timestampToDate(data?.updatedAt),
      };
    } catch (error) {
      throw new FirestoreError(`Failed to get campaign assignment: ${id}`, 'get-assignment-error', error as Error);
    }
  }
  
  async verifyAssignmentOwnership(assignmentId: string, userId: string): Promise<boolean> { 
    try {
      const doc = await db.collection(collections.campaignAssignments).doc(assignmentId).get();
      return doc.exists && doc.data()?.userId === userId;
    } catch (error) {
      return false;
    }
  }
  
  async updateCampaignAssignmentStatus(id: string, status: string, additionalData?: any): Promise<CampaignAssignment> { 
    try {
      const assignmentRef = db.collection(collections.campaignAssignments).doc(id);
      const updateData = { status, ...additionalData };
      await assignmentRef.update(firestoreHelpers.withTimestamps(updateData, true));
      
      const updatedDoc = await assignmentRef.get();
      const data = updatedDoc.data();
      return {
        id: updatedDoc.id,
        campaignId: data?.campaignId,
        userId: data?.userId,
        status: data?.status,
        shippingAddress: data?.shippingAddress || null,
        assignedAt: firestoreHelpers.timestampToDate(data?.assignedAt),
        acceptedAt: firestoreHelpers.timestampToDate(data?.acceptedAt),
        shippingConfirmedAt: firestoreHelpers.timestampToDate(data?.shippingConfirmedAt),
        reviewSubmittedAt: firestoreHelpers.timestampToDate(data?.reviewSubmittedAt),
        completedAt: firestoreHelpers.timestampToDate(data?.completedAt),
        createdAt: firestoreHelpers.timestampToDate(data?.createdAt),
        updatedAt: firestoreHelpers.timestampToDate(data?.updatedAt),
      };
    } catch (error) {
      throw new FirestoreError(`Failed to update assignment status: ${id}`, 'update-assignment-error', error as Error);
    }
  }
  
  async updateShippingAddress(assignmentId: string, address: ShippingAddress): Promise<CampaignAssignment> { 
    return this.updateCampaignAssignmentStatus(assignmentId, 'shipping_confirmed', { shippingAddress: address });
  }
  
  async createCampaignInvitation(invitation: InsertCampaignInvitation): Promise<CampaignInvitation> { 
    try {
      const invitationRef = db.collection(collections.campaignInvitations).doc();
      const invitationData = firestoreHelpers.withTimestamps({
        campaignId: invitation.campaignId,
        userId: invitation.userId,
        status: invitation.status || 'pending',
        expiresAt: invitation.expiresAt ? firestoreHelpers.dateToTimestamp(invitation.expiresAt) : firestoreHelpers.dateToTimestamp(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)),
        uniqueLink: invitation.uniqueLink,
        invitationData: invitation.invitationData,
        sentAt: firestoreHelpers.dateToTimestamp(new Date()),
        acceptedAt: null,
        completedAt: null,
      });
      
      await invitationRef.set(invitationData);
      
      const createdDoc = await invitationRef.get();
      const data = createdDoc.data();
      return {
        id: createdDoc.id,
        campaignId: data?.campaignId,
        userId: data?.userId,
        status: data?.status,
        expiresAt: firestoreHelpers.timestampToDate(data?.expiresAt),
        uniqueLink: data?.uniqueLink,
        invitationData: data?.invitationData,
        sentAt: firestoreHelpers.timestampToDate(data?.sentAt),
        acceptedAt: firestoreHelpers.timestampToDate(data?.acceptedAt),
        completedAt: firestoreHelpers.timestampToDate(data?.completedAt),
        createdAt: firestoreHelpers.timestampToDate(data?.createdAt),
        updatedAt: firestoreHelpers.timestampToDate(data?.updatedAt),
      };
    } catch (error) {
      throw new FirestoreError(`Failed to create campaign invitation`, 'create-invitation-error', error as Error);
    }
  }
  
  async getCampaignInvitation(invitationId: string): Promise<CampaignInvitation | undefined> { 
    try {
      const doc = await db.collection(collections.campaignInvitations).doc(invitationId).get();
      if (!doc.exists) return undefined;
      
      const data = doc.data();
      return {
        id: doc.id,
        campaignId: data?.campaignId,
        userId: data?.userId,
        status: data?.status,
        expiresAt: firestoreHelpers.timestampToDate(data?.expiresAt),
        uniqueLink: data?.uniqueLink,
        invitationData: data?.invitationData,
        sentAt: firestoreHelpers.timestampToDate(data?.sentAt),
        acceptedAt: firestoreHelpers.timestampToDate(data?.acceptedAt),
        completedAt: firestoreHelpers.timestampToDate(data?.completedAt),
        createdAt: firestoreHelpers.timestampToDate(data?.createdAt),
        updatedAt: firestoreHelpers.timestampToDate(data?.updatedAt),
      };
    } catch (error) {
      throw new FirestoreError(`Failed to get campaign invitation: ${invitationId}`, 'get-invitation-error', error as Error);
    }
  }
  
  async getCampaignInvitations(campaignId: string): Promise<CampaignInvitation[]> { 
    try {
      const snapshot = await db.collection(collections.campaignInvitations)
        .where('campaignId', '==', campaignId)
        .orderBy('createdAt', 'desc')
        .get();
      
      return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          campaignId: data.campaignId,
          userId: data.userId,
          status: data.status,
          expiresAt: firestoreHelpers.timestampToDate(data.expiresAt),
          uniqueLink: data.uniqueLink,
          invitationData: data.invitationData,
          sentAt: firestoreHelpers.timestampToDate(data.sentAt),
          acceptedAt: firestoreHelpers.timestampToDate(data.acceptedAt),
          completedAt: firestoreHelpers.timestampToDate(data.completedAt),
          createdAt: firestoreHelpers.timestampToDate(data.createdAt),
          updatedAt: firestoreHelpers.timestampToDate(data.updatedAt),
        };
      });
    } catch (error) {
      throw new FirestoreError(`Failed to get campaign invitations: ${campaignId}`, 'get-invitations-error', error as Error);
    }
  }
  // Add missing methods from IStorage interface
  async getCampaignInvitationWithCampaign(invitationId: string): Promise<(CampaignInvitation & { campaign?: Campaign & { product?: Product } }) | undefined> {
    try {
      const invitationDoc = await db.collection(collections.campaignInvitations).doc(invitationId).get();
      if (!invitationDoc.exists) return undefined;
      
      const invitationData = invitationDoc.data();
      const invitation = {
        id: invitationDoc.id,
        campaignId: invitationData?.campaignId,
        userId: invitationData?.userId,
        status: invitationData?.status || 'pending',
        expiresAt: firestoreHelpers.timestampToDate(invitationData?.expiresAt),
        uniqueLink: invitationData?.uniqueLink,
        invitationData: invitationData?.invitationData,
        sentAt: firestoreHelpers.timestampToDate(invitationData?.sentAt),
        acceptedAt: firestoreHelpers.timestampToDate(invitationData?.acceptedAt),
        completedAt: firestoreHelpers.timestampToDate(invitationData?.completedAt),
        createdAt: firestoreHelpers.timestampToDate(invitationData?.createdAt),
        updatedAt: firestoreHelpers.timestampToDate(invitationData?.updatedAt),
      };
      
      // Get campaign with product
      const campaignDoc = await db.collection(collections.campaigns).doc(invitation.campaignId).get();
      if (!campaignDoc.exists) return invitation;
      
      const campaignData = campaignDoc.data() as FirestoreCampaign;
      const campaign = this.convertFirestoreCampaign(campaignData, campaignDoc.id);
      
      // Get product
      const product = await this.getProduct(campaign.productId);
      
      return {
        ...invitation,
        campaign: {
          ...campaign,
          product
        }
      };
    } catch (error) {
      throw new FirestoreError(`Failed to get campaign invitation with campaign: ${invitationId}`, 'get-invitation-with-campaign-error', error as Error);
    }
  }

  async acceptCampaignInvitation(invitationId: string, userId: string): Promise<{ success: boolean; assignmentId?: string; error?: string }> {
    try {
      return await runTransaction(async (transaction) => {
        const invitationRef = db.collection(collections.campaignInvitations).doc(invitationId);
        const invitationDoc = await transaction.get(invitationRef);
        
        if (!invitationDoc.exists) {
          return { success: false, error: 'Invitation not found' };
        }
        
        const invitationData = invitationDoc.data();
        if (invitationData?.userId !== userId) {
          return { success: false, error: 'Unauthorized' };
        }
        
        if (invitationData?.status !== 'pending') {
          return { success: false, error: 'Invitation already processed' };
        }
        
        // Create assignment
        const assignmentRef = db.collection(collections.campaignAssignments).doc();
        const assignmentData = {
          campaignId: invitationData.campaignId,
          userId: userId,
          status: 'accepted',
          acceptedAt: firestoreHelpers.dateToTimestamp(new Date())!,
        };
        
        transaction.set(assignmentRef, firestoreHelpers.withTimestamps(assignmentData));
        
        // Update invitation status
        transaction.update(invitationRef, {
          status: 'accepted',
          updatedAt: firestoreHelpers.dateToTimestamp(new Date())!,
        });
        
        return {
          success: true,
          assignmentId: assignmentRef.id
        };
      });
    } catch (error) {
      throw new FirestoreError(`Failed to accept campaign invitation: ${invitationId}`, 'accept-invitation-error', error as Error);
    }
  }

  async getReviewsWithVotes(limit?: number): Promise<any[]> {
    try {
      let query = db.collection(collections.reviews).orderBy('createdAt', 'desc');
      if (limit) {
        query = query.limit(limit);
      }
      
      const snapshot = await query.get();
      
      // Simple implementation - returning reviews without vote counts for now
      return snapshot.docs.map(doc => {
        const data = doc.data() as FirestoreReview;
        return {
          id: doc.id,
          userId: data.userId,
          assignmentId: data.assignmentId,
          productId: data.productId,
          overallRating: data.overallRating,
          recommendation: data.recommendation,
          satisfactionScore: data.satisfactionScore,
          reviewData: data.reviewData,
          overallReview: data.overallReview,
          photoUrls: data.photoUrls,
          helpfulCount: data.helpfulCount || 0,
          createdAt: firestoreHelpers.timestampToDate(data.createdAt),
          updatedAt: firestoreHelpers.timestampToDate(data.updatedAt),
        };
      });
    } catch (error) {
      throw new FirestoreError(`Failed to get reviews with votes`, 'get-reviews-with-votes-error', error as Error);
    }
  }

  async getAIRecommendations(userId: string, limit?: number): Promise<{ recommendations: (Campaign & { aiScore: number; scoreReasons: Array<{ reason: string; points: number; }>; })[]; totalCampaigns: number; }> {
    try {
      // Simple implementation - get available campaigns and return with mock AI scores
      const snapshot = await db.collection(collections.campaigns)
        .where('status', '==', 'active')
        .orderBy('createdAt', 'desc')
        .limit(limit || 10)
        .get();
      
      const campaigns = snapshot.docs.map(doc => 
        this.convertFirestoreCampaign(doc.data() as FirestoreCampaign, doc.id)
      );
      
      // Add mock AI scoring for now
      const recommendations = campaigns.map(campaign => ({
        ...campaign,
        aiScore: Math.floor(Math.random() * 100) + 1,
        scoreReasons: [
          { reason: 'Matches your skin type', points: 25 },
          { reason: 'Similar to brands you like', points: 20 },
          { reason: 'High campaign rating', points: 15 }
        ]
      }));
      
      return {
        recommendations,
        totalCampaigns: campaigns.length
      };
    } catch (error) {
      throw new FirestoreError(`Failed to get AI recommendations for user: ${userId}`, 'get-ai-recommendations-error', error as Error);
    }
  }

  async updateInvitationStatus(invitationId: string, status: string, userId?: string): Promise<CampaignInvitation> { throw new Error('Method not implemented'); }
  
  async createReview(review: Omit<Review, 'id' | 'createdAt' | 'updatedAt'>): Promise<Review> { throw new Error('Method not implemented'); }
  async getReviews(): Promise<Review[]> { throw new Error('Method not implemented'); }
  async getReviewsByProduct(productId: string): Promise<Review[]> { throw new Error('Method not implemented'); }
  async getReviewById(reviewId: string): Promise<Review | null> { throw new Error('Method not implemented'); }
  
  async createReviewVote(vote: Omit<ReviewVote, 'id' | 'createdAt'>): Promise<ReviewVote | null> { throw new Error('Method not implemented'); }
  async deleteReviewVote(reviewId: string, userId: string): Promise<void> { throw new Error('Method not implemented'); }
  async getReviewVote(reviewId: string, userId: string): Promise<ReviewVote | null> { throw new Error('Method not implemented'); }
  async updateReviewHelpfulCount(reviewId: string, increment: number): Promise<void> { throw new Error('Method not implemented'); }
  
  async createParticipationHistoryRecord(assignmentId: string, reviewId?: string): Promise<void> { throw new Error('Method not implemented'); }
  async getUserParticipationHistory(userId: string): Promise<ParticipationHistory[]> { throw new Error('Method not implemented'); }
  async checkUserCampaignParticipation(userId: string, campaignId: string): Promise<boolean> { 
    try {
      const snapshot = await db.collection(collections.participationHistory)
        .where('userId', '==', userId)
        .where('campaignId', '==', campaignId)
        .limit(1)
        .get();
      
      return !snapshot.empty;
    } catch (error) {
      throw new FirestoreError(`Failed to check participation: ${userId}, ${campaignId}`, 'check-participation-error', error as Error);
    }
  }

  // Campaign invitation operations (duplicate removed)

  async getCampaignInvitations(campaignId: string): Promise<CampaignInvitation[]> {
    try {
      const snapshot = await db.collection(collections.campaignInvitations)
        .where('campaignId', '==', campaignId)
        .orderBy('createdAt', 'desc')
        .get();
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as CampaignInvitation[];
    } catch (error) {
      throw new FirestoreError('Failed to get campaign invitations', 'get-invitations-error', error as Error);
    }
  }

  async getCampaignInvitationByLink(uniqueLink: string): Promise<CampaignInvitation | undefined> {
    try {
      const snapshot = await db.collection(collections.campaignInvitations)
        .where('uniqueLink', '==', uniqueLink)
        .limit(1)
        .get();
      
      if (snapshot.empty) return undefined;
      
      const doc = snapshot.docs[0];
      return {
        id: doc.id,
        ...doc.data()
      } as CampaignInvitation;
    } catch (error) {
      throw new FirestoreError('Failed to get campaign invitation by link', 'get-invitation-by-link-error', error as Error);
    }
  }

  async updateCampaignInvitationStatus(invitationId: string, status: string, statusData?: any): Promise<CampaignInvitation> {
    try {
      const docRef = db.collection(collections.campaignInvitations).doc(invitationId);
      const now = new Date();
      
      const updateData: any = {
        status,
        updatedAt: now
      };

      // Add status-specific timestamps and data
      if (status === 'accepted') {
        updateData.acceptedAt = now;
      } else if (status === 'completed') {
        updateData.completedAt = now;
      }

      if (statusData) {
        updateData.invitationData = statusData;
      }

      await docRef.update(updateData);
      
      const doc = await docRef.get();
      return {
        id: doc.id,
        ...doc.data()
      } as CampaignInvitation;
    } catch (error) {
      throw new FirestoreError('Failed to update campaign invitation status', 'update-invitation-status-error', error as Error);
    }
  }

  async getBrandBasedRecommendations(userId: string, limit?: number): Promise<Campaign[]> { throw new Error('Method not implemented'); }
  async getUserSatisfiedBrands(userId: string): Promise<string[]> { throw new Error('Method not implemented'); }
  async getUserTotalHelpfulVotes(userId: string): Promise<number> {
    try {
      // Count all review votes for this user's reviews
      const userReviewsSnapshot = await db.collection(collections.reviews)
        .where('userId', '==', userId)
        .get();
      
      let totalVotes = 0;
      for (const reviewDoc of userReviewsSnapshot.docs) {
        const reviewData = reviewDoc.data();
        if (reviewData.helpfulCount) {
          totalVotes += reviewData.helpfulCount;
        }
      }
      
      return totalVotes;
    } catch (error) {
      throw new FirestoreError('Failed to get user helpful votes', 'get-helpful-votes-error', error as Error);
    }
  }
  async getReviewAuthor(reviewId: string): Promise<string> { throw new Error('Method not implemented'); }
  
  async getCrewMembers(filters?: { country?: string; skinType?: string }): Promise<User[]> {
    try {
      let query: any = db.collection(collections.users);
      
      // Apply filters
      if (filters?.country) {
        query = query.where('country', '==', filters.country);
      }
      if (filters?.skinType) {
        query = query.where('skinType', '==', filters.skinType);
      }
      
      const snapshot = await query.get();
      
      const users = snapshot.docs.map(doc => {
        const data = doc.data() as FirestoreUser;
        return this.convertFirestoreUser(data, doc.id);
      });
      
      return users;
    } catch (error) {
      throw new FirestoreError('Failed to get crew members', 'get-crew-members-error', error as Error);
    }
  }
  async getSubmissionResults(): Promise<Review[]> { throw new Error('Method not implemented'); }
  async getCampaignMetrics(): Promise<any> { throw new Error('Method not implemented'); }
  async getAdminCampaigns(filters?: any): Promise<any> { throw new Error('Method not implemented'); }
  async getAdminCampaignAssignments(filters?: { status?: string; campaignId?: string; userId?: string; search?: string; limit?: number; offset?: number; }): Promise<any> { throw new Error('Method not implemented'); }
  async markAssignmentAsShipped(assignmentId: string, adminUserId: string): Promise<CampaignAssignment> { throw new Error('Method not implemented'); }
  
  async getAdminUsers(): Promise<User[]> { throw new Error('Method not implemented'); }
  async grantAdminPermission(userId: string): Promise<User> { throw new Error('Method not implemented'); }
  async revokeAdminPermission(userId: string): Promise<User> { throw new Error('Method not implemented'); }
  async searchUsers(query: string): Promise<User[]> { throw new Error('Method not implemented'); }
  async updateUserRole(userId: string, isAdmin: boolean): Promise<User> { throw new Error('Method not implemented'); }
  async banUser(userId: string, reason?: string): Promise<User> { throw new Error('Method not implemented'); }
  async unbanUser(userId: string): Promise<User> { throw new Error('Method not implemented'); }
  
  async getCommunityPosts(filters?: { category?: string }, userId?: string): Promise<any[]> { throw new Error('Method not implemented'); }
  async createCommunityPost(post: InsertCommunityPost): Promise<CommunityPost> { throw new Error('Method not implemented'); }
  async getCommunityComments(postId: string, userId?: string): Promise<any[]> { throw new Error('Method not implemented'); }
  async createCommunityComment(comment: InsertCommunityComment): Promise<CommunityComment> { throw new Error('Method not implemented'); }
  async toggleCommunityPostLike(postId: string, userId: string): Promise<{ liked: boolean; likesCount: number }> { throw new Error('Method not implemented'); }
  async toggleCommunityCommentLike(commentId: string, userId: string): Promise<{ liked: boolean; likesCount: number }> { throw new Error('Method not implemented'); }
  async getCommunityPostOwner(postId: string): Promise<string | undefined> { throw new Error('Method not implemented'); }
  async getCommunityCommentOwner(commentId: string): Promise<string | undefined> { throw new Error('Method not implemented'); }
  
  async createQRCode(qrCode: InsertQRCode): Promise<QRCode> { throw new Error('Method not implemented'); }
  async getQRCodes(): Promise<QRCode[]> { throw new Error('Method not implemented'); }
  async getQRCodeByCode(code: string): Promise<QRCode | undefined> { throw new Error('Method not implemented'); }
  async getQRCode(id: string): Promise<QRCode | undefined> { throw new Error('Method not implemented'); }
  async updateQRCodeUsage(qrCodeId: string, increment?: number): Promise<QRCode> { throw new Error('Method not implemented'); }
  async deactivateQRCode(id: string): Promise<QRCode> { throw new Error('Method not implemented'); }
  async createQRCodeUsage(usage: InsertQRCodeUsage): Promise<QRCodeUsage> { throw new Error('Method not implemented'); }
  async getQRCodeUsage(qrCodeId: string): Promise<QRCodeUsage[]> { throw new Error('Method not implemented'); }
  async markQRCodeUsageAsRegistered(usageId: string, userId: string): Promise<QRCodeUsage> { throw new Error('Method not implemented'); }
  async validateQRCode(code: string): Promise<{ valid: boolean; qrCode?: QRCode; reason?: string }> { throw new Error('Method not implemented'); }
  async consumeQRCode(code: string, userAgent?: string, ipAddress?: string, userId?: string): Promise<QRCodeConsumeResponse> { throw new Error('Method not implemented'); }
  
  async getReportsData(type: 'campaigns' | 'crew' | 'reviews' | 'shipping', filters?: any): Promise<any[]> { throw new Error('Method not implemented'); }
  async getCampaignReportsData(filters?: { dateFrom?: string; dateTo?: string; campaignId?: string; status?: string }): Promise<any[]> { throw new Error('Method not implemented'); }
  async getCrewReportsData(filters?: { dateFrom?: string; dateTo?: string; country?: string; skinType?: string }): Promise<any[]> { throw new Error('Method not implemented'); }
  async getReviewsReportsData(filters?: { dateFrom?: string; dateTo?: string; campaignId?: string; productId?: string }): Promise<any[]> { throw new Error('Method not implemented'); }
  async getShippingReportsData(filters?: { dateFrom?: string; dateTo?: string; status?: string; country?: string }): Promise<any[]> { throw new Error('Method not implemented'); }
  async getReportsMetrics(): Promise<{ totalCampaigns: number; activeCampaigns: number; totalCrewMembers: number; activeCrewMembers: number; totalReviews: number; avgRating: number; completionRate: number; pendingShipments: number; }> { throw new Error('Method not implemented'); }
  
  async getUserGrowthChart(startDate?: string, endDate?: string): Promise<{ date: string; count: number }[]> { throw new Error('Method not implemented'); }
  async getCampaignStatusChart(startDate?: string, endDate?: string): Promise<{ status: string; count: number; label: string }[]> { throw new Error('Method not implemented'); }
  async getReviewSubmissionsChart(startDate?: string, endDate?: string): Promise<{ date: string; count: number }[]> { throw new Error('Method not implemented'); }
  async getRatingDistributionChart(startDate?: string, endDate?: string): Promise<{ rating: string; count: number }[]> { throw new Error('Method not implemented'); }
  async getCampaignCreationChart(startDate?: string, endDate?: string): Promise<{ month: string; count: number }[]> { throw new Error('Method not implemented'); }
  
  async getTimeSeriesMetrics(startDate: Date, endDate: Date, interval: 'day' | 'week' | 'month'): Promise<{ date: string; userCount: number; reviewCount: number; voteCount: number; campaignCount: number; applicationCount: number; }[]> { throw new Error('Method not implemented'); }
  async getUserTierDistribution(): Promise<{ tier: string; count: number; percentage: number; }[]> { throw new Error('Method not implemented'); }
  async getTopReviews(limit: number): Promise<{ reviewId: string; userId: string; userName: string; productName: string; helpfulVotes: number; rating: number; createdAt: string; reviewText: string; }[]> { throw new Error('Method not implemented'); }
  async getInfluentialCrew(limit: number): Promise<{ userId: string; userName: string; tier: string; verryPoints: number; totalReviews: number; totalHelpfulVotes: number; averageRating: number; influenceScore: number; }[]> { throw new Error('Method not implemented'); }
  async getCampaignPerformance(startDate?: Date, endDate?: Date): Promise<{ campaignId: string; campaignName: string; status: string; applicationsCount: number; reviewsCount: number; averageRating: number; completionRate: number; }[]> { throw new Error('Method not implemented'); }
  async getDashboardSummary(): Promise<{ totalUsers: number; totalReviews: number; totalVotes: number; activeCampaigns: number; pendingApplications: number; recentActivity: { type: string; timestamp: string; description: string; }[]; trends: { usersGrowth: number; reviewsGrowth: number; votesGrowth: number; }; }> { throw new Error('Method not implemented'); }
  
  async getActiveSkinQuiz(): Promise<SkinQuiz | undefined> { throw new Error('Method not implemented'); }
  async getSkinQuizQuestions(quizId: string): Promise<SkinQuizQuestion[]> { throw new Error('Method not implemented'); }
  async getUserSkinQuizStatus(userId: string, quizId: string): Promise<{ hasCompleted: boolean; lastResponse?: SkinQuizResult }> { throw new Error('Method not implemented'); }
  async saveSkinQuizResponses(responses: Omit<SkinQuizResponse, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<SkinQuizResponse[]> { throw new Error('Method not implemented'); }
  async generateSkinQuizResult(userId: string, quizId: string, responses: SkinQuizResponse[]): Promise<SkinQuizResult> { throw new Error('Method not implemented'); }
}