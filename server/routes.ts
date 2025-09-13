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
} from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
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

      const productData = {
        ...insertProductSchema.parse(req.body),
        description: req.body.description || null,
        targetSkinTypes: req.body.targetSkinTypes || null,
        targetConcerns: req.body.targetConcerns || null
      };
      const product = await storage.createProduct(productData);
      res.json(product);
    } catch (error) {
      console.error("Error creating product:", error);
      res.status(400).json({ message: "Failed to create product" });
    }
  });

  app.post('/api/admin/campaigns', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const campaignData = {
        ...insertCampaignSchema.parse(req.body),
        description: req.body.description || null,
        status: req.body.status || "active"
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

  // Crew member routes
  app.get('/api/crew/campaigns', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const assignments = await storage.getUserCampaignAssignments(userId);
      res.json(assignments);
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

      res.json(submittedReview);
    } catch (error) {
      console.error("Error submitting review:", error);
      res.status(400).json({ message: "Failed to submit review" });
    }
  });

  // Object storage routes for photo uploads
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
