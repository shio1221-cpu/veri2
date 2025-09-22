import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { getStorage } from "./storageFactory";

// Get storage instance (PostgreSQL or Firestore based on STORAGE_TYPE env var)
const storage = getStorage();
import { verifyFirebaseToken } from "./firebaseAuth";
import { loadUserRBAC, requirePermission, requireAnyPermission } from "./rbac";
import { PERMISSIONS } from "@shared/rbac";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import {
  profileSetupSchema,
  shippingAddressSchema,
  reviewSubmissionSchema,
  insertProductSchema,
  insertBrandSchema,
  insertCampaignSchema,
  insertCampaignInvitationSchema,
  insertCommunityPostSchema,
  insertCommunityCommentSchema,
  campaignFiltersSchema,
  campaignListResponseSchema,
  campaignDTOSchema,
  campaignAssignmentDTOSchema,
  userCampaignAssignmentDTOSchema,
  qrCodeGenerationSchema,
  qrCodeValidationSchema,
  qrCodeConsumeSchema,
  campaignRecommendationRequestSchema,
  type CampaignListResponse,
  type CampaignDTO,
  type CampaignAssignmentDTO,
  type UserCampaignAssignmentDTO,
  type QRCodeGeneration,
  type QRCodeValidation,
  type QRCodeConsume,
  type CampaignRecommendationRequest,
  QR_CODE_ERROR_CODES,
} from "@shared/schema";
import QRCode from 'qrcode';
import { gamificationService } from "./gamificationService";
import { aiRecommendationService } from "./aiRecommendationService";
import { broadcastMetricsUpdate, broadcastEvent, broadcastDashboardSummaryUpdate } from "./websocket";
import type { RealtimeMetricEvent } from "@shared/types/realtime";
import { z } from "zod";
import crypto from "crypto";

// Zod schemas for metrics validation
const timeSeriesMetricsSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  interval: z.enum(['day', 'week', 'month']).default('day')
});

const limitQuerySchema = z.object({
  limit: z.string().transform(Number).pipe(z.number().min(1).max(100)).default('10')
});

const campaignPerformanceSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)').optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)').optional()
});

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
  
  // OG 이미지만 안전하게 제공
  app.get('/og-image.png', (req, res) => {
    res.sendFile('attached_assets/11_1757763754936.png', { root: '.' });
  });
  
  // 소셜 미디어 공유를 위한 서버사이드 OG 태그 라우트
  app.get('/share/:page', async (req, res) => {
    const { page } = req.params;
    // HTTPS를 강제하여 보안 URL 보장
    const protocol = req.get('X-Forwarded-Proto') || req.protocol;
    const baseUrl = `https://${req.get('host')}`;
    
    let ogData;
    switch (page) {
      case 'home':
        ogData = {
          title: 'VeriCrew - K-Beauty Product Testing Platform',
          description: 'Connect K-beauty brands with global consumers for authentic product validation and market success.',
          url: `${baseUrl}/`,
          image: `${baseUrl}/og-image.png`
        };
        break;
      case 'about':
        ogData = {
          title: 'About VeriCrew - K-Beauty Product Testing Platform',
          description: 'Learn how VeriCrew connects K-beauty brands with global consumers for authentic product validation and market success.',
          url: `${baseUrl}/about`,
          image: `${baseUrl}/og-image.png`
        };
        break;
      default:
        ogData = {
          title: 'VeriCrew - K-Beauty Product Testing Platform',
          description: 'Connect K-beauty brands with global consumers for authentic product validation and market success.',
          url: `${baseUrl}/`,
          image: `${baseUrl}/og-image.png`
        };
    }

    const html = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${ogData.title}</title>
  <meta name="description" content="${ogData.description}">
  
  <!-- Open Graph / Facebook -->
  <meta property="og:type" content="website">
  <meta property="og:url" content="${ogData.url}">
  <meta property="og:title" content="${ogData.title}">
  <meta property="og:description" content="${ogData.description}">
  <meta property="og:image" content="${ogData.image}">
  <meta property="og:image:secure_url" content="${ogData.image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:site_name" content="VeriCrew">
  <meta property="og:locale" content="ko_KR">
  
  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:url" content="${ogData.url}">
  <meta name="twitter:title" content="${ogData.title}">
  <meta name="twitter:description" content="${ogData.description}">
  <meta name="twitter:image" content="${ogData.image}">
  
  <!-- 사용자를 위한 즉시 리다이렉트 -->
  <meta http-equiv="refresh" content="0;url=${ogData.url}">
  
  <script>
    // 백업 리다이렉트
    window.location.href = '${ogData.url}';
  </script>
</head>
<body>
  <div style="text-align: center; padding: 50px; font-family: Arial, sans-serif;">
    <h1>${ogData.title}</h1>
    <p>${ogData.description}</p>
    <p>페이지로 이동 중...</p>
    <a href="${ogData.url}">직접 이동하기</a>
  </div>
</body>
</html>`;

    res.send(html);
  });
  
  // Firebase 토큰 검증 미들웨어를 모든 API 라우트에 적용
  app.use('/api', verifyFirebaseToken);

  // Auth routes
  app.get('/api/auth/user', async (req: any, res) => {
    try {
      console.log('🔧 /api/auth/user 라우트 호출됨');
      console.log('🔧 req.user:', req.user ? '있음' : '없음');
      
      // Return null for unauthenticated users instead of 401
      if (!req.user?.claims?.sub) {
        console.log('🔧 인증되지 않은 사용자 - null 반환');
        return res.json(null);
      }
      
      const userId = req.user.claims.sub;
      console.log('🔧 인증된 사용자 ID:', userId);
      
      console.log('🔧 storage.getUser 호출 중...');
      let user = await storage.getUser(userId);
      console.log('🔧 기존 사용자 조회 결과:', user ? '있음' : '없음');
      
      // 사용자가 존재하지 않으면 Firebase 정보로 자동 생성
      if (!user) {
        // 이메일로 기존 사용자 확인 (Firebase UID 변경 케이스 대응)
        const existingUserByEmail = await storage.getUserByEmail(req.user.claims.email || '');
        
        if (existingUserByEmail) {
          
          // 기존 사용자의 Firebase UID를 새 UID로 업데이트
          // 주의: 실제로는 ID 변경은 위험하므로 대신 기존 사용자를 반환
          user = existingUserByEmail;
        } else {
          
          const newUserData = {
            id: userId,
            email: req.user.claims.email || '',
            firstName: req.user.claims.name?.split(' ')[0] || '',
            lastName: req.user.claims.name?.split(' ').slice(1).join(' ') || '',
            profileImageUrl: req.user.claims.picture || null,
            roles: ['crew'], // 기본적으로 crew 역할 부여
            isEmailVerified: req.user.claims.email_verified || false,
            profileCompleted: false,
            // 빈 프로필 필드들
            skinType: null,
            skinConcerns: [],
            allergies: [],
            currentProducts: [],
            location: null,
            birthYear: null,
            gender: null,
            beautyExperience: null,
            socialMedia: null,
            participationMotivation: null,
            brandInterests: [],
            productPreferences: [],
            communicationStyle: null,
            timeAvailability: null
          };
          
          user = await storage.upsertUser(newUserData);
        }
      }
      
      // Add isAdmin property based on roles
      const userWithAdmin = {
        ...user,
        isAdmin: user.roles && Array.isArray(user.roles) && user.roles.includes('admin')
      };
      
      console.log('✅ 최종 사용자 데이터 반환');
      res.json(userWithAdmin);
    } catch (error) {
      console.error('❌ /api/auth/user 라우트 에러:', error);
      console.error('❌ 에러 스택:', error instanceof Error ? error.stack : 'No stack trace');
      res.status(500).json({ messageKey: "server.error.fetchUser", params: {} });
    }
  });

  // Firebase-based logout endpoint
  app.post('/api/auth/logout', async (req: any, res) => {
    try {
      // Firebase logout은 클라이언트 측에서 처리됨
      // 서버 측에서는 단순히 성공 응답만 반환
      res.json({ success: true, message: "Logged out successfully" });
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.logout", params: {} });
    }
  });

  // WebSocket auth token endpoint - for real-time metrics WebSocket authentication
  app.get('/api/auth/ws-token', loadUserRBAC, requirePermission(PERMISSIONS.ALL), async (req: any, res) => {
    try {
      // Use internal user ID from RBAC instead of Firebase UID
      const userId = req.rbacUser?.id;
      
      if (!userId) {
        return res.status(401).json({ 
          message: "User not authenticated",
          error: "NO_USER_ID" 
        });
      }

      // Create a simple session-based token for WebSocket authentication
      // Format: base64(userId:timestamp:signature)
      const timestamp = Date.now();
      const sessionSecret = process.env.SESSION_SECRET || 'fallback-secret';
      const tokenData = `${userId}:${timestamp}`;
      
      // Create a simple signature using the session secret
      const signature = crypto
        .createHmac('sha256', sessionSecret)
        .update(tokenData)
        .digest('hex')
        .substring(0, 16); // First 16 chars for brevity
      
      const wsToken = Buffer.from(`${tokenData}:${signature}`).toString('base64');
      
      // Token expires in 1 hour
      const expiresAt = timestamp + (60 * 60 * 1000);
      
      
      res.json({ 
        token: wsToken,
        expiresAt: expiresAt 
      });
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.getWSToken", params: {} });
    }
  });

  // Profile setup
  app.post('/api/profile/setup', async (req: any, res) => {
    try {
      const firebaseUserId = req.user.claims.sub;
      
      
      const profileData = profileSetupSchema.parse(req.body);
      
      // 🔧 Firebase UID로 실제 데이터베이스 사용자 조회 (auth/user와 동일한 로직)
      let existingUser = await storage.getUser(firebaseUserId);
      
      if (!existingUser) {
        // 이메일로 기존 사용자 확인 (Firebase UID 변경 케이스 대응)
        const existingUserByEmail = await storage.getUserByEmail(req.user.claims.email || '');
        
        if (existingUserByEmail) {
          existingUser = existingUserByEmail;
        } else {
          return res.status(404).json({ messageKey: "server.error.userNotFound", params: {} });
        }
      }
      
      const actualUserId = existingUser.id;
      const wasAlreadyCompleted = existingUser?.profileCompleted;
      
      // 주소 검증 로직 추가
      if (profileData.streetAddress && profileData.postalCode && profileData.country && profileData.city) {
        // 모든 필수 주소 필드가 입력되었으면 주소 검증 완료로 설정
        profileData.addressVerified = true;
      } else {
        // 필수 주소 필드가 누락되었으면 검증 실패
        profileData.addressVerified = false;
      }
      
      const user = await storage.updateUserProfile(actualUserId, profileData);
      
      // Award points for completing profile (실제 데이터베이스 사용자 ID 사용)
      await gamificationService.awardPoints(actualUserId, "PROFILE_COMPLETED", actualUserId, "profile");
      
      // Broadcast real-time event for new user joining (only if profile wasn't completed before)
      if (!wasAlreadyCompleted && user.profileCompleted) {
        const reportsMetrics = await storage.getReportsMetrics();
        const event: RealtimeMetricEvent = {
          type: 'user_joined',
          timestamp: new Date().toISOString(),
          data: {
            userId: user.id,
            userName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Anonymous',
            totalUsers: reportsMetrics.totalCrewMembers || 0,
          },
          description: `${`${user.firstName || ''} ${user.lastName || ''}`.trim() || 'New user'} joined VeriCrew`
        };
        
        await broadcastEvent(event);
        
        // Delayed dashboard summary update
        setTimeout(async () => {
          await broadcastDashboardSummaryUpdate();
        }, 5000);
      }
      
      // Broadcast metrics update after profile completion (affects active crew members)
      await broadcastMetricsUpdate();
      
      res.json(user);
    } catch (error) {
      res.status(400).json({ messageKey: "server.error.updateProfile", params: {} });
    }
  });

  // Admin routes
  app.get('/api/admin/crew-members', loadUserRBAC, requirePermission(PERMISSIONS.USER_READ), async (req: any, res) => {
    try {
      const { country, skinType } = req.query;
      const filters: any = {};
      if (country && country !== 'all') filters.country = country as string;
      if (skinType && skinType !== 'all') filters.skinType = skinType as string;

      const crewMembers = await storage.getCrewMembers(filters);
      res.json(crewMembers);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchCrewMembers", params: {} });
    }
  });

  app.get('/api/admin/products', loadUserRBAC, requirePermission(PERMISSIONS.PRODUCT_READ), async (req: any, res) => {
    try {
      const products = await storage.getProducts();
      res.json(products);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchProducts", params: {} });
    }
  });

  app.post('/api/admin/products', loadUserRBAC, requirePermission(PERMISSIONS.PRODUCT_CREATE), async (req: any, res) => {
    try {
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
      res.status(400).json({ messageKey: "server.error.createProduct", params: {} });
    }
  });

  app.put('/api/admin/products/:id', loadUserRBAC, requirePermission(PERMISSIONS.PRODUCT_UPDATE), async (req: any, res) => {
    try {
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
      res.status(400).json({ messageKey: "server.error.updateProduct", params: {} });
    }
  });

  app.delete('/api/admin/products/:id', loadUserRBAC, requirePermission(PERMISSIONS.PRODUCT_DELETE), async (req: any, res) => {
    try {
      const { id } = req.params;
      
      // Check if product can be deleted (no dependencies)
      const dependencies = await storage.checkProductDependencies(id);
      if (!dependencies.canDelete) {
        return res.status(400).json({ 
          messageKey: "server.complex.cannotDeleteProduct", 
          params: { dependencies: dependencies.dependencies } 
        });
      }

      await storage.deleteProduct(id);
      res.json({ messageKey: "server.success.deleteProduct", params: {} });
    } catch (error) {
      res.status(400).json({ messageKey: "server.error.deleteProduct", params: {} });
    }
  });

  app.post('/api/admin/campaigns', loadUserRBAC, requirePermission(PERMISSIONS.CAMPAIGN_CREATE), async (req: any, res) => {
    try {
      const parsedData = insertCampaignSchema.parse(req.body);
      
      // Use default survey form if not provided
      const surveyFormId = parsedData.surveyFormId || 'default-product-review';
      
      const campaignData = {
        ...parsedData,
        description: req.body.description ?? null,
        status: req.body.status ?? "active",
        brand: parsedData.brand ?? null,
        surveyFormId: surveyFormId,
        internalNotes: req.body.internalNotes ?? null,
        testingPeriodDays: req.body.testingPeriodDays ?? null,
        perks: req.body.perks ?? null,
        slotsRemaining: parsedData.slotsRemaining ?? null,
        bannerImageUrl: parsedData.bannerImageUrl ?? null,
        targetingConditions: parsedData.targetingConditions ?? null,
        totalApplicants: parsedData.totalApplicants ?? null,
        totalInvited: parsedData.totalInvited ?? null,
        totalCompleted: parsedData.totalCompleted ?? null,
        totalAccepted: parsedData.totalAccepted ?? null,
        reviewSubmissionRate: parsedData.reviewSubmissionRate ?? null
      };
      
      const campaign = await storage.createCampaign(campaignData);
      
      // Broadcast metrics update after campaign creation (affects total campaigns)
      await broadcastMetricsUpdate();
      
      res.json(campaign);
    } catch (error) {
      res.status(400).json({ messageKey: "server.error.createCampaign", params: {} });
    }
  });

  app.put('/api/admin/campaigns/:id', loadUserRBAC, requirePermission(PERMISSIONS.CAMPAIGN_UPDATE), async (req: any, res) => {
    try {
      const { id } = req.params;
      const parsedData = insertCampaignSchema.partial().parse(req.body);
      
      const campaignData = {
        ...parsedData,
        description: req.body.description ?? null,
        brand: parsedData.brand ?? null,
        surveyFormId: parsedData.surveyFormId ?? null,
        internalNotes: req.body.internalNotes ?? null,
        testingPeriodDays: req.body.testingPeriodDays ?? null,
        perks: req.body.perks ?? null,
        slotsRemaining: parsedData.slotsRemaining ?? null,
        bannerImageUrl: parsedData.bannerImageUrl ?? null,
        targetingConditions: parsedData.targetingConditions ?? null,
        totalApplicants: parsedData.totalApplicants ?? null,
        totalInvited: parsedData.totalInvited ?? null,
        totalCompleted: parsedData.totalCompleted ?? null,
        totalAccepted: parsedData.totalAccepted ?? null,
        reviewSubmissionRate: parsedData.reviewSubmissionRate ?? null
      };
      
      const campaign = await storage.updateCampaign(id, campaignData);
      
      // Broadcast metrics update after campaign update
      await broadcastMetricsUpdate();
      
      res.json(campaign);
    } catch (error) {
      res.status(400).json({ messageKey: "server.error.updateCampaign", params: {} });
    }
  });

  app.delete('/api/admin/campaigns/:id', loadUserRBAC, requirePermission(PERMISSIONS.CAMPAIGN_DELETE), async (req: any, res) => {
    try {
      const { id } = req.params;
      
      // Check if campaign can be deleted (no dependencies)
      const dependencies = await storage.checkCampaignDependencies(id);
      if (!dependencies.canDelete) {
        return res.status(400).json({ 
          messageKey: "server.complex.cannotDeleteCampaign", 
          params: { dependencies: dependencies.dependencies } 
        });
      }

      await storage.deleteCampaign(id);
      
      // Broadcast metrics update after campaign deletion
      await broadcastMetricsUpdate();
      
      res.json({ messageKey: "server.success.deleteCampaign", params: {} });
    } catch (error) {
      res.status(400).json({ messageKey: "server.error.deleteCampaign", params: {} });
    }
  });

  app.post('/api/admin/campaign-assignments', loadUserRBAC, requirePermission(PERMISSIONS.ASSIGNMENT_CREATE), async (req: any, res) => {
    try {
      const { campaignId, userIds } = req.body;
      
      if (!campaignId || !Array.isArray(userIds)) {
        return res.status(400).json({ messageKey: "server.validation.campaignUserRequired", params: {} });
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

      // Broadcast metrics update after assignment creation (affects assignments and potentially invited counts)
      await broadcastMetricsUpdate();

      res.json(assignments);
    } catch (error) {
      res.status(400).json({ messageKey: "server.error.createCampaignAssignments", params: {} });
    }
  });

  app.get('/api/admin/submission-results', async (req: any, res) => {
    try {
      const reviews = await storage.getSubmissionResults();
      res.json(reviews);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchSubmissionResults", params: {} });
    }
  });

  // Campaign invitation endpoints
  app.post('/api/admin/campaigns/:campaignId/invitations', loadUserRBAC, requirePermission(PERMISSIONS.ASSIGNMENT_CREATE), async (req: any, res) => {
    try {
      const { campaignId } = req.params;
      
      // Handle general invitation link creation (without specific user)
      if (!req.body.userId) {
        // Generate a unique invitation link
        const uniqueLink = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const expiresAt = new Date(req.body.expiresAt || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
        
        // For general invitations, we'll create a temporary user entry or handle it differently
        // For now, let's use the admin user as the placeholder
        const adminUserId = req.rbacUser?.id;
        
        const invitationData = {
          campaignId,
          userId: adminUserId, // Using admin as placeholder for general invitations
          status: 'sent',
          expiresAt,
          uniqueLink,
          invitationData: { type: 'general', createdBy: adminUserId }, // Mark as general invitation
        };

        const invitation = await storage.createCampaignInvitation(invitationData);
        
        // Generate full invitation URL
        const baseUrl = req.headers.origin || `${req.protocol}://${req.get('host')}`;
        const invitationUrl = `${baseUrl}/invitations/${invitation.uniqueLink}`;
        
        const response = {
          ...invitation,
          invitationUrl
        };
        
        res.json(response);
      } else {
        // Handle specific user invitation
        const invitationData = insertCampaignInvitationSchema.parse({
          campaignId,
          ...req.body
        });

        const invitation = await storage.createCampaignInvitation(invitationData);
        
        // Generate full invitation URL
        const baseUrl = req.headers.origin || `${req.protocol}://${req.get('host')}`;
        const invitationUrl = `${baseUrl}/invitations/${invitation.uniqueLink}`;
        
        const response = {
          ...invitation,
          invitationUrl
        };
        
        res.json(response);
      }
    } catch (error) {
      res.status(400).json({ messageKey: "server.error.createInvitation", params: {} });
    }
  });

  app.get('/api/admin/campaigns/:campaignId/invitations', loadUserRBAC, requirePermission(PERMISSIONS.ASSIGNMENT_READ), async (req: any, res) => {
    try {
      const { campaignId } = req.params;
      const invitations = await storage.getCampaignInvitations(campaignId);
      res.json(invitations);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchInvitations", params: {} });
    }
  });

  app.get('/api/invitations/:invitationId', async (req: any, res) => {
    try {
      const { invitationId } = req.params;
      const invitation = await storage.getCampaignInvitationWithCampaign(invitationId);
      
      if (!invitation) {
        return res.status(404).json({ messageKey: "server.error.invitationNotFound", params: {} });
      }
      
      // Check if invitation has expired
      if (invitation.expiresAt && new Date() > invitation.expiresAt) {
        return res.status(410).json({ messageKey: "server.error.invitationExpired", params: {} });
      }
      
      res.json(invitation);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchInvitation", params: {} });
    }
  });

  app.post('/api/invitations/:invitationId/accept', verifyFirebaseToken, async (req: any, res) => {
    try {
      const { invitationId } = req.params;
      const userId = req.user?.id;
      
      if (!userId) {
        return res.status(401).json({ messageKey: "server.error.unauthorized", params: {} });
      }
      
      const result = await storage.acceptCampaignInvitation(invitationId, userId);
      
      if (!result.success) {
        if (result.error === 'Invitation not found') {
          return res.status(404).json({ messageKey: "server.error.invitationNotFound", params: {} });
        }
        if (result.error === 'Campaign not found') {
          return res.status(404).json({ messageKey: "server.error.campaignNotFound", params: {} });
        }
        if (result.error === 'Invitation already processed') {
          return res.status(400).json({ messageKey: "server.error.invitationAlreadyProcessed", params: {} });
        }
        if (result.error === 'Invitation has expired') {
          return res.status(410).json({ messageKey: "server.error.invitationExpired", params: {} });
        }
        if (result.error === 'Campaign is no longer active') {
          return res.status(400).json({ messageKey: "server.error.campaignInactive", params: {} });
        }
        if (result.error === 'Campaign is full') {
          return res.status(400).json({ messageKey: "server.error.campaignFull", params: {} });
        }
        if (result.error === 'User is already assigned to this campaign') {
          return res.status(400).json({ messageKey: "server.error.userAlreadyAssigned", params: {} });
        }
        
        return res.status(400).json({ messageKey: "server.error.acceptInvitation", params: {} });
      }
      
      res.json({
        success: true,
        assignmentId: result.assignmentId,
        messageKey: "server.success.invitationAccepted",
        params: {}
      });
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.acceptInvitation", params: {} });
    }
  });

  // Admin assignment management endpoints
  app.get('/api/admin/campaign-assignments', async (req: any, res) => {
    try {
      const { status, campaignId, userId, search, limit = 50, offset = 0 } = req.query;
      
      const filters: any = {};
      if (status && status !== 'all') filters.status = status as string;
      if (campaignId) filters.campaignId = campaignId as string;
      if (userId) filters.userId = userId as string;
      if (search) filters.search = search as string;
      filters.limit = parseInt(limit as string) || 50;
      filters.offset = parseInt(offset as string) || 0;

      const result = await storage.getAdminCampaignAssignments(filters);
      res.json(result);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchCampaignAssignments", params: {} });
    }
  });

  app.post('/api/admin/campaign-assignments/:id/ship', async (req: any, res) => {
    try {
      const { id } = req.params;
      const adminUserId = req.adminUser?.id || req.user?.claims?.sub;
      
      if (!adminUserId) {
        return res.status(401).json({ messageKey: "server.error.unauthorized", params: {} });
      }

      const assignment = await storage.markAssignmentAsShipped(id, adminUserId);
      
      // Broadcast metrics update after shipping status update (affects pending shipments)
      await broadcastMetricsUpdate();
      
      res.json(assignment);
    } catch (error) {
      res.status(400).json({ messageKey: "server.error.markAssignmentShipped", params: {} });
    }
  });

  // Campaign Dashboard endpoints
  app.get('/api/admin/campaign-metrics', async (req: any, res) => {
    try {
      const metrics = await storage.getCampaignMetrics();
      res.json(metrics);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchCampaignMetrics", params: {} });
    }
  });

  app.get('/api/admin/campaigns', async (req: any, res) => {
    try {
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
      res.status(500).json({ messageKey: "server.error.fetchCampaigns", params: {} });
    }
  });

  // QR Code routes
  app.post('/api/admin/qr-codes', loadUserRBAC, requirePermission(PERMISSIONS.QR_GENERATE), async (req: any, res) => {
    try {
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
        createdBy: req.adminUser.id,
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
      res.status(400).json({ messageKey: "server.error.createQRCode", params: {} });
    }
  });

  app.get('/api/admin/qr-codes', loadUserRBAC, requirePermission(PERMISSIONS.QR_READ), async (req: any, res) => {
    try {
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
      res.status(500).json({ messageKey: "server.error.fetchQRCodes", params: {} });
    }
  });

  // SECURE: Atomic QR Code consume endpoint - prevents all race conditions
  app.post('/api/qr-codes/consume', async (req, res) => {
    try {
      const { code, userId } = qrCodeConsumeSchema.parse(req.body);
      
      // Extract client info for tracking
      const userAgent = req.get('User-Agent') || 'Unknown';
      const ipAddress = req.ip || req.connection.remoteAddress || 'Unknown';
      
      // Use atomic consume method that handles validation + increment in single transaction
      const result = await storage.consumeQRCode(
        code,
        userAgent,
        ipAddress,
        userId
      );
      
      // Return standardized response based on success/error code
      if (result.success) {
        res.json(result);
      } else {
        // Map error codes to appropriate HTTP status codes
        const statusCode = result.code === QR_CODE_ERROR_CODES.NOT_FOUND ? 404 :
                          result.code === QR_CODE_ERROR_CODES.UNAUTHORIZED ? 401 :
                          result.code === QR_CODE_ERROR_CODES.LIMIT_EXCEEDED ? 429 :
                          400; // EXPIRED, INACTIVE, ALREADY_USED
        
        res.status(statusCode).json(result);
      }
    } catch (error) {
      res.status(500).json({
        success: false,
        code: QR_CODE_ERROR_CODES.UNAUTHORIZED,
        message: "Internal server error"
      });
    }
  });

  // SECURE: Mark QR code usage as registration completed (for authenticated users)
  app.post('/api/qr-codes/complete-registration', async (req, res) => {
    try {
      const { usageId, userId } = req.body;
      
      if (!usageId || !userId) {
        return res.status(400).json({
          success: false,
          code: QR_CODE_ERROR_CODES.UNAUTHORIZED,
          message: "Usage ID and user ID are required"
        });
      }

      // Security: Only allow marking registration complete for authenticated users
      // In a production system, you'd verify the JWT token or session here
      const usage = await storage.markQRCodeUsageAsRegistered(usageId, userId);
      
      res.json({
        success: true,
        code: QR_CODE_ERROR_CODES.SUCCESS,
        usage: {
          id: usage.id,
          qrCodeId: usage.qrCodeId,
          userId: usage.userId,
          registrationCompleted: usage.registrationCompleted,
          registrationCompletedAt: usage.registrationCompletedAt?.toISOString(),
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        code: QR_CODE_ERROR_CODES.UNAUTHORIZED,
        message: "Internal server error"
      });
    }
  });

  // DEPRECATED: Use /consume endpoint instead for atomic operations
  app.post('/api/qr-codes/validate', async (req, res) => {
    try {
      const { code } = qrCodeValidationSchema.parse(req.body);
      
      const validation = await storage.validateQRCode(code);
      res.json(validation);
    } catch (error) {
      res.status(400).json({ messageKey: "server.error.validateQRCode", params: {} });
    }
  });

  // Reports API endpoints
  // Admin management routes
  app.get('/api/admin/admins', async (req: any, res) => {
    try {
      const adminUsers = await storage.getAdminUsers();
      res.json(adminUsers);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchAdminUsers", params: {} });
    }
  });

  app.post('/api/admin/admins/:userId/grant', async (req: any, res) => {
    try {
      const { userId } = req.params;
      if (!userId) {
        return res.status(400).json({ messageKey: "server.validation.userIdRequired", params: {} });
      }

      // Check if the target user exists
      const targetUser = await storage.getUser(userId);
      if (!targetUser) {
        return res.status(404).json({ messageKey: "server.auth.userNotFound", params: {} });
      }

      const updatedUser = await storage.grantAdminPermission(userId);
      res.json(updatedUser);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.grantAdminPermission", params: {} });
    }
  });

  app.post('/api/admin/admins/:userId/revoke', async (req: any, res) => {
    try {
      const { userId } = req.params;
      if (!userId) {
        return res.status(400).json({ messageKey: "server.validation.userIdRequired", params: {} });
      }

      // Prevent self-revocation
      if (userId === req.adminUser.id) {
        return res.status(400).json({ messageKey: "server.auth.cannotRevokeSelf", params: {} });
      }

      // Check if the target user exists
      const targetUser = await storage.getUser(userId);
      if (!targetUser) {
        return res.status(404).json({ messageKey: "server.auth.userNotFound", params: {} });
      }

      const updatedUser = await storage.revokeAdminPermission(userId);
      res.json(updatedUser);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.revokeAdminPermission", params: {} });
    }
  });

  app.get('/api/admin/users/search', async (req: any, res) => {
    try {
      const { q: query } = req.query;
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ messageKey: "server.validation.searchQueryRequired", params: {} });
      }

      const users = await storage.searchUsers(query);
      res.json(users);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.searchUsers", params: {} });
    }
  });

  // User moderation endpoints
  app.put('/api/admin/users/:id/role', async (req: any, res) => {
    try {
      const { id: userId } = req.params;
      const { isAdmin: newAdminStatus } = req.body;

      if (!userId) {
        return res.status(400).json({ messageKey: "server.validation.userIdRequired", params: {} });
      }

      if (typeof newAdminStatus !== 'boolean') {
        return res.status(400).json({ messageKey: "server.validation.isAdminRequired", params: {} });
      }

      // Prevent self-demotion from admin
      if (userId === req.user.claims.sub && newAdminStatus === false) {
        return res.status(400).json({ messageKey: "server.auth.cannotDemoteSelf", params: {} });
      }

      // Check if the target user exists
      const targetUser = await storage.getUser(userId);
      if (!targetUser) {
        return res.status(404).json({ messageKey: "server.auth.userNotFound", params: {} });
      }

      const updatedUser = await storage.updateUserRole(userId, newAdminStatus);
      res.json(updatedUser);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.updateUserRole", params: {} });
    }
  });

  app.put('/api/admin/users/:id/ban', loadUserRBAC, requirePermission(PERMISSIONS.USER_BAN), async (req: any, res) => {
    try {
      const { id: userId } = req.params;
      const { reason } = req.body;

      if (!userId) {
        return res.status(400).json({ messageKey: "server.validation.userIdRequired", params: {} });
      }

      // Prevent self-banning
      if (userId === req.user.claims.sub) {
        return res.status(400).json({ messageKey: "server.auth.cannotBanSelf", params: {} });
      }

      // Check if the target user exists
      const targetUser = await storage.getUser(userId);
      if (!targetUser) {
        return res.status(404).json({ messageKey: "server.auth.userNotFound", params: {} });
      }

      // Prevent banning other admins
      if (targetUser.isAdmin) {
        return res.status(400).json({ messageKey: "server.auth.cannotBanAdmin", params: {} });
      }

      const updatedUser = await storage.banUser(userId, reason);
      res.json(updatedUser);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.banUser", params: {} });
    }
  });

  app.put('/api/admin/users/:id/unban', async (req: any, res) => {
    try {
      const { id: userId } = req.params;

      if (!userId) {
        return res.status(400).json({ messageKey: "server.validation.userIdRequired", params: {} });
      }

      // Check if the target user exists
      const targetUser = await storage.getUser(userId);
      if (!targetUser) {
        return res.status(404).json({ messageKey: "server.auth.userNotFound", params: {} });
      }

      const updatedUser = await storage.unbanUser(userId);
      res.json(updatedUser);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.unbanUser", params: {} });
    }
  });

  // Account status update endpoint
  app.put('/api/admin/users/:id/account-status', loadUserRBAC, requirePermission(PERMISSIONS.USER_UPDATE), async (req: any, res) => {
    try {
      const { id: userId } = req.params;
      const { accountStatus } = req.body;

      if (!userId) {
        return res.status(400).json({ messageKey: "server.validation.userIdRequired", params: {} });
      }

      // Validate account status
      const validStatuses = ['active', 'suspended', 'pending', 'restricted'];
      if (!validStatuses.includes(accountStatus)) {
        return res.status(400).json({ messageKey: "server.validation.invalidAccountStatus", params: {} });
      }

      // Check if the target user exists
      const targetUser = await storage.getUser(userId);
      if (!targetUser) {
        return res.status(404).json({ messageKey: "server.auth.userNotFound", params: {} });
      }

      // Update user account status
      const updatedUser = await storage.updateUser(userId, { accountStatus });
      res.json(updatedUser);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.updateAccountStatus", params: {} });
    }
  });

  // AI Crew Recommendation Endpoints
  app.post('/api/admin/campaigns/:campaignId/recommendations', loadUserRBAC, requirePermission(PERMISSIONS.CAMPAIGN_READ), async (req: any, res) => {
    try {
      const { campaignId } = req.params;
      const requestData = campaignRecommendationRequestSchema.parse({
        campaignId,
        ...req.body
      });

      const recommendations = await aiRecommendationService.getCampaignRecommendations(requestData);
      res.json(recommendations);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.generateRecommendations", params: {} });
    }
  });

  // Campaign Invitation Management
  app.post('/api/admin/campaigns/:campaignId/invitations', loadUserRBAC, requirePermission(PERMISSIONS.CAMPAIGN_MANAGE), async (req: any, res) => {
    try {
      const { campaignId } = req.params;
      const { userIds, customMessage } = req.body;

      if (!Array.isArray(userIds) || userIds.length === 0) {
        return res.status(400).json({ messageKey: "server.validation.userIdsRequired", params: {} });
      }

      const invitations = [];
      for (const userId of userIds) {
        // Generate unique invitation link
        const uniqueLink = crypto.randomBytes(16).toString('hex');
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiration

        const invitationData = {
          campaignId,
          userId,
          uniqueLink,
          expiresAt,
          invitationData: customMessage ? { customMessage } : null,
        };

        const invitation = await storage.createCampaignInvitation(invitationData);
        invitations.push(invitation);
      }

      res.json({ 
        success: true, 
        invitations,
        message: `${invitations.length} invitations created successfully`
      });
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.createInvitations", params: {} });
    }
  });

  // Get campaign invitations
  app.get('/api/admin/campaigns/:campaignId/invitations', loadUserRBAC, requirePermission(PERMISSIONS.CAMPAIGN_READ), async (req: any, res) => {
    try {
      const { campaignId } = req.params;
      const invitations = await storage.getCampaignInvitations(campaignId);
      res.json(invitations);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchInvitations", params: {} });
    }
  });

  app.get('/api/admin/reports/metrics', async (req: any, res) => {
    try {
      const metrics = await storage.getReportsMetrics();
      res.json(metrics);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchReportsMetrics", params: {} });
    }
  });

  app.get('/api/admin/reports/:type', async (req: any, res) => {
    try {
      const { type } = req.params;
      const { format, ...filters } = req.query;

      if (!['campaigns', 'crew', 'reviews', 'shipping'].includes(type)) {
        return res.status(400).json({ messageKey: "server.validation.invalidReportType", params: {} });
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
      res.status(500).json({ messageKey: "server.error.fetchReportData", params: {} });
    }
  });

  // Dedicated crew CSV export endpoint as requested
  app.get('/api/reports/crew-csv', loadUserRBAC, requirePermission(PERMISSIONS.USER_READ), async (req: any, res) => {
    try {
      // Additional admin permission check for crew data export
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ 
          messageKey: "server.auth.notAuthenticated", 
          params: {} 
        });
      }

      const user = await storage.getUser(userId);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ 
          messageKey: "server.auth.adminRequired", 
          params: {} 
        });
      }

      // Get crew data using existing storage method
      const filters = {
        dateFrom: req.query.dateFrom as string,
        dateTo: req.query.dateTo as string,
        country: req.query.country as string,
        skinType: req.query.skinType as string,
      };

      // Remove undefined/empty filters
      const cleanedFilters = Object.fromEntries(
        Object.entries(filters).filter(([_, v]) => v && v !== 'all')
      );

      const crewData = await storage.getCrewReportsData(cleanedFilters);
      
      // Convert data to CSV format using existing helper function
      const csv = convertToCSV(crewData, 'crew');
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `crew-data.csv`;
      
      // Set appropriate headers for CSV download
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csv);
    } catch (error) {
      res.status(500).json({ 
        messageKey: "server.error.exportCrewCSV", 
        params: {} 
      });
    }
  });

  // Chart data endpoints for admin dashboard visualizations
  app.get('/api/reports/charts/user-growth', loadUserRBAC, requirePermission(PERMISSIONS.USER_READ), async (req: any, res) => {
    try {
      const { startDate, endDate } = req.query;
      const data = await storage.getUserGrowthChart(startDate, endDate);
      res.json(data);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchUserGrowthChart", params: {} });
    }
  });

  app.get('/api/reports/charts/campaign-status', loadUserRBAC, requirePermission(PERMISSIONS.CAMPAIGN_READ), async (req: any, res) => {
    try {
      const { startDate, endDate } = req.query;
      const data = await storage.getCampaignStatusChart(startDate, endDate);
      res.json(data);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchCampaignStatusChart", params: {} });
    }
  });

  // Comprehensive Metrics API Endpoints for VeriCrew Admin Dashboard

  // Time Series Metrics API - provides date-filtered aggregated data for dashboard charts
  app.get('/api/admin/metrics/timeseries', loadUserRBAC, requirePermission(PERMISSIONS.ALL), async (req: any, res) => {
    try {
      const validatedQuery = timeSeriesMetricsSchema.parse(req.query);
      const { startDate, endDate, interval } = validatedQuery;
      
      const start = new Date(startDate);
      const end = new Date(endDate);
      
      if (start >= end) {
        return res.status(400).json({ 
          messageKey: "server.validation.dateRange", 
          params: { message: "startDate must be before endDate" } 
        });
      }

      // Maximum date range validation (1 year)
      const maxRange = 365 * 24 * 60 * 60 * 1000; // 1 year in milliseconds
      if (end.getTime() - start.getTime() > maxRange) {
        return res.status(400).json({ 
          messageKey: "server.validation.dateRange", 
          params: { message: "Date range cannot exceed 1 year" } 
        });
      }

      const data = await storage.getTimeSeriesMetrics(start, end, interval);
      
      // Calculate summary metrics
      const totalUsers = data.reduce((sum, item) => sum + item.userCount, 0);
      const totalReviews = data.reduce((sum, item) => sum + item.reviewCount, 0);
      const totalVotes = data.reduce((sum, item) => sum + item.voteCount, 0);
      const totalCampaigns = data.reduce((sum, item) => sum + item.campaignCount, 0);

      res.json({
        data,
        summary: {
          totalUsers,
          totalReviews,
          totalVotes,
          totalCampaigns,
          dateRange: { startDate, endDate }
        }
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          messageKey: "server.validation.invalid", 
          params: { errors: error.errors } 
        });
      }
      res.status(500).json({ messageKey: "server.error.fetchTimeSeriesMetrics", params: {} });
    }
  });

  // User Tier Distribution API - shows distribution of users across Bronze/Silver/Gold/Diamond tiers
  app.get('/api/admin/metrics/user-tiers', loadUserRBAC, requirePermission(PERMISSIONS.USER_READ), async (req: any, res) => {
    try {
      const data = await storage.getUserTierDistribution();
      const total = data.reduce((sum, tier) => sum + tier.count, 0);

      res.json({
        data,
        total
      });
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchUserTierDistribution", params: {} });
    }
  });

  // Top Reviews API - most helpful reviews for credibility metrics
  app.get('/api/admin/metrics/top-reviews', loadUserRBAC, requirePermission(PERMISSIONS.REVIEW_READ), async (req: any, res) => {
    try {
      const validatedQuery = limitQuerySchema.parse(req.query);
      const { limit } = validatedQuery;

      const data = await storage.getTopReviews(limit);
      res.json({ data });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          messageKey: "server.validation.invalid", 
          params: { errors: error.errors } 
        });
      }
      res.status(500).json({ messageKey: "server.error.fetchTopReviews", params: {} });
    }
  });

  // Influential Crew API - top 10 most influential users based on various metrics
  app.get('/api/admin/metrics/influential-crew', loadUserRBAC, requirePermission(PERMISSIONS.USER_READ), async (req: any, res) => {
    try {
      const validatedQuery = limitQuerySchema.parse(req.query);
      const { limit } = validatedQuery;

      const data = await storage.getInfluentialCrew(limit);
      res.json({ data });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          messageKey: "server.validation.invalid", 
          params: { errors: error.errors } 
        });
      }
      res.status(500).json({ messageKey: "server.error.fetchInfluentialCrew", params: {} });
    }
  });

  // Campaign Performance API - performance metrics for campaigns with optional date filtering
  app.get('/api/admin/metrics/campaign-performance', loadUserRBAC, requirePermission(PERMISSIONS.CAMPAIGN_READ), async (req: any, res) => {
    try {
      const validatedQuery = campaignPerformanceSchema.parse(req.query);
      const { startDate, endDate } = validatedQuery;

      let start: Date | undefined;
      let end: Date | undefined;

      if (startDate && endDate) {
        start = new Date(startDate);
        end = new Date(endDate);
        
        if (start >= end) {
          return res.status(400).json({ 
            messageKey: "server.validation.dateRange", 
            params: { message: "startDate must be before endDate" } 
          });
        }
      }

      const data = await storage.getCampaignPerformance(start, end);
      res.json({ data });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          messageKey: "server.validation.invalid", 
          params: { errors: error.errors } 
        });
      }
      res.status(500).json({ messageKey: "server.error.fetchCampaignPerformance", params: {} });
    }
  });

  // Dashboard Summary API - real-time summary statistics for admin dashboard
  app.get('/api/admin/metrics/dashboard-summary', loadUserRBAC, requirePermission(PERMISSIONS.ALL), async (req: any, res) => {
    try {
      const data = await storage.getDashboardSummary();
      res.json(data);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchDashboardSummary", params: {} });
    }
  });

  app.get('/api/reports/charts/review-submissions', loadUserRBAC, requirePermission(PERMISSIONS.REVIEW_READ), async (req: any, res) => {
    try {
      const { startDate, endDate } = req.query;
      const data = await storage.getReviewSubmissionsChart(startDate, endDate);
      res.json(data);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchReviewSubmissionsChart", params: {} });
    }
  });

  app.get('/api/reports/charts/rating-distribution', loadUserRBAC, requirePermission(PERMISSIONS.REVIEW_READ), async (req: any, res) => {
    try {
      const { startDate, endDate } = req.query;
      const data = await storage.getRatingDistributionChart(startDate, endDate);
      res.json(data);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchRatingDistributionChart", params: {} });
    }
  });

  app.get('/api/reports/charts/campaign-creation', loadUserRBAC, requirePermission(PERMISSIONS.CAMPAIGN_READ), async (req: any, res) => {
    try {
      const { startDate, endDate } = req.query;
      const data = await storage.getCampaignCreationChart(startDate, endDate);
      res.json(data);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchCampaignCreationChart", params: {} });
    }
  });

  // DEPRECATED: This endpoint has race condition vulnerabilities - use /consume instead
  // This endpoint is kept for backward compatibility but should not be used
  app.post('/api/qr-codes/track', async (req, res) => {
    try {
      const { qrCodeId, ipAddress, userAgent } = req.body;
      
      if (!qrCodeId) {
        return res.status(400).json({ 
          success: false,
          code: QR_CODE_ERROR_CODES.UNAUTHORIZED,
          message: "qrCodeId is required. Use /consume endpoint for secure operations."
        });
      }

      // Security check: Verify QR code exists and is valid before allowing tracking
      const qrCode = await storage.getQRCode(qrCodeId);
      if (!qrCode) {
        return res.status(404).json({
          success: false,
          code: QR_CODE_ERROR_CODES.NOT_FOUND,
          message: "QR code not found"
        });
      }

      if (!qrCode.isActive) {
        return res.status(400).json({
          success: false,
          code: QR_CODE_ERROR_CODES.INACTIVE,
          message: "QR code is deactivated"
        });
      }

      // Log warning about deprecated endpoint usage

      const usage = await storage.createQRCodeUsage({
        qrCodeId,
        ipAddress: ipAddress || req.ip,
        userAgent: userAgent || req.get('User-Agent'),
      });

      // Update QR code usage count (this still has race condition risk!)
      await storage.updateQRCodeUsage(qrCodeId);

      res.json({
        success: true,
        code: QR_CODE_ERROR_CODES.SUCCESS,
        usage,
        warning: "This endpoint is deprecated. Use /api/qr-codes/consume for atomic operations."
      });
    } catch (error) {
      res.status(500).json({ 
        success: false,
        code: QR_CODE_ERROR_CODES.UNAUTHORIZED,
        message: "Internal server error"
      });
    }
  });

  app.get('/api/qr-codes/:code', async (req, res) => {
    try {
      const { code } = req.params;
      
      const qrCode = await storage.getQRCodeByCode(code);
      
      if (!qrCode) {
        return res.status(404).json({ messageKey: "server.auth.qrCodeNotFound", params: {} });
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
      res.status(500).json({ messageKey: "server.error.fetchQRCode", params: {} });
    }
  });

  // Crew member routes
  app.get('/api/crew/campaigns', async (req: any, res) => {
    try {
      if (!req.user?.claims?.sub) {
        return res.status(401).json({ 
          messageKey: "server.error.notAuthenticated", 
          params: {} 
        });
      }
      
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
          id: assignment.campaignId,
          name: 'Loading...',
          description: 'Campaign details loading...',
          brand: null,
          region: 'KR',
          perks: [],
          slotsTotal: 0,
          slotsRemaining: 0,
          applicationStart: new Date().toISOString(),
          applicationEnd: new Date().toISOString(),
          bannerImageUrl: null,
          status: 'active',
          testingPeriodDays: 14,
          createdAt: new Date().toISOString(),
          requiredTier: null,
          requiredVerry: 0,
          isPremium: false,
          product: null,
        },
      }));
      
      res.json(assignmentsDTO);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchCampaigns", params: {} });
    }
  });

  // Brand-based Recommendations API - Get personalized campaign recommendations
  app.get('/api/crew/recommendations', async (req: any, res) => {
    try {
      if (!req.user?.claims?.sub) {
        return res.status(401).json({ 
          messageKey: "server.error.notAuthenticated", 
          params: {} 
        });
      }

      const userId = req.user.claims.sub;
      const limit = parseInt(req.query.limit as string) || 10;

      // Get brand-based recommendations using participation history
      const recommendations = await storage.getBrandBasedRecommendations(userId, limit);
      
      res.json({
        recommendations,
        message: recommendations.length > 0 
          ? "추천 캠페인을 찾았습니다." 
          : "현재 추천할 수 있는 캠페인이 없습니다. 더 많은 리뷰를 작성해보세요!"
      });
    } catch (error) {
      console.error('Error fetching brand-based recommendations:', error);
      res.status(500).json({ 
        messageKey: "server.error.fetchRecommendationsFailed", 
        params: {} 
      });
    }
  });

  // 🧠 AI 추천 엔드포인트: 가중치 기반 매칭 시스템
  app.get('/api/crew/ai-recommendations', async (req: any, res) => {
    try {
      if (!req.user?.claims?.sub) {
        return res.status(401).json({ 
          messageKey: "server.error.notAuthenticated", 
          params: {} 
        });
      }

      const userId = req.user.claims.sub;
      const limit = parseInt(req.query.limit as string) || 5;

      // AI 매칭 엔진으로 가중치 기반 추천 가져오기
      const aiResults = await storage.getAIRecommendations(userId, limit);
      
      res.json({
        success: true,
        recommendations: aiResults.recommendations,
        totalScanned: aiResults.totalCampaigns,
        message: aiResults.recommendations.length > 0 
          ? "VeriCrew AI가 분석한 맞춤 캠페인을 찾았습니다!" 
          : "현재 추천할 수 있는 캠페인이 없습니다. 프로필을 더 완성해보세요!"
      });
    } catch (error) {
      console.error('Error fetching AI recommendations:', error);
      res.status(500).json({ 
        messageKey: "server.error.fetchAIRecommendationsFailed", 
        params: {} 
      });
    }
  });

  // User Satisfied Brands API - Get brands user was satisfied with
  app.get('/api/crew/satisfied-brands', async (req: any, res) => {
    try {
      if (!req.user?.claims?.sub) {
        return res.status(401).json({ 
          messageKey: "server.error.notAuthenticated", 
          params: {} 
        });
      }

      const userId = req.user.claims.sub;
      const satisfiedBrands = await storage.getUserSatisfiedBrands(userId);
      
      res.json({
        brands: satisfiedBrands,
        count: satisfiedBrands.length
      });
    } catch (error) {
      console.error('Error fetching satisfied brands:', error);
      res.status(500).json({ 
        messageKey: "server.error.fetchSatisfiedBrandsFailed", 
        params: {} 
      });
    }
  });

  app.post('/api/crew/accept-campaign', async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { assignmentId } = req.body;

      if (!assignmentId) {
        return res.status(400).json({ messageKey: "server.validation.assignmentIdRequired", params: {} });
      }

      // Verify assignment ownership
      const isOwner = await storage.verifyAssignmentOwnership(assignmentId, userId);
      if (!isOwner) {
        return res.status(403).json({ messageKey: "server.auth.unauthorized", params: {} });
      }

      const assignment = await storage.updateCampaignAssignmentStatus(assignmentId, 'accepted');
      
      // Award points for accepting campaign
      await gamificationService.awardPoints(userId, "CAMPAIGN_ACCEPTED", assignmentId, "campaign_accept");
      
      res.json(assignment);
    } catch (error) {
      res.status(400).json({ messageKey: "server.error.acceptCampaign", params: {} });
    }
  });

  app.post('/api/crew/shipping-address', async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { assignmentId } = req.body;
      const shippingData = shippingAddressSchema.parse(req.body.address);

      if (!assignmentId) {
        return res.status(400).json({ messageKey: "server.validation.assignmentIdRequired", params: {} });
      }

      // Verify assignment ownership
      const isOwner = await storage.verifyAssignmentOwnership(assignmentId, userId);
      if (!isOwner) {
        return res.status(403).json({ messageKey: "server.auth.unauthorized", params: {} });
      }

      const assignment = await storage.updateShippingAddress(assignmentId, shippingData);
      
      // Award points for providing shipping address
      await gamificationService.awardPoints(userId, "SHIPPING_CONFIRMED", assignmentId, "shipping_confirm");
      
      res.json(assignment);
    } catch (error) {
      res.status(400).json({ messageKey: "server.error.updateShippingAddress", params: {} });
    }
  });

  app.post('/api/crew/submit-review', async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { assignmentId, productId, ...reviewData } = req.body;
      const review = reviewSubmissionSchema.parse(reviewData);

      if (!assignmentId || !productId) {
        return res.status(400).json({ messageKey: "server.validation.assignmentProductRequired", params: {} });
      }

      // Verify assignment ownership
      const isOwner = await storage.verifyAssignmentOwnership(assignmentId, userId);
      if (!isOwner) {
        return res.status(403).json({ messageKey: "server.auth.unauthorized", params: {} });
      }

      const submittedReview = await storage.createReview({
        assignmentId,
        userId,
        productId,
        ...review,
        satisfactionScore: review.overallRating, // Use overallRating as satisfactionScore
        photoUrls: review.photoUrls || null,
        helpfulCount: 0,
      });

      // Award points for submitting review
      await gamificationService.awardPoints(userId, "REVIEW_SUBMITTED", submittedReview.id, "review");
      
      // Mark campaign as completed and award completion points
      await storage.updateCampaignAssignmentStatus(assignmentId, 'completed');
      await gamificationService.awardPoints(userId, "CAMPAIGN_COMPLETED", assignmentId, "campaign_complete");

      // Get user and product info for real-time event
      const user = await storage.getUser(userId);
      const product = await storage.getProduct(productId);
      const reportsMetrics = await storage.getReportsMetrics();

      // Broadcast real-time event for review creation
      const reviewEvent: RealtimeMetricEvent = {
        type: 'review_created',
        timestamp: new Date().toISOString(),
        data: {
          reviewId: submittedReview.id,
          userId: user?.id,
          userName: `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Anonymous',
          productName: product?.name || 'Unknown Product',
          rating: review.overallRating,
          totalReviews: (reportsMetrics.totalReviews || 0) + 1,
        },
        description: `${`${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'User'} wrote a ${review.overallRating}⭐ review for ${product?.name || 'a product'}`
      };

      await broadcastEvent(reviewEvent);

      // Broadcast metrics update after review submission (affects total reviews and completion rates)
      await broadcastMetricsUpdate();

      // Delayed dashboard summary update
      setTimeout(async () => {
        await broadcastDashboardSummaryUpdate();
      }, 5000);

      res.json(submittedReview);
    } catch (error) {
      res.status(400).json({ messageKey: "server.error.submitReview", params: {} });
    }
  });

  // Review voting endpoints
  // POST /api/reviews/:reviewId/vote - Add helpful vote
  app.post('/api/reviews/:reviewId/vote', async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { reviewId } = req.params;

      // Validation
      if (!reviewId) {
        return res.status(400).json({ 
          messageKey: "server.validation.reviewIdRequired", 
          params: {} 
        });
      }

      // Check if review exists and validate ownership
      const review = await storage.getReviewById(reviewId);
      if (!review) {
        return res.status(404).json({ 
          messageKey: "server.review.notFound", 
          params: {} 
        });
      }

      // Cannot vote for own review
      if (review.userId === userId) {
        return res.status(403).json({ 
          messageKey: "server.vote.cannotVoteOwnReview", 
          params: {} 
        });
      }

      // Create vote (returns existing vote if already voted)
      const vote = await storage.createReviewVote({
        reviewId,
        userId
      });

      if (vote) {
        // Get user info and review details for real-time event
        const voter = await storage.getUser(userId);
        const reviewAuthor = await storage.getUser(review.userId);
        const product = await storage.getProduct(review.productId);
        const reportsMetrics = await storage.getReportsMetrics();

        // Broadcast real-time event for helpful vote
        const voteEvent: RealtimeMetricEvent = {
          type: 'helpful_vote',
          timestamp: new Date().toISOString(),
          data: {
            reviewId,
            voterId: voter?.id,
            voterName: `${voter?.firstName || ''} ${voter?.lastName || ''}`.trim() || 'Anonymous',
            reviewAuthor: `${reviewAuthor?.firstName || ''} ${reviewAuthor?.lastName || ''}`.trim() || 'Anonymous',
            productName: product?.name || 'Unknown Product',
            totalVotes: (reportsMetrics as any).totalHelpfulVotes || 0,
          },
          description: `${`${voter?.firstName || ''} ${voter?.lastName || ''}`.trim() || 'User'} found ${`${reviewAuthor?.firstName || ''} ${reviewAuthor?.lastName || ''}`.trim() || 'a user'}'s review helpful`
        };

        await broadcastEvent(voteEvent);

        // Delayed dashboard summary update
        setTimeout(async () => {
          await broadcastDashboardSummaryUpdate();
        }, 3000);

        res.status(201).json({
          success: true,
          vote,
          messageKey: "server.vote.created",
          params: {}
        });
      } else {
        res.status(200).json({
          success: true,
          messageKey: "server.vote.alreadyExists",
          params: {}
        });
      }

    } catch (error) {
      res.status(500).json({ 
        messageKey: "server.error.internal", 
        params: {} 
      });
    }
  });

  // DELETE /api/reviews/:reviewId/vote - Remove helpful vote
  app.delete('/api/reviews/:reviewId/vote', async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { reviewId } = req.params;

      // Validation
      if (!reviewId) {
        return res.status(400).json({ 
          messageKey: "server.validation.reviewIdRequired", 
          params: {} 
        });
      }

      // Delete vote
      await storage.deleteReviewVote(reviewId, userId);

      res.json({
        success: true,
        messageKey: "server.vote.deleted",
        params: {}
      });

    } catch (error) {
      res.status(500).json({ 
        messageKey: "server.error.internal", 
        params: {} 
      });
    }
  });

  // GET /api/reviews/:reviewId/vote - Check vote status
  app.get('/api/reviews/:reviewId/vote', async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { reviewId } = req.params;

      const vote = await storage.getReviewVote(reviewId, userId);

      res.json({
        hasVoted: !!vote,
        vote: vote || null
      });

    } catch (error) {
      res.status(500).json({ 
        messageKey: "server.error.internal", 
        params: {} 
      });
    }
  });

  // GET /api/reviews - Get public reviews with current user's vote status
  app.get('/api/reviews', async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub; // Optional - can work for unauthenticated users
      const { 
        sortBy = 'newest', 
        limit = 20, 
        offset = 0,
        productId,
        campaignId 
      } = req.query;

      const reviews = await storage.getReviewsWithVotes(
        userId,
        {
          sortBy: sortBy as string,
          limit: parseInt(limit as string),
          offset: parseInt(offset as string),
          productId: productId as string,
          campaignId: campaignId as string
        }
      );

      res.json(reviews);

    } catch (error) {
      res.status(500).json({ 
        messageKey: "server.error.fetchReviews", 
        params: {} 
      });
    }
  });

  // Gamification routes
  app.get('/api/gamification/status', async (req: any, res) => {
    try {
      if (!req.user?.claims?.sub) {
        return res.status(401).json({ 
          messageKey: "server.error.notAuthenticated", 
          params: {} 
        });
      }
      
      const firebaseUserId = req.user.claims.sub;
      
      // Get the internal database user ID
      let user = await storage.getUser(firebaseUserId);
      
      // Check if user exists by email (for Firebase UID changes)
      if (!user) {
        const existingUserByEmail = await storage.getUserByEmail(req.user.claims.email || '');
        if (existingUserByEmail) {
          user = existingUserByEmail;
        }
      }
      
      if (!user) {
        return res.status(404).json({ 
          messageKey: "server.error.userNotFound", 
          params: {} 
        });
      }
      
      const userId = user.id; // Use internal database user ID
      
      // Initialize achievements if not done
      await gamificationService.initializeAchievements();
      
      // Update daily streak
      await gamificationService.updateDailyStreak(userId);
      
      const status = await gamificationService.getUserGamificationStatus(userId);
      res.json(status);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchGamificationStatus", params: {} });
    }
  });

  app.get('/api/gamification/leaderboard', async (req: any, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const leaderboard = await gamificationService.getLeaderboard(limit);
      res.json(leaderboard);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchLeaderboard", params: {} });
    }
  });

  // Skin Quiz routes
  app.get('/api/skin-quiz/active', async (req: any, res) => {
    try {
      const activeQuiz = await storage.getActiveSkinQuiz();
      if (!activeQuiz) {
        return res.status(404).json({ 
          messageKey: "server.error.noActiveSkinQuiz", 
          params: {} 
        });
      }
      res.json(activeQuiz);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchActiveSkinQuiz", params: {} });
    }
  });

  app.get('/api/skin-quiz/:quizId/questions', async (req: any, res) => {
    try {
      const { quizId } = req.params;
      const questions = await storage.getSkinQuizQuestions(quizId);
      res.json(questions);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchSkinQuizQuestions", params: {} });
    }
  });

  app.get('/api/skin-quiz/:quizId/status', async (req: any, res) => {
    try {
      if (!req.user?.claims?.sub) {
        return res.status(401).json({ 
          messageKey: "server.error.notAuthenticated", 
          params: {} 
        });
      }

      const firebaseUserId = req.user.claims.sub;
      const user = await storage.getUserByEmail(req.user.claims.email);
      
      if (!user) {
        return res.status(404).json({ 
          messageKey: "server.error.userNotFound", 
          params: {} 
        });
      }

      const { quizId } = req.params;
      const status = await storage.getUserSkinQuizStatus(user.id, quizId);
      res.json(status);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchSkinQuizStatus", params: {} });
    }
  });

  app.post('/api/skin-quiz/:quizId/submit', async (req: any, res) => {
    try {
      if (!req.user?.claims?.sub) {
        return res.status(401).json({ 
          messageKey: "server.error.notAuthenticated", 
          params: {} 
        });
      }

      const firebaseUserId = req.user.claims.sub;
      const user = await storage.getUserByEmail(req.user.claims.email);
      
      if (!user) {
        return res.status(404).json({ 
          messageKey: "server.error.userNotFound", 
          params: {} 
        });
      }

      const { quizId } = req.params;
      const { responses } = req.body;

      if (!Array.isArray(responses) || responses.length === 0) {
        return res.status(400).json({ 
          messageKey: "server.error.invalidQuizResponses", 
          params: {} 
        });
      }

      // Check if user already completed this quiz
      const existingStatus = await storage.getUserSkinQuizStatus(user.id, quizId);
      if (existingStatus.hasCompleted) {
        return res.status(409).json({ 
          messageKey: "server.error.quizAlreadyCompleted", 
          params: {} 
        });
      }

      // Prepare responses with user ID and quiz ID
      const processedResponses = responses.map((response: any) => ({
        userId: user.id,
        quizId,
        questionId: response.questionId,
        response: response.response,
        responseText: response.responseText || null,
      }));

      // Save responses
      const savedResponses = await storage.saveSkinQuizResponses(processedResponses);

      // Generate result and award points
      const result = await storage.generateSkinQuizResult(user.id, quizId, savedResponses);

      // Award gamification points
      await gamificationService.awardPoints(
        user.id,
        "50", // SKIN_QUIZ_COMPLETED points
        'skin_quiz_completed',
        `Completed skin quiz: ${quizId}`
      );

      res.json({
        success: true,
        result,
        pointsAwarded: 50
      });
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.submitSkinQuiz", params: {} });
    }
  });

  // Object storage routes for photo uploads
  // Community routes
  app.get('/api/community/posts', async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { category } = req.query;
      const filters: any = {};
      if (category && category !== 'all') filters.category = category as string;

      const posts = await storage.getCommunityPosts(filters, userId);
      res.json(posts);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchCommunityPosts", params: {} });
    }
  });

  app.post('/api/community/posts', async (req: any, res) => {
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
      res.status(400).json({ messageKey: "server.error.createPost", params: {} });
    }
  });

  app.get('/api/community/posts/:postId/comments', async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { postId } = req.params;
      const comments = await storage.getCommunityComments(postId, userId);
      res.json(comments);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchComments", params: {} });
    }
  });

  app.post('/api/community/posts/:postId/comments', async (req: any, res) => {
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
      res.status(400).json({ messageKey: "server.error.createComment", params: {} });
    }
  });

  app.post('/api/community/posts/:postId/like', async (req: any, res) => {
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
      res.status(500).json({ messageKey: "server.error.togglePostLike", params: {} });
    }
  });

  app.post('/api/community/comments/:commentId/like', async (req: any, res) => {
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
      res.status(500).json({ messageKey: "server.error.togglePostLike", params: {} });
    }
  });

  // Campaign discovery and application routes - EMERGENCY FIX
  app.get('/api/campaigns', async (req, res) => {
    try {
      
      // Get campaigns directly from storage with minimal processing
      const allCampaigns = await storage.listCampaigns();
      
      // Apply basic pagination
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = parseInt(req.query.offset as string) || 0;
      const campaigns = allCampaigns.slice(offset, offset + limit);
      
      // Create minimal safe response without any schema validation
      const safeResponse = {
        campaigns: campaigns.map(c => ({
          id: c.id || "",
          name: c.name || "Unknown Campaign",
          description: c.description || null,
          brand: c.brand || "Unknown",
          region: c.region || "Global",
          perks: c.perks || [],
          slotsTotal: c.slotsTotal || 0,
          slotsRemaining: c.slotsRemaining || 0,
          applicationStart: c.applicationStart ? c.applicationStart.toISOString() : new Date().toISOString(),
          applicationEnd: c.applicationEnd ? c.applicationEnd.toISOString() : new Date().toISOString(),
          bannerImageUrl: c.bannerImageUrl || null,
          status: c.status || "active",
          testingPeriodDays: c.testingPeriodDays || null,
          createdAt: c.createdAt ? c.createdAt.toISOString() : new Date().toISOString(),
          // Premium fields with guaranteed safe defaults
          requiredTier: null,
          requiredVerry: 0,
          isPremium: false,
          product: c.product ? {
            id: c.product.id || "",
            name: c.product.name || "Unknown Product",
            category: c.product.category || "skincare",
            targetSkinTypes: c.product.targetSkinTypes || [],
            targetConcerns: c.product.targetConcerns || [],
            imageUrl: c.product.imageUrl || null,
          } : null,
        })),
        total: allCampaigns.length,
        limit: limit,
        offset: offset,
      };
      
      res.json(safeResponse);
      
    } catch (error) {
      res.status(500).json({ 
        error: "Emergency mode: Campaign fetch failed", 
        message: (error as Error).message,
        debug: true 
      });
    }
  });

  app.get('/api/campaigns/:id', async (req, res) => {
    try {
      const { id } = req.params;
      
      if (!id) {
        return res.status(400).json({ messageKey: "server.validation.campaignIdRequired", params: {} });
      }
      
      // Get detailed campaign information with product details
      const campaigns = await storage.listCampaigns();
      const campaign = campaigns.find(c => c.id === id);
      
      if (!campaign) {
        return res.status(404).json({ messageKey: "server.auth.campaignNotFound", params: {} });
      }
      
      // Check if campaign application window is open
      const now = new Date();
      const isApplicationOpen = now >= campaign.applicationStart && now <= campaign.applicationEnd;
      
      // Transform to DTO format with additional fields and guaranteed defaults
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
        // Premium campaign eligibility fields with guaranteed defaults
        requiredTier: campaign.requiredTier || null,
        requiredVerry: typeof campaign.requiredVerry === 'number' ? campaign.requiredVerry : 0,
        isPremium: Boolean(campaign.isPremium),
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
      res.status(500).json({ messageKey: "server.error.fetchCampaignDetails", params: {} });
    }
  });

  app.post('/api/campaigns/:id/apply', async (req: any, res) => {
    try {
      const { id: campaignId } = req.params;
      const userId = req.user.claims.sub;
      
      if (!campaignId) {
        return res.status(400).json({ messageKey: "server.validation.campaignIdRequired", params: {} });
      }
      
      // Apply to campaign (this handles validation, slot management, and duplicate prevention)
      const assignment = await storage.applyToCampaign(campaignId, userId);
      
      // Award points for applying to campaign
      await gamificationService.awardPoints(userId, "APPLICATION_SUBMITTED", campaignId, "campaign_apply");
      
      // Get campaign and user info for real-time event
      const campaign = await storage.getCampaign(campaignId);
      const user = await storage.getUser(userId);
      const campaignMetrics = await storage.getCampaignMetrics();

      // Broadcast real-time event for campaign application
      const applicationEvent: RealtimeMetricEvent = {
        type: 'campaign_applied',
        timestamp: new Date().toISOString(),
        data: {
          campaignId,
          campaignName: campaign?.name || 'Unknown Campaign',
          userId: user?.id,
          userName: `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Anonymous',
          applicationCount: campaignMetrics.totalApplicants || 0,
        },
        description: `${`${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'User'} applied to ${campaign?.name || 'a campaign'}`
      };

      await broadcastEvent(applicationEvent);
      
      // Broadcast metrics update after campaign application (affects total applicants)
      await broadcastMetricsUpdate();

      // Delayed dashboard summary update
      setTimeout(async () => {
        await broadcastDashboardSummaryUpdate();
      }, 5000);
      
      res.json({
        messageKey: "server.success.appliedToCampaign",
        assignment,
      });
    } catch (error) {
      
      // Handle specific error cases
      if (error instanceof Error) {
        if (error.message.includes("already applied")) {
          return res.status(409).json({ messageKey: "server.complex.duplicateApplication", params: {} });
        }
        if (error.message.includes("No remaining slots")) {
          return res.status(409).json({ messageKey: "server.complex.campaignFull", params: {} });
        }
        if (error.message.includes("Application window")) {
          return res.status(409).json({ messageKey: "server.complex.applicationClosed", params: {} });
        }
        if (error.message.includes("not found")) {
          return res.status(404).json({ messageKey: "server.auth.campaignNotFound", params: {} });
        }
        if (error.message.includes("Premium campaign eligibility not met")) {
          // Parse the detailed error information
          try {
            const errorMatch = error.message.match(/Premium campaign eligibility not met: (.+)/);
            const eligibilityInfo = errorMatch ? JSON.parse(errorMatch[1]) : {};
            
            return res.status(403).json({
              messageKey: "server.campaign.eligibilityRequired",
              params: {
                requiredTier: eligibilityInfo.requiredTier || null,
                requiredVerry: eligibilityInfo.requiredVerry || 0,
                userTier: eligibilityInfo.userTier || null,
                userPoints: eligibilityInfo.userPoints || 0,
              },
              eligibilityInfo: {
                isPremium: eligibilityInfo.isPremium || false,
                requiredTier: eligibilityInfo.requiredTier || null,
                requiredVerry: eligibilityInfo.requiredVerry || 0,
                userTier: eligibilityInfo.userTier || null,
                userPoints: eligibilityInfo.userPoints || 0,
                meetsRequirements: false,
                meetsTierRequirement: eligibilityInfo.requiredTier ? 
                  (eligibilityInfo.userTier && eligibilityInfo.userTier !== 'bronze' ? true : false) : true,
                meetsPointsRequirement: eligibilityInfo.requiredVerry > 0 ? 
                  (eligibilityInfo.userPoints >= eligibilityInfo.requiredVerry) : true,
              }
            });
          } catch (parseError) {
            return res.status(403).json({ 
              messageKey: "server.campaign.eligibilityRequired", 
              params: {} 
            });
          }
        }
        if (error.message.includes("Unable to verify campaign eligibility")) {
          return res.status(500).json({ messageKey: "server.error.verifyEligibility", params: {} });
        }
      }
      
      res.status(400).json({ messageKey: "server.error.applyToCampaign", params: {} });
    }
  });

  // Public brands endpoint for dropdowns/carousels
  app.get('/api/brands', async (req, res) => {
    try {
      const brands = await storage.listBrands();
      res.json(brands);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchBrands", params: {} });
    }
  });

  // Admin-only brand management endpoints
  app.get('/api/admin/brands', async (req: any, res) => {
    try {
      const brands = await storage.getBrands();
      res.json(brands);
    } catch (error) {
      res.status(500).json({ messageKey: "server.error.fetchBrands", params: {} });
    }
  });

  app.post('/api/admin/brands', async (req: any, res) => {
    try {
      const parsedData = insertBrandSchema.parse(req.body);
      const brandData = {
        ...parsedData,
        description: req.body.description ?? null,
        logoUrl: req.body.logoUrl ?? null,
        website: req.body.website ?? null,
        country: req.body.country ?? "South Korea",
        isActive: req.body.isActive ?? true
      };
      const brand = await storage.createBrand(brandData);
      res.json(brand);
    } catch (error) {
      res.status(400).json({ messageKey: "server.error.createBrand", params: {} });
    }
  });

  app.put('/api/admin/brands/:id', async (req: any, res) => {
    try {
      const { id } = req.params;
      const parsedData = insertBrandSchema.partial().parse(req.body);
      
      const brandData = {
        ...parsedData,
        description: req.body.description ?? null,
        logoUrl: req.body.logoUrl ?? null,
        website: req.body.website ?? null,
        country: req.body.country ?? null
      };
      
      const brand = await storage.updateBrand(id, brandData);
      res.json(brand);
    } catch (error) {
      res.status(400).json({ messageKey: "server.error.updateBrand", params: {} });
    }
  });

  app.delete('/api/admin/brands/:id', async (req: any, res) => {
    try {
      const { id } = req.params;
      
      // Check if brand can be deleted (no dependencies)
      const products = await storage.getProducts();
      const brandProducts = products.filter(product => product.brandId === id);
      
      if (brandProducts.length > 0) {
        return res.status(400).json({ 
          messageKey: "server.complex.cannotDeleteBrand", 
          params: { dependencies: brandProducts.map(p => ({ id: p.id, name: p.name })) }
        });
      }

      await storage.deleteBrand(id);
      res.json({ messageKey: "server.success.deleteBrand", params: {} });
    } catch (error) {
      res.status(400).json({ messageKey: "server.error.deleteBrand", params: {} });
    }
  });

  const objectStorageService = new ObjectStorageService();

  app.get("/objects/:objectPath(*)", async (req, res) => {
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
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", async (req, res) => {
    try {
      console.log("🔧 Object Storage: 업로드 URL 요청 받음");
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      console.log("✅ Object Storage: 업로드 URL 생성 성공:", uploadURL ? "URL 생성됨" : "❌ URL이 null");
      res.json({ uploadURL });
    } catch (error) {
      console.error("❌ Object Storage: 업로드 URL 생성 실패:", error);
      res.status(500).json({ messageKey: "server.error.getUploadUrl", params: {} });
    }
  });

  // Product image upload endpoint for admin uploads
  app.put("/api/product-images", verifyFirebaseToken, loadUserRBAC, requirePermission(PERMISSIONS.MANAGE_PRODUCTS), async (req, res) => {
    if (!req.body.imageURL) {
      return res.status(400).json({ error: "imageURL is required" });
    }

    const userId = (req as any).user?.claims?.sub;

    try {
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.imageURL,
        {
          owner: userId,
          visibility: "public", // Product images should be public
        }
      );

      res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting product image:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Brand logo upload endpoint for admin uploads
  app.put("/api/brand-images", verifyFirebaseToken, loadUserRBAC, requirePermission(PERMISSIONS.MANAGE_PRODUCTS), async (req, res) => {
    if (!req.body.imageURL) {
      return res.status(400).json({ error: "imageURL is required" });
    }

    const userId = (req as any).user?.claims?.sub;

    try {
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.imageURL,
        {
          owner: userId,
          visibility: "public", // Brand logos should be public
        }
      );

      res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting brand logo:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/review-photos", async (req, res) => {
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
      res.status(500).json({ messageKey: "server.error.internalError", params: {} });
    }
  });

  // CSV Export endpoint for all database tables
  app.get('/api/admin/export/csv', loadUserRBAC, requirePermission(PERMISSIONS.REPORT_EXPORT), async (req: any, res) => {
    try {
      console.log('Starting CSV export for all tables...');
      
      // Set headers for CSV download
      const timestamp = new Date().toISOString().replace(/[:]/g, '-').split('.')[0];
      const filename = `vericrew-database-export-${timestamp}.csv`;
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Cache-Control', 'no-cache');
      
      // Helper function to escape CSV values
      const escapeCsv = (value: any): string => {
        if (value === null || value === undefined) return '';
        const str = String(value);
        if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      // Helper function to convert objects/arrays to JSON strings
      const serializeField = (value: any): string => {
        if (value === null || value === undefined) return '';
        if (Array.isArray(value) || (typeof value === 'object' && value.constructor === Object)) {
          return escapeCsv(JSON.stringify(value));
        }
        if (value instanceof Date) {
          return value.toISOString();
        }
        return escapeCsv(value);
      };

      let csvContent = '';
      
      // Export each collection
      const collections = ['users', 'brands', 'products', 'campaigns', 'reviews'];
      
      for (const collectionName of collections) {
        console.log(`Exporting ${collectionName} collection...`);
        
        csvContent += `\n\n=== ${collectionName.toUpperCase()} ===\n`;
        
        let data: any[] = [];
        
        // Get data based on collection type
        switch (collectionName) {
          case 'users':
            // Get crew members (all users)
            data = await storage.getCrewMembers();
            break;
          case 'brands':
            data = await storage.getBrands();
            break;
          case 'products':
            data = await storage.getProducts();
            break;
          case 'campaigns':
            data = await storage.getCampaigns({});
            break;
          case 'reviews':
            data = await storage.getSubmissionResults();
            break;
        }
        
        if (data.length === 0) {
          csvContent += `No data found in ${collectionName}\n`;
          continue;
        }
        
        // Get headers from first row
        const headers = Object.keys(data[0]);
        csvContent += headers.join(',') + '\n';
        
        // Add data rows
        for (const row of data) {
          const csvRow = headers.map(header => serializeField(row[header])).join(',');
          csvContent += csvRow + '\n';
        }
        
        csvContent += `\nTotal ${collectionName}: ${data.length} records\n`;
      }
      
      // Add export metadata at the beginning
      const exportInfo = `VeriCrew Database Export
Generated: ${new Date().toISOString()}
Exported by: ${req.rbacUser?.email || 'Unknown'}
Total collections: ${collections.length}

`;
      
      res.send(exportInfo + csvContent);
      
    } catch (error) {
      console.error('CSV export error:', error);
      res.status(500).json({ 
        error: 'Failed to export CSV',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // KPI API endpoints for admin dashboard charts
  
  // 총 크루 수 추이 (Total crew count trend) - Line chart data
  app.get('/api/admin/kpi/crew-growth', loadUserRBAC, requirePermission(PERMISSIONS.REPORT_VIEW), async (req: any, res) => {
    try {
      console.log('Fetching crew growth KPI data...');
      
      const { startDate, endDate } = req.query;
      const start = startDate ? new Date(startDate) : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000); // Default: last 90 days
      const end = endDate ? new Date(endDate) : new Date();
      
      // Get crew growth data using existing functionality
      const crewGrowthData = await storage.getUserGrowthChart(
        start.toISOString().split('T')[0], 
        end.toISOString().split('T')[0]
      );
      
      // Transform data for line chart
      const chartData = crewGrowthData.map((item: any) => ({
        date: item.date,
        count: item.count,
        totalCrew: item.count // Cumulative total
      }));
      
      res.json({
        title: '총 크루 수 추이',
        description: '일별 크루 가입 현황',
        data: chartData,
        period: {
          startDate: start.toISOString().split('T')[0],
          endDate: end.toISOString().split('T')[0]
        }
      });
    } catch (error) {
      console.error('Crew growth KPI error:', error);
      res.status(500).json({ 
        error: 'Failed to fetch crew growth data',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // 크루 피부 타입 분포 (Crew skin type distribution) - Pie chart data
  app.get('/api/admin/kpi/skin-type-distribution', loadUserRBAC, requirePermission(PERMISSIONS.REPORT_VIEW), async (req: any, res) => {
    try {
      console.log('Fetching skin type distribution KPI data...');
      
      // Get all crew members
      const crewMembers = await storage.getCrewMembers();
      
      // Count skin types
      const skinTypeCount: { [key: string]: number } = {};
      let totalWithSkinType = 0;
      
      crewMembers.forEach((member: any) => {
        if (member.skinType) {
          const skinType = member.skinType;
          skinTypeCount[skinType] = (skinTypeCount[skinType] || 0) + 1;
          totalWithSkinType++;
        }
      });
      
      // Transform to chart data format
      const chartData = Object.entries(skinTypeCount).map(([skinType, count]) => ({
        skinType: skinType,
        count: count,
        percentage: Math.round((count / totalWithSkinType) * 100),
        label: getSkinTypeLabel(skinType)
      }));
      
      // Sort by count (descending)
      chartData.sort((a, b) => b.count - a.count);
      
      function getSkinTypeLabel(skinType: string): string {
        const labels: { [key: string]: string } = {
          'dry': '건성',
          'oily': '지성',
          'combination': '복합성',
          'sensitive': '민감성',
          'normal': '정상'
        };
        return labels[skinType] || skinType;
      }
      
      res.json({
        title: '크루 피부 타입 분포',
        description: '등록된 크루들의 피부 타입별 분포 현황',
        data: chartData,
        summary: {
          totalCrew: crewMembers.length,
          totalWithSkinType: totalWithSkinType,
          completionRate: Math.round((totalWithSkinType / crewMembers.length) * 100)
        }
      });
    } catch (error) {
      console.error('Skin type distribution KPI error:', error);
      res.status(500).json({ 
        error: 'Failed to fetch skin type distribution data',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Test event trigger endpoint for WebSocket validation (development only)
  app.post('/api/admin/test/trigger-event', async (req: any, res) => {
    try {
      const { eventType = 'user_joined' } = req.body;
      
      
      // Create a test event
      const testEvent: RealtimeMetricEvent = {
        type: eventType,
        timestamp: new Date().toISOString(),
        description: `Test ${eventType} event triggered manually for WebSocket validation`,
        data: {
          source: 'manual_trigger',
          triggeredBy: req.user?.claims?.sub,
          testId: `test-${Date.now()}`,
          userId: `test-${Date.now()}`,
          userName: 'Test User'
        }
      };

      // Broadcast the test event using the imported broadcast function
      await broadcastEvent(testEvent);
      
      
      res.json({ 
        success: true, 
        message: `Test event '${eventType}' broadcasted to all connected admin clients`,
        event: testEvent
      });
      
    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to trigger test event',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Development-only route for testing campaign creation without Firebase token
  if (process.env.NODE_ENV === 'development') {
    app.post('/api/dev/admin/campaigns', async (req: any, res) => {
      try {
        const parsedData = insertCampaignSchema.parse(req.body);
        
        // Use default survey form if not provided
        const surveyFormId = parsedData.surveyFormId || 'default-product-review';
        
        const campaignData = {
          ...parsedData,
          description: req.body.description ?? null,
          status: req.body.status ?? "active",
          brand: parsedData.brand ?? null,
          surveyFormId: surveyFormId,
          internalNotes: req.body.internalNotes ?? null,
          testingPeriodDays: req.body.testingPeriodDays ?? null,
          perks: req.body.perks ?? null,
          slotsRemaining: parsedData.slotsRemaining ?? null,
          bannerImageUrl: parsedData.bannerImageUrl ?? null,
          targetingConditions: parsedData.targetingConditions ?? null,
          totalApplicants: parsedData.totalApplicants ?? null,
          totalInvited: parsedData.totalInvited ?? null,
          totalCompleted: parsedData.totalCompleted ?? null,
          totalAccepted: parsedData.totalAccepted ?? null,
          reviewSubmissionRate: parsedData.reviewSubmissionRate ?? null
        };
        
        const campaign = await storage.createCampaign(campaignData);
        
        // Broadcast metrics update after campaign creation
        await broadcastMetricsUpdate();
        
        res.json(campaign);
      } catch (error) {
        res.status(400).json({ messageKey: "server.error.createCampaign", params: {}, error: error });
      }
    });
  }

  const httpServer = createServer(app);
  return httpServer;
}
