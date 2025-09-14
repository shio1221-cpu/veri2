import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import {
  profileSetupSchema,
  shippingAddressSchema,
  reviewSubmissionSchema,
  insertProductSchema,
  insertCampaignSchema,
  insertCommunityPostSchema,
  insertCommunityCommentSchema,
  campaignFiltersSchema,
  campaignListResponseSchema,
  campaignDTOSchema,
  campaignAssignmentDTOSchema,
  userCampaignAssignmentDTOSchema,
  qrCodeGenerationSchema,
  qrCodeValidationSchema,
  type CampaignListResponse,
  type CampaignDTO,
  type CampaignAssignmentDTO,
  type UserCampaignAssignmentDTO,
  type QRCodeGeneration,
  type QRCodeValidation,
} from "@shared/schema";
import QRCode from 'qrcode';
import { gamificationService } from "./gamificationService";
import { z } from "zod";

// CSV conversion helper function
function convertToCSV(data: any[], type: string): string {
  if (!data || data.length === 0) {
    return '';
  }

  // Get headers from the first data object
  const headers = Object.keys(data[0]);
  const csvHeaders = headers.join(',');

  // Convert data to CSV rows
  const csvRows = data.map(item => {
    return headers.map(header => {
      let value = item[header];
      
      // Handle null/undefined values
      if (value === null || value === undefined) {
        value = '';
      }
      
      // Handle arrays (convert to semicolon-separated string)
      if (Array.isArray(value)) {
        value = value.join('; ');
      }
      
      // Handle objects (convert to JSON string)
      if (typeof value === 'object' && value !== null) {
        value = JSON.stringify(value);
      }
      
      // Convert dates to readable format
      if (value instanceof Date) {
        value = value.toISOString().split('T')[0];
      }
      
      // Handle string values - escape quotes and wrap in quotes if contains comma/newline
      if (typeof value === 'string') {
        value = value.replace(/"/g, '""'); // Escape quotes
        if (value.includes(',') || value.includes('\n') || value.includes('"')) {
          value = `"${value}"`; // Wrap in quotes
        }
      }
      
      return value;
    }).join(',');
  });

  return [csvHeaders, ...csvRows].join('\n');
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', async (req: any, res) => {
    try {
      // Return null for unauthenticated users instead of 401
      if (!req.user?.claims?.sub) {
        return res.json(null);
      }
      
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Profile setup
  app.post('/api/profile/setup', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profileData = profileSetupSchema.parse(req.body);
      
      const user = await storage.updateUserProfile(userId, profileData);
      
      // Award points for completing profile
      await gamificationService.awardPoints(userId, "PROFILE_COMPLETED", userId, "profile");
      
      res.json(user);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(400).json({ message: "Failed to update profile" });
    }
  });

  // Admin routes
  app.get('/api/admin/crew-members', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { country, skinType } = req.query;
      const filters: any = {};
      if (country && country !== 'all') filters.country = country as string;
      if (skinType && skinType !== 'all') filters.skinType = skinType as string;

      const crewMembers = await storage.getCrewMembers(filters);
      res.json(crewMembers);
    } catch (error) {
      console.error("Error fetching crew members:", error);
      res.status(500).json({ message: "Failed to fetch crew members" });
    }
  });

  app.get('/api/admin/products', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const products = await storage.getProducts();
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.post('/api/admin/products', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const parsedData = insertProductSchema.parse(req.body);
      const productData = {
        ...parsedData,
        description: req.body.description ?? null,
        targetSkinTypes: req.body.targetSkinTypes ?? null,
        targetConcerns: req.body.targetConcerns ?? null,
        imageUrl: parsedData.imageUrl ?? null
      };
      const product = await storage.createProduct(productData);
      res.json(product);
    } catch (error) {
      console.error("Error creating product:", error);
      res.status(400).json({ message: "Failed to create product" });
    }
  });

  app.put('/api/admin/products/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { id } = req.params;
      const parsedData = insertProductSchema.partial().parse(req.body);
      
      const productData = {
        ...parsedData,
        description: req.body.description ?? null,
        targetSkinTypes: req.body.targetSkinTypes ?? null,
        targetConcerns: req.body.targetConcerns ?? null,
        imageUrl: req.body.imageUrl ?? null
      };
      
      const product = await storage.updateProduct(id, productData);
      res.json(product);
    } catch (error) {
      console.error("Error updating product:", error);
      res.status(400).json({ message: "Failed to update product" });
    }
  });

  app.delete('/api/admin/products/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { id } = req.params;
      
      // Check if product can be deleted (no dependencies)
      const dependencies = await storage.checkProductDependencies(id);
      if (!dependencies.canDelete) {
        return res.status(400).json({ 
          message: "Cannot delete product. It is being used in the following campaigns.", 
          dependencies: dependencies.dependencies 
        });
      }

      await storage.deleteProduct(id);
      res.json({ message: "Product deleted successfully" });
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(400).json({ message: "Failed to delete product" });
    }
  });

  app.post('/api/admin/campaigns', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const parsedData = insertCampaignSchema.parse(req.body);
      const campaignData = {
        ...parsedData,
        description: req.body.description ?? null,
        status: req.body.status ?? "active",
        brand: parsedData.brand ?? null,
        surveyFormId: parsedData.surveyFormId ?? null,
        internalNotes: req.body.internalNotes ?? null,
        testingPeriodDays: req.body.testingPeriodDays ?? null,
        perks: req.body.perks ?? null
      };
      const campaign = await storage.createCampaign(campaignData);
      res.json(campaign);
    } catch (error) {
      console.error("Error creating campaign:", error);
      res.status(400).json({ message: "Failed to create campaign" });
    }
  });

  app.post('/api/admin/campaign-assignments', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { campaignId, userIds } = req.body;
      
      if (!campaignId || !Array.isArray(userIds)) {
        return res.status(400).json({ message: "Campaign ID and user IDs are required" });
      }

      const assignments = [];
      for (const userId of userIds) {
        const assignment = await storage.createCampaignAssignment({
          campaignId,
          userId,
          status: 'invited',
          shippingAddress: null,
          assignedAt: new Date(),
          acceptedAt: null,
          shippingConfirmedAt: null,
          reviewSubmittedAt: null,
          completedAt: null,
        });
        assignments.push(assignment);
      }

      res.json(assignments);
    } catch (error) {
      console.error("Error creating campaign assignments:", error);
      res.status(400).json({ message: "Failed to create campaign assignments" });
    }
  });

  app.get('/api/admin/submission-results', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const reviews = await storage.getSubmissionResults();
      res.json(reviews);
    } catch (error) {
      console.error("Error fetching submission results:", error);
      res.status(500).json({ message: "Failed to fetch submission results" });
    }
  });

  // Campaign Dashboard endpoints
  app.get('/api/admin/campaign-metrics', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const metrics = await storage.getCampaignMetrics();
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching campaign metrics:", error);
      res.status(500).json({ message: "Failed to fetch campaign metrics" });
    }
  });

  app.get('/api/admin/campaigns', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { status, region, brand, search, limit = 50, offset = 0 } = req.query;
      
      const filters: any = {};
      if (status && status !== 'all') filters.status = status as string;
      if (region && region !== 'all') filters.region = region as string;
      if (brand && brand !== 'all') filters.brand = brand as string;
      if (search) filters.search = search as string;

      const result = await storage.getAdminCampaigns({
        ...filters,
        limit: parseInt(limit as string) || 50,
        offset: parseInt(offset as string) || 0,
      });

      res.json(result);
    } catch (error) {
      console.error("Error fetching admin campaigns:", error);
      res.status(500).json({ message: "Failed to fetch campaigns" });
    }
  });

  // QR Code routes
  app.post('/api/admin/qr-codes', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const qrData = qrCodeGenerationSchema.parse(req.body);
      
      // Generate unique QR code
      const code = `vc-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
      
      // Create QR code record
      const qrCode = await storage.createQRCode({
        code,
        type: qrData.type,
        title: qrData.title,
        description: qrData.description,
        data: qrData.data || {},
        createdBy: user.id,
        expiresAt: qrData.expiresAt ? new Date(qrData.expiresAt) : null,
        maxUses: qrData.maxUses || null,
      });

      // Generate QR code image as data URL
      const qrCodeUrl = `${req.protocol}://${req.get('host')}/qr/${code}`;
      const qrCodeDataUrl = await QRCode.toDataURL(qrCodeUrl);

      res.json({ 
        qrCode, 
        qrCodeUrl,
        qrCodeDataUrl 
      });
    } catch (error) {
      console.error("Error creating QR code:", error);
      res.status(400).json({ message: "Failed to create QR code" });
    }
  });

  app.get('/api/admin/qr-codes', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const qrCodes = await storage.getQRCodes();
      
      // Add usage statistics for each QR code
      const qrCodesWithUsage = await Promise.all(
        qrCodes.map(async (qrCode) => {
          const usage = await storage.getQRCodeUsage(qrCode.id);
          return {
            ...qrCode,
            usageCount: usage.length,
            registrationCount: usage.filter(u => u.registrationCompleted).length,
          };
        })
      );

      res.json(qrCodesWithUsage);
    } catch (error) {
      console.error("Error fetching QR codes:", error);
      res.status(500).json({ message: "Failed to fetch QR codes" });
    }
  });

  app.post('/api/qr-codes/validate', async (req, res) => {
    try {
      const { code } = qrCodeValidationSchema.parse(req.body);
      
      const validation = await storage.validateQRCode(code);
      res.json(validation);
    } catch (error) {
      console.error("Error validating QR code:", error);
      res.status(400).json({ message: "Failed to validate QR code" });
    }
  });

  // Reports API endpoints
  // Admin management routes
  app.get('/api/admin/admins', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const adminUsers = await storage.getAdminUsers();
      res.json(adminUsers);
    } catch (error) {
      console.error("Error fetching admin users:", error);
      res.status(500).json({ message: "Failed to fetch admin users" });
    }
  });

  app.post('/api/admin/admins/:userId/grant', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId } = req.params;
      if (!userId) {
        return res.status(400).json({ message: "User ID is required" });
      }

      // Check if the target user exists
      const targetUser = await storage.getUser(userId);
      if (!targetUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const updatedUser = await storage.grantAdminPermission(userId);
      res.json(updatedUser);
    } catch (error) {
      console.error("Error granting admin permission:", error);
      res.status(500).json({ message: "Failed to grant admin permission" });
    }
  });

  app.post('/api/admin/admins/:userId/revoke', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId } = req.params;
      if (!userId) {
        return res.status(400).json({ message: "User ID is required" });
      }

      // Prevent self-revocation
      if (userId === req.user.claims.sub) {
        return res.status(400).json({ message: "Cannot revoke your own admin permissions" });
      }

      // Check if the target user exists
      const targetUser = await storage.getUser(userId);
      if (!targetUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const updatedUser = await storage.revokeAdminPermission(userId);
      res.json(updatedUser);
    } catch (error) {
      console.error("Error revoking admin permission:", error);
      res.status(500).json({ message: "Failed to revoke admin permission" });
    }
  });

  app.get('/api/admin/users/search', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { q: query } = req.query;
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ message: "Search query is required" });
      }

      const users = await storage.searchUsers(query);
      res.json(users);
    } catch (error) {
      console.error("Error searching users:", error);
      res.status(500).json({ message: "Failed to search users" });
    }
  });

  app.get('/api/admin/reports/metrics', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const metrics = await storage.getReportsMetrics();
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching reports metrics:", error);
      res.status(500).json({ message: "Failed to fetch reports metrics" });
    }
  });

  app.get('/api/admin/reports/:type', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { type } = req.params;
      const { format, ...filters } = req.query;

      if (!['campaigns', 'crew', 'reviews', 'shipping'].includes(type)) {
        return res.status(400).json({ message: "Invalid report type" });
      }

      const data = await storage.getReportsData(type as any, filters);

      if (format === 'csv') {
        // Convert data to CSV format
        const csv = convertToCSV(data, type);
        const timestamp = new Date().toISOString().split('T')[0];
        const filename = `vericrew_${type}_report_${timestamp}.csv`;
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(csv);
      } else {
        res.json(data);
      }
    } catch (error) {
      console.error(`Error fetching ${req.params.type} report:`, error);
      res.status(500).json({ message: "Failed to fetch report data" });
    }
  });

  app.post('/api/qr-codes/track', async (req, res) => {
    try {
      const { qrCodeId, ipAddress, userAgent } = req.body;
      
      if (!qrCodeId) {
        return res.status(400).json({ message: "QR code ID is required" });
      }

      const usage = await storage.createQRCodeUsage({
        qrCodeId,
        ipAddress: ipAddress || req.ip,
        userAgent: userAgent || req.get('User-Agent'),
      });

      // Update QR code usage count
      await storage.updateQRCodeUsage(qrCodeId);

      res.json(usage);
    } catch (error) {
      console.error("Error tracking QR code usage:", error);
      res.status(400).json({ message: "Failed to track QR code usage" });
    }
  });

  app.get('/api/qr-codes/:code', async (req, res) => {
    try {
      const { code } = req.params;
      
      const qrCode = await storage.getQRCodeByCode(code);
      
      if (!qrCode) {
        return res.status(404).json({ message: "QR code not found" });
      }

      // Return only public information
      res.json({
        id: qrCode.id,
        code: qrCode.code,
        type: qrCode.type,
        title: qrCode.title,
        description: qrCode.description,
        data: qrCode.data,
        isActive: qrCode.isActive,
        expiresAt: qrCode.expiresAt,
      });
    } catch (error) {
      console.error("Error fetching QR code:", error);
      res.status(500).json({ message: "Failed to fetch QR code" });
    }
  });

  // Crew member routes
  app.get('/api/crew/campaigns', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const assignments = await storage.getUserCampaignAssignments(userId);
      
      // Transform to DTO format with proper date serialization
      const assignmentsDTO: UserCampaignAssignmentDTO[] = assignments.map(assignment => ({
        id: assignment.id,
        campaignId: assignment.campaignId,
        userId: assignment.userId,
        status: assignment.status,
        shippingAddress: assignment.shippingAddress,
        assignedAt: assignment.assignedAt?.toISOString() ?? null,
        acceptedAt: assignment.acceptedAt?.toISOString() || null,
        shippingConfirmedAt: assignment.shippingConfirmedAt?.toISOString() || null,
        reviewSubmittedAt: assignment.reviewSubmittedAt?.toISOString() || null,
        completedAt: assignment.completedAt?.toISOString() || null,
        createdAt: assignment.createdAt?.toISOString() ?? null,
        updatedAt: assignment.updatedAt?.toISOString() ?? null,
        campaign: {
          id: assignment.campaign.id,
          name: assignment.campaign.name,
          description: assignment.campaign.description,
          brand: assignment.campaign.brand,
          region: assignment.campaign.region,
          perks: assignment.campaign.perks,
          slotsTotal: assignment.campaign.slotsTotal,
          slotsRemaining: assignment.campaign.slotsRemaining,
          applicationStart: assignment.campaign.applicationStart.toISOString(),
          applicationEnd: assignment.campaign.applicationEnd.toISOString(),
          bannerImageUrl: assignment.campaign.bannerImageUrl,
          status: assignment.campaign.status,
          testingPeriodDays: assignment.campaign.testingPeriodDays,
          createdAt: assignment.campaign.createdAt.toISOString(),
          product: assignment.campaign.product ? {
            id: assignment.campaign.product.id,
            name: assignment.campaign.product.name,
            category: assignment.campaign.product.category,
            targetSkinTypes: assignment.campaign.product.targetSkinTypes,
            targetConcerns: assignment.campaign.product.targetConcerns,
            imageUrl: assignment.campaign.product.imageUrl,
          } : null,
        },
      }));
      
      res.json(assignmentsDTO);
    } catch (error) {
      console.error("Error fetching user campaigns:", error);
      res.status(500).json({ message: "Failed to fetch campaigns" });
    }
  });

  app.post('/api/crew/accept-campaign', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { assignmentId } = req.body;

      if (!assignmentId) {
        return res.status(400).json({ message: "Assignment ID is required" });
      }

      // Verify assignment ownership
      const isOwner = await storage.verifyAssignmentOwnership(assignmentId, userId);
      if (!isOwner) {
        return res.status(403).json({ message: "Unauthorized: Assignment does not belong to user" });
      }

      const assignment = await storage.updateCampaignAssignmentStatus(assignmentId, 'accepted');
      res.json(assignment);
    } catch (error) {
      console.error("Error accepting campaign:", error);
      res.status(400).json({ message: "Failed to accept campaign" });
    }
  });

  app.post('/api/crew/shipping-address', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { assignmentId } = req.body;
      const shippingData = shippingAddressSchema.parse(req.body.address);

      if (!assignmentId) {
        return res.status(400).json({ message: "Assignment ID is required" });
      }

      // Verify assignment ownership
      const isOwner = await storage.verifyAssignmentOwnership(assignmentId, userId);
      if (!isOwner) {
        return res.status(403).json({ message: "Unauthorized: Assignment does not belong to user" });
      }

      const assignment = await storage.updateShippingAddress(assignmentId, shippingData);
      res.json(assignment);
    } catch (error) {
      console.error("Error updating shipping address:", error);
      res.status(400).json({ message: "Failed to update shipping address" });
    }
  });

  app.post('/api/crew/submit-review', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { assignmentId, productId, ...reviewData } = req.body;
      const review = reviewSubmissionSchema.parse(reviewData);

      if (!assignmentId || !productId) {
        return res.status(400).json({ message: "Assignment ID and Product ID are required" });
      }

      // Verify assignment ownership
      const isOwner = await storage.verifyAssignmentOwnership(assignmentId, userId);
      if (!isOwner) {
        return res.status(403).json({ message: "Unauthorized: Assignment does not belong to user" });
      }

      const submittedReview = await storage.createReview({
        assignmentId,
        userId,
        productId,
        ...review,
        photoUrls: review.photoUrls || null,
      });

      // Award points for submitting review
      await gamificationService.awardPoints(userId, "REVIEW_SUBMITTED", submittedReview.id, "review");

      res.json(submittedReview);
    } catch (error) {
      console.error("Error submitting review:", error);
      res.status(400).json({ message: "Failed to submit review" });
    }
  });

  // Gamification routes
  app.get('/api/gamification/status', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Initialize achievements if not done
      await gamificationService.initializeAchievements();
      
      // Update daily streak
      await gamificationService.updateDailyStreak(userId);
      
      const status = await gamificationService.getUserGamificationStatus(userId);
      res.json(status);
    } catch (error) {
      console.error("Error fetching gamification status:", error);
      res.status(500).json({ message: "Failed to fetch gamification status" });
    }
  });

  app.get('/api/gamification/leaderboard', isAuthenticated, async (req: any, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const leaderboard = await gamificationService.getLeaderboard(limit);
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  // Object storage routes for photo uploads
  // Community routes
  app.get('/api/community/posts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { category } = req.query;
      const filters: any = {};
      if (category && category !== 'all') filters.category = category as string;

      const posts = await storage.getCommunityPosts(filters, userId);
      res.json(posts);
    } catch (error) {
      console.error("Error fetching community posts:", error);
      res.status(500).json({ message: "Failed to fetch community posts" });
    }
  });

  app.post('/api/community/posts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const postData = insertCommunityPostSchema.parse({
        ...req.body,
        userId,
      });
      
      const post = await storage.createCommunityPost(postData);
      
      // Award points for creating community post
      await gamificationService.awardPoints(userId, "COMMUNITY_POST", post.id, "community_post");
      
      res.json(post);
    } catch (error) {
      console.error("Error creating community post:", error);
      res.status(400).json({ message: "Failed to create post" });
    }
  });

  app.get('/api/community/posts/:postId/comments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { postId } = req.params;
      const comments = await storage.getCommunityComments(postId, userId);
      res.json(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });

  app.post('/api/community/posts/:postId/comments', isAuthenticated, async (req: any, res) => {
    try {
      const { postId } = req.params;
      const userId = req.user.claims.sub;
      const commentData = insertCommunityCommentSchema.parse({
        ...req.body,
        postId,
        userId,
      });
      
      const comment = await storage.createCommunityComment(commentData);
      
      // Award points for creating community comment
      await gamificationService.awardPoints(userId, "COMMUNITY_COMMENT", comment.id, "community_comment");
      
      res.json(comment);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(400).json({ message: "Failed to create comment" });
    }
  });

  app.post('/api/community/posts/:postId/like', isAuthenticated, async (req: any, res) => {
    try {
      const { postId } = req.params;
      const userId = req.user.claims.sub;
      
      const result = await storage.toggleCommunityPostLike(postId, userId);
      
      // Award points to the post author for receiving a like (only if not self-like and liked)
      if (result.liked) {
        const postOwnerId = await storage.getCommunityPostOwner(postId);
        if (postOwnerId && postOwnerId !== userId) {
          await gamificationService.awardPoints(postOwnerId, "COMMUNITY_LIKE_RECEIVED", postId, "community_post_like");
        }
      }
      
      res.json(result);
    } catch (error) {
      console.error("Error toggling post like:", error);
      res.status(500).json({ message: "Failed to toggle like" });
    }
  });

  app.post('/api/community/comments/:commentId/like', isAuthenticated, async (req: any, res) => {
    try {
      const { commentId } = req.params;
      const userId = req.user.claims.sub;
      
      const result = await storage.toggleCommunityCommentLike(commentId, userId);
      
      // Award points to the comment author for receiving a like (only if not self-like and liked)
      if (result.liked) {
        const commentOwnerId = await storage.getCommunityCommentOwner(commentId);
        if (commentOwnerId && commentOwnerId !== userId) {
          await gamificationService.awardPoints(commentOwnerId, "COMMUNITY_LIKE_RECEIVED", commentId, "community_comment_like");
        }
      }
      
      res.json(result);
    } catch (error) {
      console.error("Error toggling comment like:", error);
      res.status(500).json({ message: "Failed to toggle like" });
    }
  });

  // Campaign discovery and application routes
  app.get('/api/campaigns', async (req, res) => {
    try {
      const { q, brand, region, category, skinType, concern, status, limit, offset } = req.query;
      
      // Build filters object from query parameters
      const filters: any = {};
      if (brand && brand !== 'all') filters.brand = brand as string;
      if (region && region !== 'all') filters.region = region as string;
      if (category && category !== 'all') filters.category = category as string;
      if (skinType && skinType !== 'all') filters.skinType = skinType as string;
      if (status && status !== 'all') filters.status = status as string;
      
      // Validate filters with schema
      const validatedFilters = campaignFiltersSchema.parse(filters);
      
      // Get campaigns from storage
      let campaigns = await storage.listCampaigns(validatedFilters);
      
      // Apply text search filter if provided
      if (q && typeof q === 'string') {
        const searchQuery = q.toLowerCase();
        campaigns = campaigns.filter(campaign => 
          campaign.name.toLowerCase().includes(searchQuery) ||
          campaign.description?.toLowerCase().includes(searchQuery) ||
          campaign.brand.toLowerCase().includes(searchQuery) ||
          campaign.product?.name.toLowerCase().includes(searchQuery)
        );
      }
      
      // Apply concern filter if provided (check product targetConcerns)
      if (concern && concern !== 'all') {
        campaigns = campaigns.filter(campaign => 
          campaign.product?.targetConcerns?.includes(concern as string)
        );
      }
      
      // Apply pagination
      const limitNum = parseInt(limit as string) || 20;
      const offsetNum = parseInt(offset as string) || 0;
      const paginatedCampaigns = campaigns.slice(offsetNum, offsetNum + limitNum);
      
      // Transform data to match DTO schema and validate response
      const response: CampaignListResponse = {
        campaigns: paginatedCampaigns.map(campaign => ({
          id: campaign.id,
          name: campaign.name,
          description: campaign.description,
          brand: campaign.brand,
          region: campaign.region,
          perks: campaign.perks,
          slotsTotal: campaign.slotsTotal,
          slotsRemaining: campaign.slotsRemaining,
          applicationStart: campaign.applicationStart.toISOString(),
          applicationEnd: campaign.applicationEnd.toISOString(),
          bannerImageUrl: campaign.bannerImageUrl,
          status: campaign.status,
          testingPeriodDays: campaign.testingPeriodDays,
          createdAt: campaign.createdAt.toISOString(),
          product: campaign.product ? {
            id: campaign.product.id,
            name: campaign.product.name,
            category: campaign.product.category,
            targetSkinTypes: campaign.product.targetSkinTypes,
            targetConcerns: campaign.product.targetConcerns,
            imageUrl: campaign.product.imageUrl,
          } : null,
        })),
        total: campaigns.length,
        limit: limitNum,
        offset: offsetNum,
      };
      
      // Validate the response matches our schema
      const validatedResponse = campaignListResponseSchema.parse(response);
      res.json(validatedResponse);
    } catch (error) {
      console.error("Error fetching campaigns:", error);
      res.status(500).json({ message: "Failed to fetch campaigns" });
    }
  });

  app.get('/api/campaigns/:id', async (req, res) => {
    try {
      const { id } = req.params;
      
      if (!id) {
        return res.status(400).json({ message: "Campaign ID is required" });
      }
      
      // Get detailed campaign information with product details
      const campaigns = await storage.listCampaigns();
      const campaign = campaigns.find(c => c.id === id);
      
      if (!campaign) {
        return res.status(404).json({ message: "Campaign not found" });
      }
      
      // Check if campaign application window is open
      const now = new Date();
      const isApplicationOpen = now >= campaign.applicationStart && now <= campaign.applicationEnd;
      
      // Transform to DTO format with additional fields
      const campaignDTO: CampaignDTO & { isApplicationOpen: boolean; canApply: boolean } = {
        id: campaign.id,
        name: campaign.name,
        description: campaign.description,
        brand: campaign.brand,
        region: campaign.region,
        perks: campaign.perks,
        slotsTotal: campaign.slotsTotal,
        slotsRemaining: campaign.slotsRemaining,
        applicationStart: campaign.applicationStart.toISOString(),
        applicationEnd: campaign.applicationEnd.toISOString(),
        bannerImageUrl: campaign.bannerImageUrl,
        status: campaign.status,
        testingPeriodDays: campaign.testingPeriodDays,
        createdAt: campaign.createdAt.toISOString(),
        product: campaign.product ? {
          id: campaign.product.id,
          name: campaign.product.name,
          category: campaign.product.category,
          targetSkinTypes: campaign.product.targetSkinTypes,
          targetConcerns: campaign.product.targetConcerns,
          imageUrl: campaign.product.imageUrl,
        } : null,
        isApplicationOpen,
        canApply: campaign.slotsRemaining > 0 && isApplicationOpen && campaign.status === 'active',
      };
      
      res.json(campaignDTO);
    } catch (error) {
      console.error("Error fetching campaign details:", error);
      res.status(500).json({ message: "Failed to fetch campaign details" });
    }
  });

  app.post('/api/campaigns/:id/apply', isAuthenticated, async (req: any, res) => {
    try {
      const { id: campaignId } = req.params;
      const userId = req.user.claims.sub;
      
      if (!campaignId) {
        return res.status(400).json({ message: "Campaign ID is required" });
      }
      
      // Apply to campaign (this handles validation, slot management, and duplicate prevention)
      const assignment = await storage.applyToCampaign(campaignId, userId);
      
      // Award points for applying to campaign
      await gamificationService.awardPoints(userId, "APPLICATION_SUBMITTED", campaignId, "campaign_apply");
      
      res.json({
        message: "Successfully applied to campaign",
        assignment,
      });
    } catch (error) {
      console.error("Error applying to campaign:", error);
      
      // Handle specific error cases
      if (error instanceof Error) {
        if (error.message.includes("already applied")) {
          return res.status(409).json({ message: "You have already applied to this campaign" });
        }
        if (error.message.includes("No remaining slots")) {
          return res.status(409).json({ message: "This campaign is fully booked" });
        }
        if (error.message.includes("Application window")) {
          return res.status(409).json({ message: "Application window is not currently open" });
        }
        if (error.message.includes("not found")) {
          return res.status(404).json({ message: "Campaign not found" });
        }
      }
      
      res.status(400).json({ message: "Failed to apply to campaign" });
    }
  });

  app.get('/api/brands', async (req, res) => {
    try {
      const brands = await storage.listBrands();
      res.json(brands);
    } catch (error) {
      console.error("Error fetching brands:", error);
      res.status(500).json({ message: "Failed to fetch brands" });
    }
  });

  const objectStorageService = new ObjectStorageService();

  app.get("/objects/:objectPath(*)", isAuthenticated, async (req, res) => {
    const userId = (req as any).user?.claims?.sub;
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error accessing object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", isAuthenticated, async (req, res) => {
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  app.put("/api/review-photos", isAuthenticated, async (req, res) => {
    if (!req.body.photoURL) {
      return res.status(400).json({ error: "photoURL is required" });
    }

    const userId = (req as any).user?.claims?.sub;

    try {
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.photoURL,
        {
          owner: userId,
          visibility: "private", // Review photos are private by default
        },
      );

      res.status(200).json({ objectPath });
    } catch (error) {
      console.error("Error setting photo ACL:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
