import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useRealtimeMetrics } from "@/hooks/useRealtimeMetrics";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { QrCode, Download, Copy, Eye, Users, TrendingUp, FileText, BarChart3, Calendar, Filter, Plus, Package, Loader2, Send, Star, Shield, Search, UserMinus, UserPlus, Edit, Trash2, Save, X, Wifi, WifiOff, AlertCircle, RefreshCw, Settings } from "lucide-react";
import type { User, Product, Review, QRCodeGeneration, Campaign, Brand } from "@shared/schema";
import { insertCampaignSchema } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PermissionGuard } from "@/lib/rbac";
import { PERMISSIONS } from "@shared/rbac";
import { 
  UserGrowthChart, 
  CampaignStatusChart, 
  ReviewSubmissionsChart, 
  RatingDistributionChart, 
  CampaignCreationChart,
  CrewTrendChart,
  SkinTypeDistributionChart 
} from "@/components/charts";
import WebSocketStatus from "@/components/WebSocketStatus";
import { MetricsApiTest } from "@/components/MetricsApiTest";
import { RealtimeEventFeed } from "@/components/RealtimeEventFeed";
import { RealtimeMetricsDashboard } from "@/components/RealtimeMetricsDashboard";
import { WebSocketConnectionTest } from "@/components/WebSocketConnectionTest";
import { AnalyticsDashboard } from "@/components/AnalyticsDashboard";
import { CampaignInvitationManager } from "@/components/CampaignInvitationManager";
import { SimpleImageUpload } from "@/components/ui/simple-image-upload";

export default function AdminTabs() {
  console.log('🔥 AdminTabs 컴포넌트 로드됨!', new Date().toISOString());
  
  const { toast } = useToast();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("crew");
  const [filters, setFilters] = useState({ country: "all", skinType: "all", accountStatus: "all" });
  const [selectedProduct, setSelectedProduct] = useState("");
  const [selectedCrewMembers, setSelectedCrewMembers] = useState<string[]>([]);
  
  // QR Code state
  const [qrCodeForm, setQrCodeForm] = useState<QRCodeGeneration>({
    type: "recruitment",
    title: "",
    description: "",
    data: {},
    expiresAt: "",
    maxUses: undefined,
  });
  const [showQRCodeDialog, setShowQRCodeDialog] = useState(false);
  const [generatedQRCode, setGeneratedQRCode] = useState<any>(null);
  
  // Reports state - moved here to fix reference error
  const [reportsFilters, setReportsFilters] = useState({
    dateFrom: "",
    dateTo: "",
    reportType: "campaigns" as 'campaigns' | 'crew' | 'reviews' | 'shipping',
    campaignId: "",
    status: "all",
  });
  const [downloadingReport, setDownloadingReport] = useState<string | null>(null);

  // Admin management state
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [userSearchResults, setUserSearchResults] = useState<User[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  
  // KPI data hooks for dashboard
  const crewGrowthQuery = useQuery({
    queryKey: ['admin', 'kpi', 'crew-growth'],
    queryFn: async () => {
      try {
        const response = await apiRequest('GET', '/admin/kpi/crew-growth');
        const data = await response.json();
        return data;
      } catch (error) {
        return { data: [], title: 'Crew Growth', description: 'No data available' };
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const skinTypeDistributionQuery = useQuery({
    queryKey: ['admin', 'kpi', 'skin-type-distribution'],
    queryFn: async () => {
      try {
        const response = await apiRequest('GET', '/admin/kpi/skin-type-distribution');
        const data = await response.json();
        return data;
      } catch (error) {
        return { data: [], title: 'Skin Type Distribution', description: 'No data available', summary: { totalCrew: 0, completionRate: 0 } };
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Campaign invitation state
  const [showInvitationDialog, setShowInvitationDialog] = useState(false);
  const [selectedCampaignForInvitation, setSelectedCampaignForInvitation] = useState<Campaign | null>(null);
  const [generatedInvitationLink, setGeneratedInvitationLink] = useState<string>("");
  const [showInvitationManager, setShowInvitationManager] = useState(false);
  const [selectedCampaignForInvitationManager, setSelectedCampaignForInvitationManager] = useState<Campaign | null>(null);

  // User moderation state
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [moderationAction, setModerationAction] = useState<{
    type: 'role' | 'ban' | 'unban' | 'status';
    userId: string;
    userName: string;
    currentRole?: boolean;
    newStatus?: string;
  } | null>(null);

  // Assignment management state
  const [assignmentFilters, setAssignmentFilters] = useState({
    status: "all",
    search: "",
    campaignId: "",
    limit: 50,
    offset: 0,
  });
  const [selectedAssignments, setSelectedAssignments] = useState<string[]>([]);

  // Product management state
  const [showProductDialog, setShowProductDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
    name: "",
    brandId: "",
    category: "",
    description: "",
    targetSkinTypes: [] as string[],
    targetConcerns: [] as string[],
    imageUrl: ""
  });

  // Brand management state
  const [showBrandDialog, setShowBrandDialog] = useState(false);
  const [editingBrand, setEditingBrand] = useState<any | null>(null);
  const [showBrandDeleteDialog, setShowBrandDeleteDialog] = useState(false);
  const [deletingBrand, setDeletingBrand] = useState<any | null>(null);
  const [brandForm, setBrandForm] = useState({
    name: "",
    description: "",
    logoUrl: "",
    website: "",
    country: t('brand.countries.southKorea', {}, 'South Korea')
  });

  // Campaign management state
  const [showCampaignDialog, setShowCampaignDialog] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [showCampaignDeleteDialog, setShowCampaignDeleteDialog] = useState(false);
  const [deletingCampaign, setDeletingCampaign] = useState<Campaign | null>(null);

  // Premium campaign form schema with enhanced validation
  const campaignFormSchema = insertCampaignSchema.extend({
    isPremium: z.boolean().default(false),
    requiredTier: z.enum(['bronze', 'silver', 'gold', 'platinum', 'diamond']).nullable().optional(),
    requiredVerry: z.number().min(0).default(0),
  });

  // Campaign form with react-hook-form
  const campaignForm = useForm<z.infer<typeof campaignFormSchema>>({
    resolver: zodResolver(campaignFormSchema),
    defaultValues: {
      name: "",
      brandId: "",
      productId: "",
      description: "",
      internalNotes: "",
      region: "",
      slotsTotal: 10,
      testingPeriodDays: 14,
      applicationStart: new Date(),
      applicationEnd: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      perks: [],
      bannerImageUrl: "",
      surveyFormId: "",
      targetingConditions: {},
      isPremium: false,
      requiredTier: null,
      requiredVerry: 0,
    },
  });

  // Watch premium campaign toggle
  const isPremiumCampaign = campaignForm.watch('isPremium');

  // Fetch data
  const { data: crewMembers = [], isLoading: crewLoading } = useQuery<User[]>({
    queryKey: ["/api/admin/crew-members", filters],
    retry: false,
  });

  // Get unique countries from crew members for filter
  const uniqueCountries = crewMembers ? 
    Array.from(new Set(crewMembers.map((member: User) => member.country).filter(Boolean))).sort() : [];

  const { data: products = [], isLoading: productsLoading, error: productsError } = useQuery<Product[]>({
    queryKey: ["/api/admin/products"],
    retry: false,
  });

  const { data: brands = [], isLoading: brandsLoading, error: brandsError } = useQuery<Brand[]>({
    queryKey: ["/api/admin/brands"],
    retry: false,
  });

  const { data: campaignsResponse, isLoading: campaignsLoading, refetch: refetchCampaigns } = useQuery<{
    campaigns: Campaign[];
    total: number;
    limit: number;
    offset: number;
  }>({
    queryKey: ["/api/admin/campaigns"],
    retry: false,
    enabled: activeTab === "campaigns",
  });

  // Extract campaigns array from API response
  const campaigns = campaignsResponse?.campaigns || [];

  const { data: submissionResults = [], isLoading: resultsLoading } = useQuery<Review[]>({
    queryKey: ["/api/admin/submission-results"],
    retry: false,
  });

  const { data: qrCodes = [], isLoading: qrCodesLoading, refetch: refetchQRCodes } = useQuery<any[]>({
    queryKey: ["/api/admin/qr-codes"],
    retry: false,
    enabled: activeTab === "qrcodes",
  });

  // Reports queries - traditional HTTP query as fallback
  const { data: reportsMetrics, isLoading: metricsLoading } = useQuery<{
    totalCampaigns: number;
    activeCampaigns: number;
    totalCrewMembers: number;
    activeCrewMembers: number;
    totalReviews: number;
    avgRating: number;
    avgCompletionRate: number;
    pendingShipments: number;
  }>({
    queryKey: ["/api/admin/reports/metrics"],
    retry: false,
    enabled: activeTab === "reports",
    refetchInterval: 30000, // Fallback polling every 30 seconds
  });

  // Real-time metrics via WebSocket
  const {
    metricsData: realtimeMetrics,
    connectionStatus,
    isRealtime,
    isConnecting,
    lastUpdated,
    reconnect,
    disconnect,
    error: websocketError
  } = useRealtimeMetrics();

  // Use real-time data if available, otherwise fallback to HTTP query data
  const currentMetrics = isRealtime && realtimeMetrics ? realtimeMetrics : reportsMetrics;
  const isLoadingMetrics = metricsLoading && !isRealtime;

  const { data: reportsData = [], isLoading: reportsDataLoading } = useQuery<any[]>({
    queryKey: ["/api/admin/reports", reportsFilters.reportType, reportsFilters],
    retry: false,
    enabled: activeTab === "reports",
  });

  // Chart data queries
  const { data: userGrowthData = [], isLoading: userGrowthLoading, error: userGrowthError } = useQuery<any[]>({
    queryKey: ["/api/admin/charts/user-growth", reportsFilters.dateFrom, reportsFilters.dateTo],
    retry: false,
    enabled: activeTab === "reports",
  });

  const { data: campaignStatusData = [], isLoading: campaignStatusLoading, error: campaignStatusError } = useQuery<any[]>({
    queryKey: ["/api/admin/charts/campaign-status", reportsFilters.dateFrom, reportsFilters.dateTo],
    retry: false,
    enabled: activeTab === "reports",
  });

  const { data: reviewSubmissionsData = [], isLoading: reviewSubmissionsLoading, error: reviewSubmissionsError } = useQuery<any[]>({
    queryKey: ["/api/admin/charts/review-submissions", reportsFilters.dateFrom, reportsFilters.dateTo],
    retry: false,
    enabled: activeTab === "reports",
  });

  const { data: ratingDistributionData = [], isLoading: ratingDistributionLoading, error: ratingDistributionError } = useQuery<any[]>({
    queryKey: ["/api/admin/charts/rating-distribution", reportsFilters.dateFrom, reportsFilters.dateTo],
    retry: false,
    enabled: activeTab === "reports",
  });

  const { data: campaignCreationData = [], isLoading: campaignCreationLoading, error: campaignCreationError } = useQuery<any[]>({
    queryKey: ["/api/admin/charts/campaign-creation", reportsFilters.dateFrom, reportsFilters.dateTo],
    retry: false,
    enabled: activeTab === "reports",
  });

  // Admin management queries
  const { data: adminUsers = [], isLoading: adminUsersLoading, refetch: refetchAdminUsers } = useQuery<User[]>({
    queryKey: ["/api/admin/admins"],
    retry: false,
    enabled: activeTab === "admins",
  });

  // Assignment management queries
  const { data: assignmentsData, isLoading: assignmentsLoading, refetch: refetchAssignments } = useQuery<{
    assignments: any[];
    total: number;
    limit: number;
    offset: number;
  }>({
    queryKey: ["/api/admin/campaign-assignments", assignmentFilters],
    retry: false,
    enabled: activeTab === "assignments",
  });

  // Mutations
  const assignmentMutation = useMutation({
    mutationFn: async (data: { campaignId: string; userIds: string[] }) => {
      return await apiRequest("POST", "/api/admin/campaign-assignments", data);
    },
    onSuccess: () => {
      toast({
        title: t('msg.assignmentSuccess.title', {}, 'Success'),
        description: t('msg.assignmentSuccess.desc', {}, 'Campaign assignments created successfully!'),
      });
      setSelectedProduct("");
      setSelectedCrewMembers([]);
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', {}, 'Unauthorized'),
          description: t('msg.unauthorized.desc', {}, 'You are logged out. Logging in again...'),
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: t('msg.assignmentFailed.title', {}, 'Assignment Error'),
        description: t('msg.assignmentFailed.desc', {}, 'Failed to create campaign assignments.'),
        variant: "destructive",
      });
    },
  });

  // QR Code generation mutation
  const qrCodeMutation = useMutation({
    mutationFn: async (data: QRCodeGeneration) => {
      return await apiRequest("POST", "/api/admin/qr-codes", data);
    },
    onSuccess: (result) => {
      toast({
        title: t('msg.qrCodeSuccess.title', {}, 'QR Code Created'),
        description: t('msg.qrCodeSuccess.desc', {}, 'QR code generated successfully!'),
      });
      setQrCodeForm({
        type: "recruitment",
        title: "",
        description: "",
        data: {},
        expiresAt: "",
        maxUses: undefined,
      });
      refetchQRCodes();
      setShowQRCodeDialog(true);
      // Store the generated QR code for display
      setGeneratedQRCode(result);
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', {}, 'Unauthorized'),
          description: t('msg.unauthorized.desc', {}, 'Admin access required.'),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: t('msg.qrCodeFailed.title', {}, 'Generation Failed'),
        description: t('msg.qrCodeFailed.desc', {}, 'Failed to generate QR code.'),
        variant: "destructive",
      });
    },
  });

  // Admin management mutations
  const grantAdminMutation = useMutation({
    mutationFn: async (userId: string) => {
      return await apiRequest("POST", `/api/admin/admins/${userId}/grant`);
    },
    onSuccess: () => {
      toast({
        title: t('msg.adminGrantSuccess.title', {}, 'Success'),
        description: t('msg.adminGrantSuccess.desc', {}, 'Admin permissions granted successfully!'),
      });
      refetchAdminUsers();
      setUserSearchResults([]);
      setUserSearchQuery("");
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', {}, 'Unauthorized'),
          description: t('msg.unauthorized.desc', {}, 'Admin access required.'),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: t('msg.adminGrantFailed.title', {}, 'Grant Failed'),
        description: t('msg.adminGrantFailed.desc', {}, 'Failed to grant admin permissions.'),
        variant: "destructive",
      });
    },
  });

  const revokeAdminMutation = useMutation({
    mutationFn: async (userId: string) => {
      return await apiRequest("POST", `/api/admin/admins/${userId}/revoke`);
    },
    onSuccess: () => {
      toast({
        title: t('msg.adminRevokeSuccess.title', {}, 'Success'),
        description: t('msg.adminRevokeSuccess.desc', {}, 'Admin permissions revoked successfully!'),
      });
      refetchAdminUsers();
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', {}, 'Unauthorized'),
          description: t('msg.unauthorized.desc', {}, 'Admin access required.'),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: t('msg.adminRevokeFailed.title', {}, 'Revoke Failed'),
        description: t('msg.adminRevokeFailed.desc', {}, 'Failed to revoke admin permissions.'),
        variant: "destructive",
      });
    },
  });

  // User moderation mutations
  const roleUpdateMutation = useMutation({
    mutationFn: async (data: { userId: string; isAdmin: boolean }) => {
      return await apiRequest("PUT", `/api/admin/users/${data.userId}/role`, { isAdmin: data.isAdmin });
    },
    onSuccess: () => {
      toast({
        title: t('msg.success.title', {}, 'Success'),
        description: t('msg.roleUpdateSuccess.desc', {}, 'User role updated successfully!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crew-members"] });
      setShowConfirmDialog(false);
      setModerationAction(null);
    },
    onError: (error) => {
      toast({
        title: t('msg.error.title', {}, 'Error'),
        description: t('msg.roleUpdateError.desc', {}, 'Failed to update user role.'),
        variant: "destructive",
      });
    },
  });

  const banUserMutation = useMutation({
    mutationFn: async (data: { userId: string; reason?: string }) => {
      return await apiRequest("PUT", `/api/admin/users/${data.userId}/ban`, { reason: data.reason });
    },
    onSuccess: () => {
      toast({
        title: t('msg.success.title', {}, 'Success'),
        description: t('msg.banUserSuccess.desc', {}, 'User banned successfully!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crew-members"] });
      setShowConfirmDialog(false);
      setModerationAction(null);
    },
    onError: (error) => {
      toast({
        title: t('msg.error.title', {}, 'Error'),
        description: t('msg.banUserError.desc', {}, 'Failed to ban user.'),
        variant: "destructive",
      });
    },
  });

  const unbanUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      return await apiRequest("PUT", `/api/admin/users/${userId}/unban`, {});
    },
    onSuccess: () => {
      toast({
        title: t('msg.success.title', {}, 'Success'),
        description: t('msg.unbanUserSuccess.desc', {}, 'User unbanned successfully!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crew-members"] });
      setShowConfirmDialog(false);
      setModerationAction(null);
    },
    onError: (error) => {
      toast({
        title: t('msg.error.title', {}, 'Error'),
        description: t('msg.unbanUserError.desc', {}, 'Failed to unban user.'),
        variant: "destructive",
      });
    },
  });

  // Account status mutation
  const accountStatusMutation = useMutation({
    mutationFn: async (data: { userId: string; accountStatus: string }) => {
      return await apiRequest("PUT", `/api/admin/users/${data.userId}/account-status`, { accountStatus: data.accountStatus });
    },
    onSuccess: () => {
      toast({
        title: t('msg.success.title', {}, 'Success'),
        description: t('msg.accountStatusUpdateSuccess.desc', {}, 'Account status updated successfully!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crew-members"] });
    },
    onError: (error) => {
      toast({
        title: t('msg.error.title', {}, 'Error'),
        description: t('msg.accountStatusUpdateError.desc', {}, 'Failed to update account status.'),
        variant: "destructive",
      });
    },
  });

  // Campaign invitation mutation
  const createInvitationMutation = useMutation({
    mutationFn: async (data: { campaignId: string; email?: string; note?: string; expiresAt?: string }) => {
      return await apiRequest("POST", `/api/admin/campaigns/${data.campaignId}/invitations`, data);
    },
    onSuccess: async (response, variables) => {
      setPendingInvitations(prev => {
        const newSet = new Set(prev);
        newSet.delete(variables.campaignId);
        return newSet;
      });
      toast({
        title: t('msg.success.title', {}, 'Success'),
        description: t('msg.invitationCreated.desc', {}, 'Invitation link created successfully!'),
      });
      try {
        const data = await response.json();
        setGeneratedInvitationLink(data.invitationUrl || '');
      } catch (error) {
        setGeneratedInvitationLink('');
      }
      setShowInvitationDialog(true);
    },
    onError: (error, variables) => {
      setPendingInvitations(prev => {
        const newSet = new Set(prev);
        newSet.delete(variables.campaignId);
        return newSet;
      });
      toast({
        title: t('msg.error.title', {}, 'Error'),
        description: t('msg.invitationError.desc', {}, 'Failed to create invitation link.'),
        variant: "destructive",
      });
    },
  });

  // Assignment management mutations
  const shipAssignmentMutation = useMutation({
    mutationFn: async (assignmentId: string) => {
      return await apiRequest("POST", `/api/admin/campaign-assignments/${assignmentId}/ship`);
    },
    onSuccess: () => {
      toast({
        title: t('msg.shipSuccess.title', {}, 'Shipped'),
        description: t('msg.shipSuccess.desc', {}, 'Assignment marked as shipped successfully!'),
      });
      refetchAssignments();
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', {}, 'Unauthorized'),
          description: t('msg.unauthorized.desc', {}, 'Admin access required.'),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: t('msg.shipFailed.title', {}, 'Ship Failed'),
        description: t('msg.shipFailed.desc', {}, 'Failed to mark assignment as shipped.'),
        variant: "destructive",
      });
    },
  });

  // Product CRUD mutations
  const createProductMutation = useMutation({
    mutationFn: async (productData: any) => {
      return await apiRequest("POST", "/api/admin/products", productData);
    },
    onSuccess: () => {
      toast({
        title: t('msg.productCreateSuccess.title', {}, 'Success'),
        description: t('msg.productCreateSuccess.desc', {}, 'Product created successfully!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      setShowProductDialog(false);
      setProductForm({
        name: "",
        brandId: "",
        category: "",
        description: "",
        targetSkinTypes: [],
        targetConcerns: [],
        imageUrl: ""
      });
    },
    onError: (error) => {
      console.log('❌ createProductMutation.onError 호출됨!', error);
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', {}, 'Unauthorized'),
          description: t('msg.unauthorized.desc', {}, 'Admin access required.'),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: t('msg.productCreateFailed.title', {}, 'Create Failed'),
        description: t('msg.productCreateFailed.desc', {}, 'Failed to create product.'),
        variant: "destructive",
      });
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: async ({ id, productData }: { id: string; productData: any }) => {
      return await apiRequest("PUT", `/api/admin/products/${id}`, productData);
    },
    onSuccess: () => {
      toast({
        title: t('msg.productUpdateSuccess.title', {}, 'Success'),
        description: t('msg.productUpdateSuccess.desc', {}, 'Product updated successfully!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      setShowProductDialog(false);
      setEditingProduct(null);
      setProductForm({
        name: "",
        brandId: "",
        category: "",
        description: "",
        targetSkinTypes: [],
        targetConcerns: [],
        imageUrl: ""
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', {}, 'Unauthorized'),
          description: t('msg.unauthorized.desc', {}, 'Admin access required.'),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: t('msg.productUpdateFailed.title', {}, 'Update Failed'),
        description: t('msg.productUpdateFailed.desc', {}, 'Failed to update product.'),
        variant: "destructive",
      });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (productId: string) => {
      return await apiRequest("DELETE", `/api/admin/products/${productId}`);
    },
    onSuccess: () => {
      toast({
        title: t('msg.productDeleteSuccess.title', {}, 'Success'),
        description: t('msg.productDeleteSuccess.desc', {}, 'Product deleted successfully!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      setShowDeleteDialog(false);
      setDeletingProduct(null);
    },
    onError: (error: any) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "Admin access required.",
          variant: "destructive",
        });
        return;
      }
      
      // Handle dependency errors
      if (error.response?.data?.dependencies) {
        toast({
          title: t('msg.productCannotDelete.title', {}, 'Cannot Delete Product'),
          description: t('msg.productCannotDelete.desc', {}, 'Product is being used in campaigns: {campaigns}').replace('{campaigns}', error.response.data.dependencies.join(", ")),
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: t('msg.productDeleteFailed.title', {}, 'Delete Failed'),
        description: t('msg.productDeleteFailed.desc', {}, 'Failed to delete product.'),
        variant: "destructive",
      });
    },
  });

  // Campaign CRUD mutations
  const createCampaignMutation = useMutation({
    mutationFn: async (campaignData: z.infer<typeof campaignFormSchema>) => {
      // Ensure premium fields are properly set
      const formattedData = {
        ...campaignData,
        requiredTier: campaignData.isPremium ? campaignData.requiredTier : null,
        requiredVerry: campaignData.isPremium ? campaignData.requiredVerry || 0 : 0,
        applicationStart: new Date(campaignData.applicationStart).toISOString(),
        applicationEnd: new Date(campaignData.applicationEnd).toISOString(),
        perks: campaignData.perks?.filter(Boolean) || null,
      };
      return await apiRequest("POST", "/api/admin/campaigns", formattedData);
    },
    onSuccess: () => {
      toast({
        title: t('msg.campaignCreateSuccess.title', {}, 'Success'),
        description: t('msg.campaignCreateSuccess.desc', {}, 'Campaign created successfully!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/campaigns"] });
      setShowCampaignDialog(false);
      campaignForm.reset();
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', {}, 'Unauthorized'),
          description: t('msg.unauthorized.desc', {}, 'Admin access required.'),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: t('msg.campaignCreateFailed.title', {}, 'Create Failed'),
        description: t('msg.campaignCreateFailed.desc', {}, 'Failed to create campaign.'),
        variant: "destructive",
      });
    },
  });

  const updateCampaignMutation = useMutation({
    mutationFn: async ({ id, campaignData }: { id: string; campaignData: z.infer<typeof campaignFormSchema> }) => {
      const formattedData = {
        ...campaignData,
        requiredTier: campaignData.isPremium ? campaignData.requiredTier : null,
        requiredVerry: campaignData.isPremium ? campaignData.requiredVerry || 0 : 0,
        applicationStart: new Date(campaignData.applicationStart).toISOString(),
        applicationEnd: new Date(campaignData.applicationEnd).toISOString(),
        perks: campaignData.perks?.filter(Boolean) || null,
      };
      return await apiRequest("PUT", `/api/admin/campaigns/${id}`, formattedData);
    },
    onSuccess: () => {
      toast({
        title: t('msg.campaignUpdateSuccess.title', {}, 'Success'),
        description: t('msg.campaignUpdateSuccess.desc', {}, 'Campaign updated successfully!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/campaigns"] });
      setShowCampaignDialog(false);
      setEditingCampaign(null);
      campaignForm.reset();
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', {}, 'Unauthorized'),
          description: t('msg.unauthorized.desc', {}, 'Admin access required.'),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: t('msg.campaignUpdateFailed.title', {}, 'Update Failed'),
        description: t('msg.campaignUpdateFailed.desc', {}, 'Failed to update campaign.'),
        variant: "destructive",
      });
    },
  });

  const deleteCampaignMutation = useMutation({
    mutationFn: async (campaignId: string) => {
      return await apiRequest("DELETE", `/api/admin/campaigns/${campaignId}`);
    },
    onSuccess: () => {
      toast({
        title: t('msg.campaignDeleteSuccess.title', {}, 'Success'),
        description: t('msg.campaignDeleteSuccess.desc', {}, 'Campaign deleted successfully!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/campaigns"] });
      setShowCampaignDeleteDialog(false);
      setDeletingCampaign(null);
    },
    onError: (error: any) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "Admin access required.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: t('msg.campaignDeleteFailed.title', {}, 'Delete Failed'),
        description: t('msg.campaignDeleteFailed.desc', {}, 'Failed to delete campaign.'),
        variant: "destructive",
      });
    },
  });

  // Brand CRUD mutations
  const createBrandMutation = useMutation({
    mutationFn: async (brandData: any) => {
      return await apiRequest("POST", "/api/admin/brands", brandData);
    },
    onSuccess: () => {
      toast({
        title: t('msg.createSuccess.title', {}, 'Success'),
        description: t('msg.createSuccess.desc', {}, 'Brand created successfully!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/brands"] });
      setShowBrandDialog(false);
      setBrandForm({
        name: "",
        description: "",
        logoUrl: "",
        website: "",
        country: t('brand.countries.southKorea', {}, 'South Korea')
      });
    },
    onError: (error: any) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', {}, 'Unauthorized'),
          description: t('msg.unauthorized.desc', {}, 'Admin access required.'),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: t('msg.createFailed.title', {}, 'Creation Failed'),
        description: t('msg.createFailed.desc', {}, 'Failed to create brand.'),
        variant: "destructive",
      });
    },
  });

  const updateBrandMutation = useMutation({
    mutationFn: async ({ id, brandData }: { id: string; brandData: any }) => {
      return await apiRequest("PUT", `/api/admin/brands/${id}`, brandData);
    },
    onSuccess: () => {
      toast({
        title: t('msg.updateSuccess.title', {}, 'Success'),
        description: t('msg.updateSuccess.desc', {}, 'Brand updated successfully!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/brands"] });
      setShowBrandDialog(false);
      setEditingBrand(null);
    },
    onError: (error: any) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', {}, 'Unauthorized'),
          description: t('msg.unauthorized.desc', {}, 'Admin access required.'),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: t('msg.updateFailed.title', {}, 'Update Failed'),
        description: t('msg.updateFailed.desc', {}, 'Failed to update brand.'),
        variant: "destructive",
      });
    },
  });

  const deleteBrandMutation = useMutation({
    mutationFn: async (brandId: string) => {
      return await apiRequest("DELETE", `/api/admin/brands/${brandId}`);
    },
    onSuccess: () => {
      toast({
        title: t('msg.deleteSuccess.title', {}, 'Success'),
        description: t('msg.deleteSuccess.desc', {}, 'Brand deleted successfully!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/brands"] });
      setShowBrandDeleteDialog(false);
      setDeletingBrand(null);
    },
    onError: (error: any) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', {}, 'Unauthorized'),
          description: t('msg.unauthorized.desc', {}, 'Admin access required.'),
          variant: "destructive",
        });
        return;
      }
      
      // Handle dependency errors
      if (error.response?.data?.dependencies) {
        toast({
          title: t('msg.brandCannotDelete.title', {}, 'Cannot Delete Brand'),
          description: t('msg.brandCannotDelete.desc', {}, 'Brand is being used by products: {products}').replace('{products}', error.response.data.dependencies.map((p: any) => p.name).join(", ")),
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: t('msg.deleteFailed.title', {}, 'Delete Failed'),
        description: t('msg.deleteFailed.desc', {}, 'Failed to delete brand.'),
        variant: "destructive",
      });
    },
  });

  // Brand handler functions
  const handleCreateBrand = () => {
    setEditingBrand(null);
    setBrandForm({
      name: "",
      description: "",
      logoUrl: "",
      website: "",
      country: "South Korea"
    });
    setShowBrandDialog(true);
  };

  const handleEditBrand = (brand: any) => {
    setEditingBrand(brand);
    setBrandForm({
      name: brand.name,
      description: brand.description || "",
      logoUrl: brand.logoUrl || "",
      website: brand.website || "",
      country: brand.country || "South Korea"
    });
    setShowBrandDialog(true);
  };

  const handleDeleteBrand = (brand: any) => {
    setDeletingBrand(brand);
    setShowBrandDeleteDialog(true);
  };

  const confirmDeleteBrand = () => {
    if (deletingBrand) {
      deleteBrandMutation.mutate(deletingBrand.id);
    }
  };

  const handleBrandSubmit = () => {
    if (!brandForm.name.trim()) {
      toast({
        title: t('msg.validation.error', {}, 'Validation Error'),
        description: t('msg.validation.brandNameRequired', {}, 'Please fill in the brand name.'),
        variant: "destructive",
      });
      return;
    }

    const brandData = {
      ...brandForm,
      description: brandForm.description.trim() || null,
      logoUrl: brandForm.logoUrl.trim() || null,
      website: brandForm.website.trim() || null
    };

    if (editingBrand) {
      updateBrandMutation.mutate({ id: editingBrand.id, brandData });
    } else {
      createBrandMutation.mutate(brandData);
    }
  };

  // Campaign invitation handler functions
  const [pendingInvitations, setPendingInvitations] = useState<Set<string>>(new Set());
  
  const handleCreateInvitation = (campaign: Campaign) => {
    if (pendingInvitations.has(campaign.id)) {
      return; // Prevent duplicate requests
    }
    
    setSelectedCampaignForInvitation(campaign);
    setPendingInvitations(prev => new Set(prev).add(campaign.id));
    
    createInvitationMutation.mutate({
      campaignId: campaign.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
      // No userId - this creates a general invitation link
    });
  };

  const handleCopyInvitationLink = async () => {
    try {
      await navigator.clipboard.writeText(generatedInvitationLink);
      toast({
        title: t('msg.success.title', {}, 'Success'),
        description: t('msg.linkCopied.desc', {}, 'Invitation link copied to clipboard!'),
      });
    } catch (error) {
      toast({
        title: t('msg.error.title', {}, 'Error'),
        description: t('msg.copyError.desc', {}, 'Failed to copy link to clipboard.'),
        variant: "destructive",
      });
    }
  };

  // Campaign handler functions
  const handleCreateCampaign = () => {
    // Check for data loading errors and show appropriate message
    if (productsError || brandsError) {
      toast({
        title: "데이터 로딩 오류",
        description: "브랜드 또는 제품 데이터를 불러오는데 실패했습니다. 페이지를 새로고침해주세요.",
        variant: "destructive",
      });
      return;
    }
    
    setEditingCampaign(null);
    campaignForm.reset({
      name: "",
      brandId: "",
      productId: "",
      description: "",
      internalNotes: "",
      region: "",
      slotsTotal: 10,
      testingPeriodDays: 14,
      applicationStart: new Date(),
      applicationEnd: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      perks: [],
      bannerImageUrl: "",
      surveyFormId: "",
      targetingConditions: {},
      isPremium: false,
      requiredTier: null,
      requiredVerry: 0,
    });
    
    setShowCampaignDialog(true);
  };

  const handleEditCampaign = (campaign: Campaign) => {
    setEditingCampaign(campaign);
    campaignForm.reset({
      name: campaign.name,
      brandId: campaign.brandId,
      productId: campaign.productId,
      description: campaign.description || "",
      internalNotes: campaign.internalNotes || "",
      region: campaign.region,
      slotsTotal: campaign.slotsTotal,
      testingPeriodDays: campaign.testingPeriodDays || 14,
      applicationStart: new Date(campaign.applicationStart),
      applicationEnd: new Date(campaign.applicationEnd),
      perks: campaign.perks || [],
      bannerImageUrl: campaign.bannerImageUrl || "",
      surveyFormId: campaign.surveyFormId || "",
      targetingConditions: campaign.targetingConditions || {},
      isPremium: campaign.isPremium || false,
      requiredTier: campaign.requiredTier as "bronze" | "silver" | "gold" | "platinum" | "diamond" | null,
      requiredVerry: campaign.requiredVerry || 0,
    });
    setShowCampaignDialog(true);
  };

  const handleDeleteCampaign = (campaign: Campaign) => {
    setDeletingCampaign(campaign);
    setShowCampaignDeleteDialog(true);
  };

  const confirmDeleteCampaign = () => {
    if (deletingCampaign) {
      deleteCampaignMutation.mutate(deletingCampaign.id);
    }
  };

  const handleCampaignSubmit = (values: z.infer<typeof campaignFormSchema>) => {
    if (editingCampaign) {
      updateCampaignMutation.mutate({ id: editingCampaign.id, campaignData: values });
    } else {
      createCampaignMutation.mutate(values);
    }
  };

  // Product handler functions
  const handleCreateProduct = () => {
    setEditingProduct(null);
    setProductForm({
      name: "",
      brandId: "",
      category: "",
      description: "",
      targetSkinTypes: [],
      targetConcerns: [],
      imageUrl: ""
    });
    setShowProductDialog(true);
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      brandId: product.brandId,
      category: product.category,
      description: product.description || "",
      targetSkinTypes: product.targetSkinTypes || [],
      targetConcerns: product.targetConcerns || [],
      imageUrl: product.imageUrl || ""
    });
    setShowProductDialog(true);
  };

  const handleDeleteProduct = (product: Product) => {
    setDeletingProduct(product);
    setShowDeleteDialog(true);
  };

  const confirmDeleteProduct = () => {
    if (deletingProduct) {
      deleteProductMutation.mutate(deletingProduct.id);
    }
  };

  const handleProductSubmit = () => {
    console.log('🔧 handleProductSubmit 호출됨', { productForm });
    
    if (!productForm.name.trim() || !productForm.brandId.trim() || !productForm.category.trim()) {
      toast({
        title: t('msg.validation.error', {}, 'Validation Error'),
        description: t('msg.validation.productFieldsRequired', {}, 'Please fill in all required fields (Name, Brand, Category).'),
        variant: "destructive",
      });
      return;
    }

    // 이미지 필수 검증
    if (!productForm.imageUrl.trim()) {
      toast({
        title: "이미지 업로드 필수",
        description: "제품 이미지를 업로드해주세요. 제품 이미지는 필수 항목입니다.",
        variant: "destructive",
      });
      return;
    }

    const productData = {
      ...productForm,
      targetSkinTypes: productForm.targetSkinTypes || [],
      targetConcerns: productForm.targetConcerns || [],
      imageUrl: productForm.imageUrl.trim() || null,
      description: productForm.description.trim() || null
    };

    if (editingProduct) {
      updateProductMutation.mutate({ id: editingProduct.id, productData });
    } else {
      console.log('🔧 createProductMutation.mutate 호출 중...', { productData });
      createProductMutation.mutate(productData);
    }
  };

  const handleUserSearch = async () => {
    if (!userSearchQuery.trim()) {
      setUserSearchResults([]);
      return;
    }

    try {
      setSearchingUsers(true);
      const response = await fetch(`/api/admin/users/search?q=${encodeURIComponent(userSearchQuery)}`, {
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Search failed');
      }
      
      const users = await response.json();
      setUserSearchResults(users);
    } catch (error) {
      toast({
        title: t('msg.searchFailed.title', {}, 'Search Failed'),
        description: t('msg.searchFailed.desc', {}, 'Failed to search users.'),
        variant: "destructive",
      });
    } finally {
      setSearchingUsers(false);
    }
  };

  const handleGrantAdmin = (userId: string) => {
    grantAdminMutation.mutate(userId);
  };

  const handleRevokeAdmin = (userId: string) => {
    revokeAdminMutation.mutate(userId);
  };

  const confirmModerationAction = () => {
    if (!moderationAction) return;

    switch (moderationAction.type) {
      case 'role':
        roleUpdateMutation.mutate({
          userId: moderationAction.userId,
          isAdmin: !moderationAction.currentRole
        });
        break;
      case 'status':
        accountStatusMutation.mutate({
          userId: moderationAction.userId,
          accountStatus: moderationAction.newStatus!
        });
        break;
      case 'ban':
        banUserMutation.mutate({
          userId: moderationAction.userId,
          reason: 'Administrative action'
        });
        break;
      case 'unban':
        unbanUserMutation.mutate(moderationAction.userId);
        break;
    }
  };

  const handleGenerateQRCode = () => {
    if (!qrCodeForm.title?.trim()) {
      toast({
        title: t('msg.titleRequired.title', {}, 'Title Required'),
        description: t('msg.titleRequired.desc', {}, 'Please provide a title for the QR code.'),
        variant: "destructive",
      });
      return;
    }
    qrCodeMutation.mutate(qrCodeForm);
  };

  const copyQRCodeUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    toast({
      title: t('msg.copied.title', {}, 'Copied'),
      description: t('msg.copied.desc', {}, 'QR code URL copied to clipboard.'),
    });
  };

  const downloadQRCode = (dataUrl: string, title: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `qrcode-${title.replace(/\s+/g, '-').toLowerCase()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCrewMemberSelect = (memberId: string) => {
    setSelectedCrewMembers(prev => 
      prev.includes(memberId) 
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    );
  };

  // Assignment status helper functions
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'invited': return 'bg-gray-100 text-gray-800';
      case 'accepted': return 'bg-blue-100 text-blue-800';
      case 'shipping_confirmed': return 'bg-orange-100 text-orange-800';
      case 'shipped': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'review_submitted': return 'bg-purple-100 text-purple-800';
      case 'completed': return 'bg-emerald-100 text-emerald-800';
      case 'declined': return 'bg-red-100 text-red-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'invited': return 'Invited';
      case 'accepted': return 'Accepted';
      case 'shipping_confirmed': return 'Address Confirmed';
      case 'shipped': return 'Shipped';
      case 'in_progress': return 'In Progress';
      case 'review_submitted': return 'Review Submitted';
      case 'completed': return 'Completed';
      case 'declined': return 'Declined';
      case 'cancelled': return 'Cancelled';
      default: return status;
    }
  };

  const StatusBadge = ({ status }: { status: string }) => (
    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(status)}`}>
      {getStatusLabel(status)}
    </span>
  );

  // Assignment filter handlers
  const handleAssignmentFilterChange = (key: string, value: string | number) => {
    setAssignmentFilters(prev => ({
      ...prev,
      [key]: value,
      offset: key === 'offset' ? Number(value) : 0, // Reset offset when other filters change
    }));
  };

  const handleAssignmentSearch = (search: string) => {
    setAssignmentFilters(prev => ({
      ...prev,
      search,
      offset: 0,
    }));
  };

  const resetAssignmentFilters = () => {
    setAssignmentFilters({
      status: "all",
      search: "",
      campaignId: "",
      limit: 50,
      offset: 0,
    });
  };

  const handleAssignCampaign = () => {
    if (!selectedProduct || selectedCrewMembers.length === 0) {
      toast({
        title: t('msg.selectionRequired.title', {}, 'Selection Required'),
        description: t('msg.selectionRequired.desc', {}, 'Please select a product and at least one crew member.'),
        variant: "destructive",
      });
      return;
    }

    assignmentMutation.mutate({
      campaignId: selectedProduct,
      userIds: selectedCrewMembers,
    });
  };

  // User moderation handlers
  const handleRoleToggle = (user: User) => {
    setModerationAction({
      type: 'role',
      userId: user.id,
      userName: user.email || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Unknown User',
      currentRole: user.isAdmin || false
    });
    setShowConfirmDialog(true);
  };

  const handleBanUser = (user: User) => {
    setModerationAction({
      type: 'ban',
      userId: user.id,
      userName: user.email || `${user.firstName || ''} ${user.lastName || ''}`.trim() || t('admin.text.unknownUser', {}, 'Unknown User')
    });
    setShowConfirmDialog(true);
  };

  const handleUnbanUser = (user: User) => {
    setModerationAction({
      type: 'unban',
      userId: user.id,
      userName: user.email || `${user.firstName || ''} ${user.lastName || ''}`.trim() || t('admin.text.unknownUser', {}, 'Unknown User')
    });
    setShowConfirmDialog(true);
  };

  // Account status change handler
  const handleAccountStatusChange = (user: User, newStatus: string) => {
    accountStatusMutation.mutate({
      userId: user.id,
      accountStatus: newStatus
    });
  };

  // Dedicated crew CSV download functionality using new endpoint
  const downloadCrewCSV = async () => {
    try {
      setDownloadingReport('crew');
      
      const queryParams = new URLSearchParams({
        dateFrom: reportsFilters.dateFrom,
        dateTo: reportsFilters.dateTo,
        country: filters.country !== 'all' ? filters.country : '',
        skinType: filters.skinType !== 'all' ? filters.skinType : '',
      });

      // Remove empty parameters
      const cleanedParams = new URLSearchParams();
      queryParams.forEach((value, key) => {
        if (value && value !== 'all') {
          cleanedParams.append(key, value);
        }
      });

      const response = await fetch(`/api/reports/crew-csv?${cleanedParams}`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to download crew CSV');
      }

      // Get filename from response headers
      const contentDisposition = response.headers.get('Content-Disposition');
      const filename = contentDisposition 
        ? contentDisposition.split('filename="')[1]?.split('"')[0] 
        : 'crew-data.csv';

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: t('msg.downloadSuccess.title', {}, 'Download Complete'),
        description: t('msg.downloadSuccess.desc', {}, 'Crew data CSV downloaded successfully!'),
      });
    } catch (error) {
      toast({
        title: t('msg.downloadFailed.title', {}, 'Download Failed'),
        description: t('msg.downloadFailed.desc', {}, 'Failed to download crew CSV. Please try again.'),
        variant: "destructive",
      });
    } finally {
      setDownloadingReport(null);
    }
  };

  // Full database CSV export functionality
  const downloadFullDatabaseCSV = async () => {
    try {
      setDownloadingReport('full-database');
      
      const response = await fetch('/api/admin/export/csv', {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to download full database export');
      }

      // Get filename from response headers
      const contentDisposition = response.headers.get('Content-Disposition');
      const filename = contentDisposition 
        ? contentDisposition.split('filename="')[1]?.split('"')[0] 
        : `vericrew-database-export-${new Date().toISOString().split('T')[0]}.csv`;

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: '전체 데이터 내보내기 완료',
        description: '모든 데이터베이스 테이블이 성공적으로 내보내졌습니다!',
      });
    } catch (error) {
      toast({
        title: '내보내기 실패',
        description: '데이터 내보내기에 실패했습니다. 다시 시도해주세요.',
        variant: "destructive",
      });
    } finally {
      setDownloadingReport(null);
    }
  };

  // Generic CSV download functionality for other report types
  const downloadCSVReport = async (reportType: 'campaigns' | 'crew' | 'reviews' | 'shipping') => {
    // Use dedicated crew CSV function for crew reports
    if (reportType === 'crew') {
      return downloadCrewCSV();
    }

    try {
      setDownloadingReport(reportType);
      
      const queryParams = new URLSearchParams({
        format: 'csv',
        ...reportsFilters,
        reportType,
      });

      const response = await fetch(`/api/admin/reports/${reportType}?${queryParams}`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to download report');
      }

      // Get filename from response headers
      const contentDisposition = response.headers.get('Content-Disposition');
      const filename = contentDisposition 
        ? contentDisposition.split('filename="')[1]?.split('"')[0] 
        : `vericrew_${reportType}_report_${new Date().toISOString().split('T')[0]}.csv`;

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: t('msg.downloadSuccess.title', {}, 'Download Complete'),
        description: t('msg.downloadSuccess.desc', {}, `${reportType} report downloaded successfully!`),
      });
    } catch (error) {
      toast({
        title: t('msg.downloadFailed.title', {}, 'Download Failed'),
        description: t('msg.downloadFailed.desc', {}, 'Failed to download report. Please try again.'),
        variant: "destructive",
      });
    } finally {
      setDownloadingReport(null);
    }
  };

  const TabButton = ({ tabId, label, isActive, onClick }: any) => (
    <button
      onClick={() => onClick(tabId)}
      className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
        isActive
          ? "border-primary text-primary"
          : "border-transparent text-muted-foreground hover:text-foreground"
      }`}
      data-testid={`tab-${tabId}`}
    >
      {label}
    </button>
  );

  return (
    <div>
      {/* Tab Navigation */}
      <div className="border-b border-border mb-8">
        <nav className="flex space-x-8">
          <TabButton 
            tabId="crew" 
            label={t('admin.tabs.crew', {}, 'Crew Management')} 
            isActive={activeTab === "crew"} 
            onClick={setActiveTab} 
          />
          <PermissionGuard permission={PERMISSIONS.PRODUCT_READ}>
            <TabButton 
              tabId="products" 
              label={t('admin.tabs.products', {}, 'Product Management')} 
              isActive={activeTab === "products"} 
              onClick={setActiveTab} 
            />
          </PermissionGuard>
          <PermissionGuard permission={PERMISSIONS.BRAND_READ}>
            <TabButton 
              tabId="brands" 
              label={t('admin.tabs.brands', {}, 'Brand Management')} 
              isActive={activeTab === "brands"} 
              onClick={setActiveTab} 
            />
          </PermissionGuard>
          <PermissionGuard permission={PERMISSIONS.CAMPAIGN_READ}>
            <TabButton 
              tabId="campaigns" 
              label={t('admin.tabs.campaigns', {}, 'Campaign Management')} 
              isActive={activeTab === "campaigns"} 
              onClick={setActiveTab} 
            />
          </PermissionGuard>
          <TabButton 
            tabId="assignments" 
            label={t('admin.tabs.assignments', {}, 'Campaign Assignments')} 
            isActive={activeTab === "assignments"} 
            onClick={setActiveTab} 
          />
          <TabButton 
            tabId="results" 
            label={t('admin.tabs.results', {}, 'Submission Results')} 
            isActive={activeTab === "results"} 
            onClick={setActiveTab} 
          />
          <TabButton 
            tabId="kpi" 
            label="KPI 대시보드" 
            isActive={activeTab === "kpi"} 
            onClick={setActiveTab} 
          />
          <PermissionGuard permission={PERMISSIONS.QR_READ}>
            <TabButton 
              tabId="qrcodes" 
              label={t('admin.tabs.qrcodes', {}, 'QR Codes')} 
              isActive={activeTab === "qrcodes"} 
              onClick={setActiveTab} 
            />
          </PermissionGuard>
          <TabButton 
            tabId="reports" 
            label={t('admin.tabs.reports', {}, 'Reports')} 
            isActive={activeTab === "reports"} 
            onClick={setActiveTab} 
          />
          <TabButton 
            tabId="analytics-dashboard" 
            label={t('admin.tabs.analytics', {}, 'Analytics Dashboard')} 
            isActive={activeTab === "analytics-dashboard"} 
            onClick={setActiveTab} 
          />
          <PermissionGuard permission={PERMISSIONS.ADMIN_MANAGE}>
            <TabButton 
              tabId="admins" 
              label={t('admin.tabs.admins', {}, 'Admins')} 
              isActive={activeTab === "admins"} 
              onClick={setActiveTab} 
            />
          </PermissionGuard>
          <TabButton 
            tabId="metrics-test" 
            label={t('admin.tabs.metricsTest', {}, 'API Test')} 
            isActive={activeTab === "metrics-test"} 
            onClick={setActiveTab} 
          />
          <TabButton 
            tabId="realtime" 
            label={t('admin.tabs.realtime', {}, 'Real-time Metrics')} 
            isActive={activeTab === "realtime"} 
            onClick={setActiveTab} 
          />
          <TabButton 
            tabId="websocket-test" 
            label={t('admin.tabs.websocketTest', {}, 'WebSocket Test')} 
            isActive={activeTab === "websocket-test"} 
            onClick={setActiveTab} 
          />
        </nav>
      </div>

      {/* Crew Management Tab */}
      {activeTab === "crew" && (
        <Card>
          <div className="p-6 border-b border-border">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-foreground" data-testid="text-crew-title">
                {t('admin.crew.title', {}, 'Crew Members')}
              </h2>
              <div className="flex items-center space-x-4">
                <Select onValueChange={(value) => setFilters(prev => ({ ...prev, country: value }))}>
                  <SelectTrigger className="w-40" data-testid="select-country">
                    <SelectValue placeholder={t('admin.filters.allCountries', {}, 'All Countries')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('admin.filters.allCountries', {}, 'All Countries')}</SelectItem>
                    {uniqueCountries.filter((country): country is string => country !== null).map((country: string) => (
                      <SelectItem key={country} value={country}>{country}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select onValueChange={(value) => setFilters(prev => ({ ...prev, skinType: value }))}>
                  <SelectTrigger className="w-40" data-testid="select-skin-type">
                    <SelectValue placeholder={t('admin.filters.allSkinTypes', {}, 'All Skin Types')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('admin.filters.allSkinTypes', {}, 'All Skin Types')}</SelectItem>
                    <SelectItem value="dry">{t('admin.crew.skinTypes.dry', {}, 'Dry')}</SelectItem>
                    <SelectItem value="oily">{t('admin.crew.skinTypes.oily', {}, 'Oily')}</SelectItem>
                    <SelectItem value="combination">{t('admin.crew.skinTypes.combination', {}, 'Combination')}</SelectItem>
                    <SelectItem value="sensitive">{t('admin.crew.skinTypes.sensitive', {}, 'Sensitive')}</SelectItem>
                  </SelectContent>
                </Select>
                <Select onValueChange={(value) => setFilters(prev => ({ ...prev, accountStatus: value }))}>
                  <SelectTrigger className="w-40" data-testid="select-account-status">
                    <SelectValue placeholder={t('admin.filters.allStatuses', {}, 'All Statuses')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('admin.filters.allStatuses', {}, 'All Statuses')}</SelectItem>
                    <SelectItem value="active">{t('admin.crew.accountStatus.active', {}, 'Active')}</SelectItem>
                    <SelectItem value="suspended">{t('admin.crew.accountStatus.suspended', {}, 'Suspended')}</SelectItem>
                    <SelectItem value="pending">{t('admin.crew.accountStatus.pending', {}, 'Pending')}</SelectItem>
                    <SelectItem value="restricted">{t('admin.crew.accountStatus.restricted', {}, 'Restricted')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            {crewLoading ? (
              <div className="p-6 space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center space-x-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      {t('admin.crew.tableHeaders.member', {}, 'Member')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      {t('admin.crew.tableHeaders.location', {}, 'Location')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      {t('admin.crew.tableHeaders.skinType', {}, 'Skin Type')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      {t('admin.crew.tableHeaders.concerns', {}, 'Concerns')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      {t('admin.crew.tableHeaders.status', {}, 'Status')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      {t('admin.crew.tableHeaders.actions', {}, 'Actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-card divide-y divide-border">
                  {crewMembers && crewMembers.length > 0 ? (
                    crewMembers.map((member: any) => (
                      <tr key={member.id} className="hover:bg-muted/25" data-testid={`crew-member-${member.id}`}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center mr-4">
                              <span className="text-sm font-medium text-primary" data-testid={`member-initials-${member.id}`}>
                                {member.firstName?.[0]}{member.lastName?.[0]}
                              </span>
                            </div>
                            <div>
                              <div className="text-sm font-medium text-foreground" data-testid={`member-name-${member.id}`}>
                                {member.firstName} {member.lastName}
                              </div>
                              <div className="text-sm text-muted-foreground" data-testid={`member-email-${member.id}`}>
                                {member.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground" data-testid={`member-location-${member.id}`}>
                          {member.city}, {member.state}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-accent/20 text-accent" data-testid={`member-skin-type-${member.id}`}>
                            {member.skinType}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-muted-foreground" data-testid={`member-concerns-${member.id}`}>
                          {member.skinConcerns?.join(", ") || t('admin.text.none', {}, 'None')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            {member.isAdmin && (
                              <Badge variant="outline" className="text-xs" data-testid={`badge-admin-${member.id}`}>
                                <Shield className="h-3 w-3 mr-1" />
                                {t('admin.crew.status.admin', {}, 'Admin')}
                              </Badge>
                            )}
                            {member.isBanned && (
                              <Badge variant="destructive" className="text-xs" data-testid={`badge-banned-${member.id}`}>
                                <X className="h-3 w-3 mr-1" />
                                {t('admin.crew.status.banned', {}, 'Banned')}
                              </Badge>
                            )}
                            {/* Account Status Badge */}
                            <Badge 
                              variant={
                                member.accountStatus === 'active' ? 'default' :
                                member.accountStatus === 'suspended' ? 'destructive' :
                                member.accountStatus === 'pending' ? 'secondary' :
                                'outline'
                              } 
                              className="text-xs" 
                              data-testid={`badge-account-status-${member.id}`}
                            >
                              {member.accountStatus === 'active' && '✓ Active'}
                              {member.accountStatus === 'suspended' && '⚠ Suspended'}
                              {member.accountStatus === 'pending' && '⏳ Pending'}
                              {member.accountStatus === 'restricted' && '🔒 Restricted'}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center gap-2 flex-wrap">
                            {!member.isBanned && (
                              <PermissionGuard permission={PERMISSIONS.USER_ROLE_CHANGE}>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleRoleToggle(member)}
                                  className="text-xs"
                                  data-testid={`button-role-${member.isAdmin ? 'revoke' : 'grant'}-${member.id}`}
                                >
                                  {member.isAdmin ? (
                                    <><UserMinus className="h-3 w-3 mr-1" />{t('admin.crew.actions.revoke', {}, 'Revoke')}</>
                                  ) : (
                                    <><UserPlus className="h-3 w-3 mr-1" />{t('admin.crew.actions.grant', {}, 'Grant')}</>
                                  )}
                                </Button>
                              </PermissionGuard>
                            )}
                            <PermissionGuard permission={PERMISSIONS.USER_BAN}>
                              {member.isBanned ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleUnbanUser(member)}
                                  className="text-xs text-green-600 hover:text-green-700"
                                  data-testid={`button-unban-${member.id}`}
                                >
                                  <UserPlus className="h-3 w-3 mr-1" />
                                  {t('admin.crew.actions.unban', {}, 'Unban')}
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleBanUser(member)}
                                  className="text-xs text-red-600 hover:text-red-700"
                                  disabled={member.isAdmin}
                                  data-testid={`button-ban-${member.id}`}
                                >
                                  <UserMinus className="h-3 w-3 mr-1" />
                                  {t('admin.crew.actions.ban', {}, 'Ban')}
                                </Button>
                              )}
                            </PermissionGuard>
                            {/* Account Status Dropdown */}
                            <PermissionGuard permission={PERMISSIONS.USER_ROLE_CHANGE}>
                              <Select 
                                value={member.accountStatus || 'active'} 
                                onValueChange={(value) => handleAccountStatusChange(member, value)}
                              >
                                <SelectTrigger className="w-24 h-8 text-xs" data-testid={`select-account-status-${member.id}`}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="active">Active</SelectItem>
                                  <SelectItem value="suspended">Suspended</SelectItem>
                                  <SelectItem value="pending">Pending</SelectItem>
                                  <SelectItem value="restricted">Restricted</SelectItem>
                                </SelectContent>
                              </Select>
                            </PermissionGuard>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-muted-foreground" data-testid="text-no-crew-members">
                        {t('admin.crew.noMembers', {}, 'No crew members found')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      )}

      {/* Product Management Tab */}
      {activeTab === "products" && (
        <Card>
          <div className="p-6 border-b border-border">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-foreground" data-testid="text-products-title">
                {t('admin.products.title', {}, 'Beauty Products')}
              </h2>
              <PermissionGuard permission={PERMISSIONS.PRODUCT_CREATE}>
                <Button 
                  onClick={handleCreateProduct}
                  className="bg-primary text-primary-foreground" 
                  data-testid="button-add-product"
                >
                  <Plus className="h-4 w-4 mr-2" />{t('admin.products.add', {}, 'Add Product')}
                </Button>
              </PermissionGuard>
            </div>
          </div>
          <div className="p-6">
            {productsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="bg-muted/25">
                    <Skeleton className="h-48 w-full" />
                    <div className="p-4 space-y-3">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </Card>
                ))}
              </div>
            ) : products && products.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((product: any) => (
                  <Card key={product.id} className="bg-muted/25 hover:shadow-md transition-shadow" data-testid={`product-card-${product.id}`}>
                    <div className="h-48 bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center overflow-hidden">
                      {product.imageUrl ? (
                        <img 
                          src={product.imageUrl} 
                          alt={product.name}
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.nextElementSibling?.classList.remove('hidden');
                          }}
                        />
                      ) : (
                        <Package className="h-16 w-16 text-muted-foreground" />
                      )}
                      <Package className="h-16 w-16 text-muted-foreground hidden" />
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-foreground mb-2" data-testid={`product-name-${product.id}`}>
                        {product.name}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-3" data-testid={`product-description-${product.id}`}>
                        {product.description || t('admin.products.noDescription', {}, 'No description available')}
                      </p>
                      <div className="flex items-center justify-between mb-3">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-primary/20 text-primary" data-testid={`product-category-${product.id}`}>
                          {product.category}
                        </span>
                      </div>
                      <div className="flex gap-2 mt-4">
                        <PermissionGuard permission={PERMISSIONS.PRODUCT_UPDATE}>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditProduct(product)}
                            className="flex-1"
                            data-testid={`button-edit-product-${product.id}`}
                          >
                            <Edit className="h-3 w-3 mr-1" />
                            {t('common.edit', {}, 'Edit')}
                          </Button>
                        </PermissionGuard>
                        <PermissionGuard permission={PERMISSIONS.PRODUCT_DELETE}>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteProduct(product)}
                            className="flex-1 text-destructive hover:text-destructive"
                            data-testid={`button-delete-product-${product.id}`}
                          >
                            <Trash2 className="h-3 w-3 mr-1" />
                            {t('common.delete', {}, 'Delete')}
                          </Button>
                        </PermissionGuard>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8" data-testid="text-no-products">
                <p className="text-muted-foreground">{t('admin.products.noProducts', {}, 'No products found')}</p>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Brand Management Tab */}
      {activeTab === "brands" && (
        <Card>
          <div className="p-6 border-b border-border">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-foreground" data-testid="text-brands-title">
                {t('brand.title', {}, 'Brand Management')}
              </h2>
              <Button 
                onClick={handleCreateBrand}
                className="bg-primary text-primary-foreground" 
                data-testid="button-add-brand"
              >
                <Plus className="h-4 w-4 mr-2" />Add Brand
              </Button>
            </div>
          </div>
          <div className="p-6">
            {brandsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="bg-muted/25">
                    <Skeleton className="h-32 w-full" />
                    <div className="p-4 space-y-3">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </Card>
                ))}
              </div>
            ) : brands && brands.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {brands.map((brand: any) => (
                  <Card key={brand.id} className="bg-muted/25 hover:shadow-md transition-shadow" data-testid={`brand-card-${brand.id}`}>
                    <div className="h-32 bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                      {brand.logoUrl ? (
                        <img 
                          src={brand.logoUrl} 
                          alt={brand.name}
                          className="h-16 w-16 object-contain"
                        />
                      ) : (
                        <div className="text-2xl font-bold text-primary">
                          {brand.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-foreground mb-2" data-testid={`brand-name-${brand.id}`}>
                        {brand.name}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-3" data-testid={`brand-description-${brand.id}`}>
                        {brand.description || "No description available"}
                      </p>
                      <div className="flex items-center justify-between mb-3">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-primary/20 text-primary" data-testid={`brand-country-${brand.id}`}>
                          {brand.country || t('admin.brands.unknownCountry', {}, 'Unknown')}
                        </span>
                        <Badge variant={brand.isActive ? "default" : "secondary"} data-testid={`brand-status-${brand.id}`}>
                          {brand.isActive ? t('admin.status.active', {}, 'Active') : t('admin.status.inactive', {}, 'Inactive')}
                        </Badge>
                      </div>
                      {brand.website && (
                        <p className="text-xs text-muted-foreground mb-3 truncate" data-testid={`brand-website-${brand.id}`}>
                          🌐 {brand.website}
                        </p>
                      )}
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditBrand(brand)}
                          className="flex-1"
                          data-testid={`button-edit-brand-${brand.id}`}
                        >
                          <Edit className="h-3 w-3 mr-1" />Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteBrand(brand)}
                          className="text-destructive hover:text-destructive"
                          data-testid={`button-delete-brand-${brand.id}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12" data-testid="text-no-brands">
                <Package className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No brands found</h3>
                <p className="text-muted-foreground mb-4">Get started by adding your first brand</p>
                <Button onClick={handleCreateBrand} data-testid="button-add-first-brand">
                  <Plus className="h-4 w-4 mr-2" />Add Brand
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Campaign Management Tab */}
      {activeTab === "campaigns" && (
        <div className="space-y-6">
          <Card>
            <div className="p-6 border-b border-border">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-semibold text-foreground" data-testid="text-campaigns-title">
                    {t('admin.campaign.title', {}, 'Campaigns')}
                  </h2>
                  <p className="text-muted-foreground mt-1">
                    {t('admin.campaign.description', {}, 'Manage product testing campaigns')}
                  </p>
                </div>
                <PermissionGuard permission={PERMISSIONS.CAMPAIGN_CREATE}>
                  <Button 
                    onClick={handleCreateCampaign}
                    className="bg-primary text-primary-foreground" 
                    data-testid="button-create-campaign"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {t('admin.campaign.create', {}, 'Create Campaign')}
                  </Button>
                </PermissionGuard>
              </div>
            </div>
            <div className="p-6">
              {campaignsLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((i) => (
                    <Card key={i} className="bg-muted/25">
                      <Skeleton className="h-48 w-full" />
                      <div className="p-4 space-y-3">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-full" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </Card>
                  ))}
                </div>
              ) : campaigns && campaigns.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {campaigns.map((campaign: any) => (
                    <Card key={campaign.id} className="bg-muted/25 hover:shadow-md transition-shadow" data-testid={`campaign-card-${campaign.id}`}>
                      <div className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h3 className="font-semibold text-foreground" data-testid={`campaign-name-${campaign.id}`}>
                                {campaign.name}
                              </h3>
                              {campaign.isPremium && (
                                <Badge variant="secondary" className="text-xs bg-gradient-to-r from-yellow-100 to-amber-100 text-yellow-800 border-yellow-200" data-testid={`campaign-premium-badge-${campaign.id}`}>
                                  <Star className="h-3 w-3 mr-1" />
                                  Premium
                                </Badge>
                              )}
                            </div>
                            <Badge className="text-xs mb-2" variant={campaign.status === 'active' ? 'default' : 'secondary'} data-testid={`campaign-status-${campaign.id}`}>
                              {campaign.status}
                            </Badge>
                          </div>
                        </div>
                        
                        <p className="text-sm text-muted-foreground mb-3" data-testid={`campaign-description-${campaign.id}`}>
                          {campaign.description || t('admin.campaign.noDescription', {}, 'No description available')}
                        </p>
                        
                        <div className="space-y-2 text-xs text-muted-foreground mb-4">
                          <div className="flex justify-between">
                            <span>Region:</span>
                            <span data-testid={`campaign-region-${campaign.id}`}>{campaign.region}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Slots:</span>
                            <span data-testid={`campaign-slots-${campaign.id}`}>{campaign.slotsTotal}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Testing Period:</span>
                            <span data-testid={`campaign-period-${campaign.id}`}>{campaign.testingPeriodDays} days</span>
                          </div>
                          {campaign.isPremium && (
                            <>
                              {campaign.requiredTier && (
                                <div className="flex justify-between text-yellow-700">
                                  <span>Min. Tier:</span>
                                  <span className="capitalize font-medium" data-testid={`campaign-tier-${campaign.id}`}>
                                    {t(`gamification.tier.${campaign.requiredTier}`, {}, campaign.requiredTier)}
                                  </span>
                                </div>
                              )}
                              {campaign.requiredVerry > 0 && (
                                <div className="flex justify-between text-yellow-700">
                                  <span>Min. Points:</span>
                                  <span className="font-medium" data-testid={`campaign-points-${campaign.id}`}>
                                    {campaign.requiredVerry}
                                  </span>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                        
                        <div className="flex flex-wrap gap-2">
                          <PermissionGuard permission={PERMISSIONS.CAMPAIGN_READ}>
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1"
                              data-testid={`button-view-campaign-${campaign.id}`}
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Button>
                          </PermissionGuard>
                          <PermissionGuard permission={PERMISSIONS.ASSIGNMENT_CREATE}>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleCreateInvitation(campaign)}
                              className="flex-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
                              disabled={pendingInvitations.has(campaign.id)}
                              data-testid={`button-invite-campaign-${campaign.id}`}
                            >
                              {pendingInvitations.has(campaign.id) ? (
                                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                              ) : (
                                <Send className="h-3 w-3 mr-1" />
                              )}
                              Invite
                            </Button>
                          </PermissionGuard>
                          <PermissionGuard permission={PERMISSIONS.CAMPAIGN_UPDATE}>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditCampaign(campaign)}
                              className="flex-1"
                              data-testid={`button-edit-campaign-${campaign.id}`}
                            >
                              <Edit className="h-3 w-3 mr-1" />
                              Edit
                            </Button>
                          </PermissionGuard>
                          <PermissionGuard permission={PERMISSIONS.CAMPAIGN_MANAGE}>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedCampaignForInvitationManager(campaign);
                                setShowInvitationManager(true);
                              }}
                              className="flex-1"
                              data-testid={`button-manage-invitations-${campaign.id}`}
                            >
                              <Users className="h-3 w-3 mr-1" />
                              AI Invites
                            </Button>
                          </PermissionGuard>
                          <PermissionGuard permission={PERMISSIONS.CAMPAIGN_DELETE}>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteCampaign(campaign)}
                              className="text-red-600 hover:text-red-700"
                              data-testid={`button-delete-campaign-${campaign.id}`}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </PermissionGuard>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8" data-testid="text-no-campaigns">
                  <Settings className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">
                    {t('admin.campaign.nocampaigns', {}, 'No campaigns found')}
                  </p>
                  <PermissionGuard permission={PERMISSIONS.CAMPAIGN_CREATE}>
                    <Button onClick={handleCreateCampaign} data-testid="button-create-first-campaign">
                      <Plus className="h-4 w-4 mr-2" />
                      {t('admin.campaign.createNew', {}, 'Create New Campaign')}
                    </Button>
                  </PermissionGuard>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Campaign Creation/Edit Dialog */}
      <Dialog open={showCampaignDialog} onOpenChange={setShowCampaignDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" data-testid="dialog-campaign-form">
          <DialogHeader>
            <DialogTitle data-testid="text-campaign-dialog-title">
              {editingCampaign 
                ? t('admin.campaign.editTitle', {}, 'Edit Campaign')
                : t('admin.campaign.createTitle', {}, 'Create New Campaign')}
            </DialogTitle>
            <DialogDescription data-testid="text-campaign-dialog-description">
              {editingCampaign
                ? t('admin.campaign.editDescription', {}, 'Update the campaign information below.')
                : t('admin.campaign.createDescription', {}, 'Fill in the details to create a new campaign.')}
            </DialogDescription>
          </DialogHeader>

          <Form {...campaignForm}>
            <form onSubmit={campaignForm.handleSubmit(handleCampaignSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Campaign Name */}
                <FormField
                  control={campaignForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('admin.campaign.name', {}, 'Campaign Name')}</FormLabel>
                      <FormControl>
                        <Input placeholder={t('admin.campaign.namePlaceholder', {}, 'Enter campaign name')} {...field} data-testid="input-campaign-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Region */}
                <FormField
                  control={campaignForm.control}
                  name="region"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('admin.campaign.region', {}, 'Region')}</FormLabel>
                      <FormControl>
                        <Input placeholder={t('admin.campaign.regionPlaceholder', {}, 'Enter region')} {...field} data-testid="input-campaign-region" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Brand Selection */}
                <FormField
                  control={campaignForm.control}
                  name="brandId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('admin.campaign.brand', {}, 'Brand')}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value} data-testid="select-campaign-brand">
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={t('admin.campaign.selectBrand', {}, 'Select a brand')} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {brands.map((brand: any) => (
                            <SelectItem key={brand.id} value={brand.id}>{brand.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Product Selection */}
                <FormField
                  control={campaignForm.control}
                  name="productId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('admin.campaign.product', {}, 'Product')}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value} data-testid="select-campaign-product">
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={t('admin.campaign.selectProduct', {}, 'Select a product')} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {products.map((product: any) => (
                            <SelectItem key={product.id} value={product.id}>{product.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Total Slots */}
                <FormField
                  control={campaignForm.control}
                  name="slotsTotal"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('admin.campaign.slotsTotal', {}, 'Total Slots')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          data-testid="input-campaign-slots"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Testing Period Days */}
                <FormField
                  control={campaignForm.control}
                  name="testingPeriodDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('admin.campaign.testingPeriodDays', {}, 'Testing Period (Days)')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          {...field}
                          value={field.value || ''}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          data-testid="input-campaign-testing-days"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Application Dates */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={campaignForm.control}
                  name="applicationStart"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('admin.campaign.applicationStart', {}, 'Application Start Date')}</FormLabel>
                      <FormControl>
                        <Input 
                          type="date" 
                          {...field}
                          value={field.value instanceof Date ? field.value.toISOString().split('T')[0] : field.value || ''}
                          onChange={(e) => field.onChange(new Date(e.target.value))}
                          data-testid="input-campaign-start-date" 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={campaignForm.control}
                  name="applicationEnd"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('admin.campaign.applicationEnd', {}, 'Application End Date')}</FormLabel>
                      <FormControl>
                        <Input 
                          type="date" 
                          {...field}
                          value={field.value instanceof Date ? field.value.toISOString().split('T')[0] : field.value || ''}
                          onChange={(e) => field.onChange(new Date(e.target.value))}
                          data-testid="input-campaign-end-date" 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Description */}
              <FormField
                control={campaignForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('admin.campaign.description', {}, 'Description')}</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={t('admin.campaign.descriptionPlaceholder', {}, 'Enter campaign description')}
                        {...field}
                        value={field.value || ''}
                        rows={3}
                        data-testid="textarea-campaign-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Banner Image URL */}
              <FormField
                control={campaignForm.control}
                name="bannerImageUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('admin.campaign.bannerImageUrl', {}, 'Banner Image URL')}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t('admin.campaign.bannerImagePlaceholder', {}, 'Enter banner image URL')}
                        {...field}
                        value={field.value || ''}
                        data-testid="input-campaign-banner"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Internal Notes */}
              <FormField
                control={campaignForm.control}
                name="internalNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('admin.campaign.internalNotes', {}, 'Internal Notes')}</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={t('admin.campaign.internalNotesPlaceholder', {}, 'Internal notes for admins only')}
                        {...field}
                        value={field.value || ''}
                        rows={2}
                        data-testid="textarea-campaign-notes"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Premium Campaign Settings */}
              <div className="border rounded-lg p-6 bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-200">
                <div className="flex items-center gap-3 mb-4">
                  <Star className="h-5 w-5 text-yellow-600" />
                  <h3 className="text-lg font-semibold text-yellow-800">
                    {t('admin.campaign.premiumSettings', {}, 'Premium Campaign Settings')}
                  </h3>
                </div>

                {/* Premium Campaign Toggle */}
                <FormField
                  control={campaignForm.control}
                  name="isPremium"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border border-yellow-200 bg-white p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base font-medium">
                          {t('admin.campaign.isPremium', {}, 'Premium Campaign')}
                        </FormLabel>
                        <FormDescription className="text-yellow-700">
                          {t('admin.campaign.isPremiumDescription', {}, 'Enable eligibility requirements for this campaign')}
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-campaign-premium"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                {/* Premium Campaign Requirements - Only show when isPremium is true */}
                {isPremiumCampaign && (
                  <div className="mt-4 space-y-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                    <h4 className="font-medium text-yellow-800 mb-3">
                      Eligibility Requirements
                    </h4>

                    {/* Required Tier */}
                    <FormField
                      control={campaignForm.control}
                      name="requiredTier"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('admin.campaign.requiredTier', {}, 'Minimum Tier Required')}</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value || ""} data-testid="select-required-tier">
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder={t('admin.campaign.selectRequiredTier', {}, 'Select minimum tier')} />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="">{t('admin.campaign.noTierRequired', {}, 'No tier requirement')}</SelectItem>
                              <SelectItem value="bronze">{t('gamification.tier.bronze', {}, 'Bronze')}</SelectItem>
                              <SelectItem value="silver">{t('gamification.tier.silver', {}, 'Silver')}</SelectItem>
                              <SelectItem value="gold">{t('gamification.tier.gold', {}, 'Gold')}</SelectItem>
                              <SelectItem value="platinum">{t('gamification.tier.platinum', {}, 'Platinum')}</SelectItem>
                              <SelectItem value="diamond">{t('gamification.tier.diamond', {}, 'Diamond')}</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            {t('admin.campaign.requiredTierDescription', {}, 'Select the minimum tier level required to participate')}
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Required Verry Points */}
                    <FormField
                      control={campaignForm.control}
                      name="requiredVerry"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('admin.campaign.requiredVerry', {}, 'Minimum Verry Points Required')}</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="0"
                              placeholder="0"
                              {...field}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                              data-testid="input-required-verry"
                            />
                          </FormControl>
                          <FormDescription>
                            {t('admin.campaign.requiredVerryDescription', {}, 'Enter the minimum points required to participate (0 for no requirement)')}
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowCampaignDialog(false)} data-testid="button-cancel-campaign">
                  {t('admin.campaign.cancel', {}, 'Cancel')}
                </Button>
                <Button 
                  type="submit" 
                  disabled={createCampaignMutation.isPending || updateCampaignMutation.isPending}
                  data-testid="button-save-campaign"
                >
                  {(createCampaignMutation.isPending || updateCampaignMutation.isPending) ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t('admin.campaign.saving', {}, 'Saving...')}
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      {t('admin.campaign.save', {}, 'Save Campaign')}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Campaign Delete Confirmation Dialog */}
      <Dialog open={showCampaignDeleteDialog} onOpenChange={setShowCampaignDeleteDialog}>
        <DialogContent data-testid="dialog-delete-campaign">
          <DialogHeader>
            <DialogTitle>{t('admin.campaign.delete', {}, 'Delete Campaign')}</DialogTitle>
            <DialogDescription>
              {t('admin.campaign.confirmDelete', {}, 'Are you sure you want to delete this campaign?')}
              <br />
              <strong>{deletingCampaign?.name}</strong>
              <br />
              {t('admin.campaign.deleteConfirmation', {}, 'This action cannot be undone.')}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setShowCampaignDeleteDialog(false)} data-testid="button-cancel-delete">
              {t('common.cancel', {}, 'Cancel')}
            </Button>
            <Button 
              variant="destructive" 
              onClick={confirmDeleteCampaign}
              disabled={deleteCampaignMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteCampaignMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              {t('common.delete', {}, 'Delete')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Campaign Assignments Tab */}
      {activeTab === "assignments" && (
        <div className="space-y-6">
          {/* Header with Stats */}
          <Card>
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-xl font-semibold text-foreground" data-testid="text-assignments-title">
                    Assignment Status Management
                  </h2>
                  <p className="text-muted-foreground mt-1">Monitor and manage all campaign assignments</p>
                </div>
                <Button
                  variant="outline"
                  onClick={resetAssignmentFilters}
                  data-testid="button-reset-filters"
                >
                  <Filter className="h-4 w-4 mr-2" />
                  Reset Filters
                </Button>
              </div>

              {/* Status Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
                {[
                  { status: 'all', label: 'Total', color: 'bg-gray-100 text-gray-800' },
                  { status: 'invited', label: 'Invited', color: 'bg-gray-100 text-gray-800' },
                  { status: 'accepted', label: 'Accepted', color: 'bg-blue-100 text-blue-800' },
                  { status: 'shipped', label: 'Shipped', color: 'bg-green-100 text-green-800' },
                  { status: 'review_submitted', label: 'Reviews', color: 'bg-purple-100 text-purple-800' },
                  { status: 'completed', label: 'Completed', color: 'bg-emerald-100 text-emerald-800' },
                ].map((statusCard) => {
                  const count = statusCard.status === 'all' 
                    ? assignmentsData?.total || 0
                    : assignmentsData?.assignments?.filter((a: any) => a.status === statusCard.status).length || 0;
                  
                  return (
                    <Card 
                      key={statusCard.status}
                      className={`p-4 cursor-pointer transition-all hover:shadow-md ${
                        assignmentFilters.status === statusCard.status ? 'ring-2 ring-primary' : ''
                      }`}
                      onClick={() => handleAssignmentFilterChange('status', statusCard.status)}
                      data-testid={`status-card-${statusCard.status}`}
                    >
                      <div className="text-center">
                        <div className="text-2xl font-bold text-foreground">{count}</div>
                        <div className={`text-xs font-medium rounded-full px-2 py-1 mt-1 ${statusCard.color}`}>
                          {statusCard.label}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>

              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder={t('admin.search.placeholder', {}, 'Search crew, campaign, or product...')}
                      value={assignmentFilters.search}
                      onChange={(e) => handleAssignmentSearch(e.target.value)}
                      className="pl-10"
                      data-testid="input-assignment-search"
                    />
                  </div>
                </div>
                <Select 
                  value={assignmentFilters.status} 
                  onValueChange={(value) => handleAssignmentFilterChange('status', value)}
                >
                  <SelectTrigger className="w-48" data-testid="select-status-filter">
                    <SelectValue placeholder={t('admin.filter.statusPlaceholder', {}, 'Filter by status')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('admin.status.allStatuses', {}, 'All Statuses')}</SelectItem>
                    <SelectItem value="invited">{t('admin.status.invited', {}, 'Invited')}</SelectItem>
                    <SelectItem value="accepted">{t('admin.status.accepted', {}, 'Accepted')}</SelectItem>
                    <SelectItem value="shipping_confirmed">{t('admin.status.addressConfirmed', {}, 'Address Confirmed')}</SelectItem>
                    <SelectItem value="shipped">{t('admin.status.shipped', {}, 'Shipped')}</SelectItem>
                    <SelectItem value="in_progress">{t('admin.status.inProgress', {}, 'In Progress')}</SelectItem>
                    <SelectItem value="review_submitted">{t('admin.status.reviewSubmitted', {}, 'Review Submitted')}</SelectItem>
                    <SelectItem value="completed">{t('admin.status.completed', {}, 'Completed')}</SelectItem>
                    <SelectItem value="declined">{t('admin.status.declined', {}, 'Declined')}</SelectItem>
                    <SelectItem value="cancelled">{t('admin.status.cancelled', {}, 'Cancelled')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>

          {/* Assignments Table */}
          <Card>
            <div className="p-6">
              {assignmentsLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="flex items-center space-x-4 p-4 border border-input rounded-lg">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-1/4" />
                        <Skeleton className="h-3 w-1/3" />
                      </div>
                      <Skeleton className="h-6 w-20" />
                      <Skeleton className="h-8 w-16" />
                    </div>
                  ))}
                </div>
              ) : assignmentsData?.assignments && assignmentsData.assignments.length > 0 ? (
                <div className="space-y-4">
                  {assignmentsData.assignments.map((assignment: any) => (
                    <div 
                      key={assignment.id} 
                      className="flex items-center justify-between p-4 border border-input rounded-lg hover:bg-muted/25 transition-colors"
                      data-testid={`assignment-row-${assignment.id}`}
                    >
                      <div className="flex items-center space-x-4 flex-1">
                        {/* User Avatar */}
                        <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
                          <span className="text-sm font-medium text-primary">
                            {assignment.userFirstName?.[0]}{assignment.userLastName?.[0]}
                          </span>
                        </div>

                        {/* User & Campaign Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-4">
                            <div>
                              <h4 className="font-medium text-foreground" data-testid={`assignment-user-${assignment.id}`}>
                                {assignment.userFirstName} {assignment.userLastName}
                              </h4>
                              <p className="text-sm text-muted-foreground" data-testid={`assignment-user-details-${assignment.id}`}>
                                {assignment.userEmail} • {assignment.userCity}, {assignment.userCountry}
                              </p>
                            </div>
                            <div className="hidden md:block">
                              <p className="font-medium text-foreground" data-testid={`assignment-campaign-${assignment.id}`}>
                                {assignment.campaignName}
                              </p>
                              <p className="text-sm text-muted-foreground" data-testid={`assignment-product-${assignment.id}`}>
                                {assignment.productName} • {assignment.brandName}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Status Badge */}
                        <div className="flex items-center gap-3">
                          <StatusBadge status={assignment.status} />
                          {/* Timestamps */}
                          <div className="hidden lg:block text-xs text-muted-foreground text-right">
                            <div>Assigned: {new Date(assignment.assignedAt).toLocaleDateString()}</div>
                            {assignment.acceptedAt && (
                              <div>Accepted: {new Date(assignment.acceptedAt).toLocaleDateString()}</div>
                            )}
                            {assignment.shippingConfirmedAt && (
                              <div>Shipped: {new Date(assignment.shippingConfirmedAt).toLocaleDateString()}</div>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                          {assignment.status === 'accepted' && (
                            <Button
                              size="sm"
                              onClick={() => shipAssignmentMutation.mutate(assignment.id)}
                              disabled={shipAssignmentMutation.isPending}
                              data-testid={`button-ship-${assignment.id}`}
                            >
                              {shipAssignmentMutation.isPending ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <>
                                  <Send className="h-3 w-3 mr-1" />
                                  Ship
                                </>
                              )}
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            data-testid={`button-view-${assignment.id}`}
                          >
                            <Eye className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Pagination */}
                  {assignmentsData.total > assignmentFilters.limit && (
                    <div className="flex items-center justify-between border-t border-border pt-4">
                      <div className="text-sm text-muted-foreground">
                        Showing {assignmentFilters.offset + 1}-{Math.min(assignmentFilters.offset + assignmentFilters.limit, assignmentsData.total)} of {assignmentsData.total} assignments
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleAssignmentFilterChange('offset', Math.max(0, assignmentFilters.offset - assignmentFilters.limit))}
                          disabled={assignmentFilters.offset === 0}
                          data-testid="button-prev-page"
                        >
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleAssignmentFilterChange('offset', assignmentFilters.offset + assignmentFilters.limit)}
                          disabled={assignmentFilters.offset + assignmentFilters.limit >= assignmentsData.total}
                          data-testid="button-next-page"
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12" data-testid="text-no-assignments">
                  <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">No assignments found</h3>
                  <p className="text-muted-foreground mb-4">
                    {assignmentFilters.status !== 'all' || assignmentFilters.search
                      ? 'Try adjusting your filters to see more assignments'
                      : 'No campaign assignments have been created yet'
                    }
                  </p>
                  {(assignmentFilters.status !== 'all' || assignmentFilters.search) && (
                    <Button variant="outline" onClick={resetAssignmentFilters} data-testid="button-clear-filters">
                      Clear Filters
                    </Button>
                  )}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Submission Results Tab */}
      {activeTab === "results" && (
        <Card>
          <div className="p-6 border-b border-border">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-foreground" data-testid="text-results-title">
                Submission Results
              </h2>
              <Button variant="outline" data-testid="button-export-results">
                <Download className="h-4 w-4 mr-2" />Export Report
              </Button>
            </div>
          </div>
          <div className="p-6">
            {resultsLoading ? (
              <div className="space-y-6">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center">
                        <Skeleton className="h-10 w-10 rounded-full mr-4" />
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      </div>
                      <Skeleton className="h-6 w-20" />
                    </div>
                    <Skeleton className="h-16 w-full" />
                  </Card>
                ))}
              </div>
            ) : submissionResults && submissionResults.length > 0 ? (
              <div className="space-y-6">
                {submissionResults.map((review: any) => (
                  <Card key={review.id} className="p-6" data-testid={`review-card-${review.id}`}>
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center mr-4">
                          <span className="text-sm font-medium text-primary">
                            R
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground" data-testid={`review-title-${review.id}`}>
                            Product Review
                          </h3>
                          <p className="text-sm text-muted-foreground">Submitted review</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center mb-1">
                          {[...Array(5)].map((_, i) => (
                            <Star 
                              key={i}
                              className={`h-4 w-4 ${
                                i < review.overallRating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"
                              }`}
                              data-testid={`star-${review.id}-${i}`}
                            />
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(review.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    
                    <div className="mb-4">
                      <h4 className="font-medium text-foreground mb-2">Review Summary</h4>
                      <p className="text-sm text-muted-foreground leading-relaxed" data-testid={`review-text-${review.id}`}>
                        {review.overallReview || "No detailed review provided"}
                      </p>
                    </div>
                    
                    <div className="flex items-center justify-between pt-4 border-t border-border">
                      <div className="flex items-center space-x-4">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-accent/20 text-accent">
                          Completed
                        </span>
                        <span className="text-sm text-muted-foreground">
                          Rating: {review.overallRating}/5
                        </span>
                      </div>
                      <div className="flex space-x-2">
                        <Button variant="ghost" size="sm" data-testid={`button-view-review-${review.id}`}>
                          View Full Review
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8" data-testid="text-no-results">
                <p className="text-muted-foreground">No submission results found</p>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* QR Codes Tab */}
      {activeTab === "qrcodes" && (
        <div className="space-y-6">
          {/* QR Code Generation Form */}
          <Card>
            <div className="p-6 border-b border-border">
              <h2 className="text-xl font-semibold text-foreground mb-1" data-testid="text-qr-generation-title">
                Generate QR Code
              </h2>
              <p className="text-muted-foreground">Create QR codes for crew recruitment</p>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="qr-title" data-testid="label-qr-title">Title *</Label>
                    <Input
                      id="qr-title"
                      value={qrCodeForm.title}
                      onChange={(e) => setQrCodeForm(prev => ({ ...prev, title: e.target.value }))}
                      placeholder={t('admin.qr.namePlaceholder', {}, 'e.g., Crew Recruitment QR')}
                      data-testid="input-qr-title"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="qr-description" data-testid="label-qr-description">Description</Label>
                    <Textarea
                      id="qr-description"
                      value={qrCodeForm.description}
                      onChange={(e) => setQrCodeForm(prev => ({ ...prev, description: e.target.value }))}
                      placeholder={t('admin.qr.descriptionPlaceholder', {}, 'Optional description for this QR code')}
                      rows={3}
                      data-testid="input-qr-description"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="qr-type" data-testid="label-qr-type">Type</Label>
                    <Select 
                      value={qrCodeForm.type} 
                      onValueChange={(value: "recruitment" | "campaign") => 
                        setQrCodeForm(prev => ({ ...prev, type: value }))
                      }
                    >
                      <SelectTrigger data-testid="select-qr-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="recruitment">Recruitment</SelectItem>
                        <SelectItem value="campaign">Campaign</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="qr-max-uses" data-testid="label-qr-max-uses">Max Uses (Optional)</Label>
                    <Input
                      id="qr-max-uses"
                      type="number"
                      value={qrCodeForm.maxUses || ""}
                      onChange={(e) => setQrCodeForm(prev => ({ 
                        ...prev, 
                        maxUses: e.target.value ? parseInt(e.target.value) : undefined 
                      }))}
                      placeholder={t('admin.qr.usagePlaceholder', {}, 'Leave empty for unlimited')}
                      data-testid="input-qr-max-uses"
                    />
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="qr-expires" data-testid="label-qr-expires">Expires At (Optional)</Label>
                    <Input
                      id="qr-expires"
                      type="datetime-local"
                      value={qrCodeForm.expiresAt}
                      onChange={(e) => setQrCodeForm(prev => ({ ...prev, expiresAt: e.target.value }))}
                      data-testid="input-qr-expires"
                    />
                  </div>
                  
                  <div className="pt-6">
                    <PermissionGuard permission={PERMISSIONS.QR_GENERATE}>
                      <Button
                        onClick={handleGenerateQRCode}
                        disabled={qrCodeMutation.isPending || !qrCodeForm.title?.trim()}
                        className="w-full"
                        data-testid="button-generate-qr"
                      >
                        {qrCodeMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <QrCode className="mr-2 h-4 w-4" />
                            {t('admin.buttons.generateQr', {}, 'Generate QR Code')}
                          </>
                        )}
                      </Button>
                    </PermissionGuard>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Existing QR Codes List */}
          <Card>
            <div className="p-6 border-b border-border">
              <h2 className="text-xl font-semibold text-foreground mb-1" data-testid="text-qr-list-title">
                {t('admin.qr.existingTitle', {}, 'Existing QR Codes')}
              </h2>
              <p className="text-muted-foreground">{t('admin.text.manageTrackQr', {}, 'Manage and track QR code usage')}</p>
            </div>
            <div className="p-6">
              {qrCodesLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <Card key={i} className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-48" />
                        </div>
                        <Skeleton className="h-8 w-24" />
                      </div>
                    </Card>
                  ))}
                </div>
              ) : qrCodes && qrCodes.length > 0 ? (
                <div className="space-y-4">
                  {qrCodes.map((qrCode: any) => (
                    <Card key={qrCode.id} className="p-4" data-testid={`qr-card-${qrCode.id}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="font-semibold text-foreground" data-testid={`qr-title-${qrCode.id}`}>
                              {qrCode.title}
                            </h3>
                            <Badge 
                              variant={qrCode.isActive ? "default" : "secondary"}
                              data-testid={`qr-status-${qrCode.id}`}
                            >
                              {qrCode.isActive ? t('admin.status.active', {}, 'Active') : t('admin.status.inactive', {}, 'Inactive')}
                            </Badge>
                            <Badge variant="outline" data-testid={`qr-type-${qrCode.id}`}>
                              {qrCode.type}
                            </Badge>
                          </div>
                          
                          {qrCode.description && (
                            <p className="text-sm text-muted-foreground mb-2" data-testid={`qr-description-${qrCode.id}`}>
                              {qrCode.description}
                            </p>
                          )}
                          
                          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                            <div className="flex items-center" data-testid={`qr-usage-${qrCode.id}`}>
                              <Eye className="h-4 w-4 mr-1" />
                              {qrCode.usageCount || 0} {t('admin.qr.scans', {}, 'scans')}
                            </div>
                            <div className="flex items-center" data-testid={`qr-registrations-${qrCode.id}`}>
                              <Users className="h-4 w-4 mr-1" />
                              {qrCode.registrationCount || 0} {t('admin.qr.registered', {}, 'registered')}
                            </div>
                            <div data-testid={`qr-created-${qrCode.id}`}>
                              {t('admin.qr.created', {}, 'Created')} {new Date(qrCode.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copyQRCodeUrl(`${window.location.origin}/qr/${qrCode.code}`)}
                            data-testid={`button-copy-${qrCode.id}`}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(`/qr/${qrCode.code}`, '_blank')}
                            data-testid={`button-view-${qrCode.id}`}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8" data-testid="text-no-qr-codes">
                  <QrCode className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">{t('admin.qr.noCodesYet', {}, 'No QR codes generated yet')}</p>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* QR Code Display Dialog */}
      <Dialog open={showQRCodeDialog} onOpenChange={setShowQRCodeDialog}>
        <DialogContent className="max-w-md" data-testid="dialog-qr-display">
          <DialogHeader>
            <DialogTitle data-testid="text-qr-dialog-title">{t('admin.qr.generatedTitle', {}, 'QR Code Generated')}</DialogTitle>
            <DialogDescription data-testid="text-qr-dialog-description">
              {t('admin.qr.generatedDesc', {}, 'Your QR code has been generated successfully. You can download or copy the link.')}
            </DialogDescription>
          </DialogHeader>
          
          {generatedQRCode && (
            <div className="space-y-4">
              <div className="text-center">
                <img 
                  src={generatedQRCode.qrCodeDataUrl} 
                  alt="Generated QR Code" 
                  className="mx-auto border rounded-lg"
                  data-testid="img-generated-qr"
                />
              </div>
              
              <div className="text-sm text-muted-foreground text-center" data-testid="text-qr-url">
                {generatedQRCode.qrCodeUrl}
              </div>
              
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => copyQRCodeUrl(generatedQRCode.qrCodeUrl)}
                  data-testid="button-copy-qr-url"
                >
                  <Copy className="h-4 w-4 mr-2" />
                  {t('admin.buttons.copyUrl', {}, 'Copy URL')}
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => downloadQRCode(generatedQRCode.qrCodeDataUrl, generatedQRCode.qrCode.title)}
                  data-testid="button-download-qr"
                >
                  <Download className="h-4 w-4 mr-2" />
                  {t('common.buttons.download', {}, 'Download')}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Reports Tab */}
      {activeTab === "reports" && (
        <div className="space-y-6">
          {/* Real-time Connection Status */}
          <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border">
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                {connectionStatus === 'connected' ? (
                  <>
                    <Wifi className="h-4 w-4 text-green-500" data-testid="icon-connected" />
                    <span className="text-sm font-medium text-green-700 dark:text-green-400" data-testid="text-connection-status">
                      {t('websocket.status.connected', {}, 'Real-time updates active')}
                    </span>
                  </>
                ) : connectionStatus === 'connecting' ? (
                  <>
                    <RefreshCw className="h-4 w-4 text-yellow-500 animate-spin" data-testid="icon-connecting" />
                    <span className="text-sm font-medium text-yellow-700 dark:text-yellow-400" data-testid="text-connection-status">
                      {t('websocket.status.connecting', {}, 'Connecting to real-time updates...')}
                    </span>
                  </>
                ) : connectionStatus === 'error' ? (
                  <>
                    <AlertCircle className="h-4 w-4 text-red-500" data-testid="icon-error" />
                    <span className="text-sm font-medium text-red-700 dark:text-red-400" data-testid="text-connection-status">
                      {websocketError || t('websocket.status.error', {}, 'Connection error - using cached data')}
                    </span>
                  </>
                ) : (
                  <>
                    <WifiOff className="h-4 w-4 text-gray-500" data-testid="icon-disconnected" />
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400" data-testid="text-connection-status">
                      {t('websocket.status.offline', {}, 'Offline - using cached data')}
                    </span>
                  </>
                )}
              </div>
              {lastUpdated && (
                <span className="text-xs text-muted-foreground" data-testid="text-last-updated">
                  {t('websocket.lastUpdated', {}, 'Last updated: {time}').replace('{time}', new Date(lastUpdated).toLocaleTimeString())}
                </span>
              )}
            </div>
            <div className="flex items-center space-x-2">
              {connectionStatus === 'error' || connectionStatus === 'disconnected' ? (
                <Button
                  onClick={reconnect}
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  data-testid="button-reconnect"
                  disabled={isConnecting}
                >
                  <RefreshCw className={`h-3 w-3 mr-1 ${isConnecting ? 'animate-spin' : ''}`} />
                  {t('websocket.reconnect', {}, 'Reconnect')}
                </Button>
              ) : isRealtime ? (
                <Button
                  onClick={disconnect}
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  data-testid="button-disconnect"
                >
                  <WifiOff className="h-3 w-3 mr-1" />
                  {t('websocket.disconnect', {}, 'Disconnect')}
                </Button>
              ) : null}
            </div>
          </div>

          {/* Analytics Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {isLoadingMetrics ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <Skeleton className="h-4 w-16 mb-2" />
                    <Skeleton className="h-8 w-12 mb-1" />
                    <Skeleton className="h-3 w-20" />
                  </CardContent>
                </Card>
              ))
            ) : (
              <>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground" data-testid="text-total-campaigns">
                          {t('admin.reports.totalCampaigns', {}, 'Total Campaigns')}
                        </p>
                        <div className="text-2xl font-bold" data-testid="text-campaigns-count">
                          {currentMetrics?.totalCampaigns || 0}
                        </div>
                        <p className="text-xs text-green-600" data-testid="text-active-campaigns">
                          {currentMetrics?.activeCampaigns || 0} {t('admin.reports.activeCount', {}, 'active')}
                        </p>
                      </div>
                      <TrendingUp className="h-4 w-4 ml-auto text-primary" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground" data-testid="text-total-crew">
                          {t('admin.reports.totalCrewMembers', {}, 'Total Crew Members')}
                        </p>
                        <div className="text-2xl font-bold" data-testid="text-crew-count">
                          {currentMetrics?.totalCrewMembers || 0}
                        </div>
                        <p className="text-xs text-green-600" data-testid="text-active-crew">
                          {currentMetrics?.activeCrewMembers || 0} {t('admin.reports.activeCount', {}, 'active')}
                        </p>
                      </div>
                      <Users className="h-4 w-4 ml-auto text-primary" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground" data-testid="text-total-reviews">
                          {t('admin.reports.totalReviews', {}, 'Total Reviews')}
                        </p>
                        <div className="text-2xl font-bold" data-testid="text-reviews-count">
                          {currentMetrics?.totalReviews || 0}
                        </div>
                        <p className="text-xs text-blue-600" data-testid="text-avg-rating">
                          ⭐ {currentMetrics?.avgRating || 0} {t('admin.reports.avgRating', {}, 'avg rating')}
                        </p>
                      </div>
                      <FileText className="h-4 w-4 ml-auto text-primary" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground" data-testid="text-completion-rate">
                          {t('admin.reports.completionRate', {}, 'Completion Rate')}
                        </p>
                        <div className="text-2xl font-bold" data-testid="text-completion-percentage">
                          {currentMetrics?.avgCompletionRate || 0}%
                        </div>
                        <p className="text-xs text-orange-600" data-testid="text-pending-shipments">
                          {currentMetrics?.pendingShipments || 0} {t('admin.reports.pendingShipments', {}, 'pending shipments')}
                        </p>
                      </div>
                      <BarChart3 className="h-4 w-4 ml-auto text-primary" />
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </div>

          {/* Data Visualization Section */}
          <Card>
            <div className="p-6 border-b border-border">
              <h3 className="text-lg font-semibold flex items-center" data-testid="text-charts-title">
                <BarChart3 className="h-5 w-5 mr-2" />
                {t('reports.charts.title', {}, 'Data Visualization')}
              </h3>
              <p className="text-sm text-muted-foreground mt-1" data-testid="text-charts-description">
                {t('reports.charts.description', {}, 'Visual analytics and trends based on your selected filters')}
              </p>
            </div>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {/* User Growth Chart */}
                <UserGrowthChart
                  data={userGrowthData}
                  isLoading={userGrowthLoading}
                  error={userGrowthError?.message}
                  dateRange={reportsFilters.dateFrom && reportsFilters.dateTo ? {
                    startDate: reportsFilters.dateFrom,
                    endDate: reportsFilters.dateTo
                  } : undefined}
                  showCumulative={true}
                />

                {/* Campaign Status Chart */}
                <CampaignStatusChart
                  data={campaignStatusData}
                  isLoading={campaignStatusLoading}
                  error={campaignStatusError?.message}
                  total={currentMetrics?.totalCampaigns}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {/* Review Submissions Chart */}
                <ReviewSubmissionsChart
                  data={reviewSubmissionsData}
                  isLoading={reviewSubmissionsLoading}
                  error={reviewSubmissionsError?.message}
                  dateRange={reportsFilters.dateFrom && reportsFilters.dateTo ? {
                    startDate: reportsFilters.dateFrom,
                    endDate: reportsFilters.dateTo
                  } : undefined}
                  showAverageRating={true}
                />

                {/* Rating Distribution Chart */}
                <RatingDistributionChart
                  data={ratingDistributionData}
                  isLoading={ratingDistributionLoading}
                  error={ratingDistributionError?.message}
                  totalReviews={currentMetrics?.totalReviews}
                  averageRating={currentMetrics?.avgRating}
                />
              </div>

              <div className="grid grid-cols-1 gap-6">
                {/* Campaign Creation Chart - Full Width */}
                <CampaignCreationChart
                  data={campaignCreationData}
                  isLoading={campaignCreationLoading}
                  error={campaignCreationError?.message}
                  totalCampaigns={currentMetrics?.totalCampaigns}
                />
              </div>
            </CardContent>
          </Card>

          {/* Filtering Controls */}
          <Card>
            <div className="p-6 border-b border-border">
              <h3 className="text-lg font-semibold flex items-center" data-testid="text-filters-title">
                <Filter className="h-5 w-5 mr-2" />
                {t('admin.reports.reportFilters', {}, 'Report Filters')}
              </h3>
            </div>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="report-type">{t('admin.reports.reportType', {}, 'Report Type')}</Label>
                  <Select 
                    value={reportsFilters.reportType} 
                    onValueChange={(value: any) => setReportsFilters(prev => ({ ...prev, reportType: value }))}
                  >
                    <SelectTrigger data-testid="select-report-type">
                      <SelectValue placeholder={t('admin.placeholders.selectReportType', {}, 'Select report type')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="campaigns">{t('admin.reports.reportTypes.campaigns', {}, 'Campaign Summary')}</SelectItem>
                      <SelectItem value="crew">{t('admin.reports.reportTypes.crew', {}, 'Crew Performance')}</SelectItem>
                      <SelectItem value="reviews">{t('admin.reports.reportTypes.reviews', {}, 'Review & UGC Data')}</SelectItem>
                      <SelectItem value="shipping">{t('admin.reports.reportTypes.shipping', {}, 'Shipping & Logistics')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date-from">{t('admin.reports.fromDate', {}, 'From Date')}</Label>
                  <Input
                    id="date-from"
                    type="date"
                    value={reportsFilters.dateFrom}
                    onChange={(e) => setReportsFilters(prev => ({ ...prev, dateFrom: e.target.value }))}
                    data-testid="input-date-from"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date-to">{t('admin.reports.toDate', {}, 'To Date')}</Label>
                  <Input
                    id="date-to"
                    type="date"
                    value={reportsFilters.dateTo}
                    onChange={(e) => setReportsFilters(prev => ({ ...prev, dateTo: e.target.value }))}
                    data-testid="input-date-to"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">{t('admin.reports.statusFilter', {}, 'Status Filter')}</Label>
                  <Select 
                    value={reportsFilters.status} 
                    onValueChange={(value) => setReportsFilters(prev => ({ ...prev, status: value }))}
                  >
                    <SelectTrigger data-testid="select-status">
                      <SelectValue placeholder={t('admin.placeholders.allStatuses', {}, 'All statuses')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t('admin.reports.statuses.all', {}, 'All Statuses')}</SelectItem>
                      <SelectItem value="active">{t('admin.reports.statuses.active', {}, 'Active')}</SelectItem>
                      <SelectItem value="completed">{t('admin.reports.statuses.completed', {}, 'Completed')}</SelectItem>
                      <SelectItem value="pending">{t('admin.reports.statuses.pending', {}, 'Pending')}</SelectItem>
                      <SelectItem value="invited">{t('admin.reports.statuses.invited', {}, 'Invited')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Report Data and Download Section */}
          <Card>
            <div className="p-6 border-b border-border">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-semibold" data-testid="text-report-data-title">
                    {reportsFilters.reportType.charAt(0).toUpperCase() + reportsFilters.reportType.slice(1)} Report
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1" data-testid="text-report-description">
                    {reportsDataLoading ? t('common.loading', {}, 'Loading...') : `${reportsData.length} ${t('admin.reports.recordsFound', {}, 'records found')}`}
                  </p>
                </div>
                <div className="flex space-x-2">
                  <Button
                    onClick={downloadFullDatabaseCSV}
                    disabled={downloadingReport === 'full-database'}
                    variant="secondary"
                    data-testid="button-export-full-database"
                  >
                    {downloadingReport === 'full-database' ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4 mr-2" />
                    )}
                    전체 데이터 내보내기
                  </Button>
                  <Button
                    onClick={() => downloadCSVReport(reportsFilters.reportType)}
                    disabled={downloadingReport === reportsFilters.reportType || reportsDataLoading}
                    data-testid="button-download-csv"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    {downloadingReport === reportsFilters.reportType ? 'Downloading...' : 'Download CSV'}
                  </Button>
                </div>
              </div>
            </div>
            <CardContent className="p-6">
              {reportsDataLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex space-x-4">
                      <Skeleton className="h-4 flex-1" />
                      <Skeleton className="h-4 flex-1" />
                      <Skeleton className="h-4 flex-1" />
                      <Skeleton className="h-4 flex-1" />
                    </div>
                  ))}
                </div>
              ) : reportsData.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        {Object.keys(reportsData[0]).slice(0, 6).map((header) => (
                          <th key={header} className="text-left py-2 px-3 font-medium text-sm text-muted-foreground">
                            {header.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {reportsData.slice(0, 10).map((row: any, index: number) => (
                        <tr key={index} className="border-b border-border/50" data-testid={`row-report-${index}`}>
                          {Object.entries(row).slice(0, 6).map(([key, value], cellIndex) => (
                            <td key={cellIndex} className="py-2 px-3 text-sm" data-testid={`cell-${key}-${index}`}>
                              {value === null || value === undefined ? '-' : 
                               Array.isArray(value) ? value.join(', ') :
                               typeof value === 'object' ? JSON.stringify(value) :
                               value instanceof Date ? value.toLocaleDateString() :
                               String(value).length > 50 ? String(value).substring(0, 50) + '...' :
                               String(value)
                              }
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {reportsData.length > 10 && (
                    <div className="mt-4 text-sm text-muted-foreground text-center">
                      Showing first 10 records. Download CSV to see all {reportsData.length} records.
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h4 className="text-lg font-medium mb-2" data-testid="text-no-data">No Data Found</h4>
                  <p className="text-muted-foreground" data-testid="text-no-data-description">
                    No records match the current filters. Try adjusting your filter criteria.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Analytics Dashboard Tab */}
      {activeTab === "analytics-dashboard" && (
        <div className="space-y-6" data-testid="tab-content-analytics-dashboard">
          <AnalyticsDashboard />
        </div>
      )}

      {/* Admins Management Tab */}
      {activeTab === "admins" && (
        <div className="space-y-6">
          {/* Current Admins Section */}
          <Card>
            <div className="p-6 border-b border-border">
              <h2 className="text-xl font-semibold text-foreground flex items-center gap-2" data-testid="text-admins-title">
                <Shield className="h-5 w-5" />
                Current Administrators
              </h2>
            </div>
            <div className="p-6">
              {adminUsersLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center justify-between p-4 border border-border rounded-lg">
                      <div className="flex items-center space-x-4">
                        <Skeleton className="h-10 w-10 rounded-full" />
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      </div>
                      <Skeleton className="h-8 w-20" />
                    </div>
                  ))}
                </div>
              ) : adminUsers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground" data-testid="text-no-admins">
                  No administrators found
                </div>
              ) : (
                <div className="space-y-4">
                  {adminUsers.map((admin) => (
                    <div key={admin.id} className="flex items-center justify-between p-4 border border-border rounded-lg" data-testid={`card-admin-${admin.id}`}>
                      <div className="flex items-center space-x-4">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <Shield className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground" data-testid={`text-admin-name-${admin.id}`}>
                            {admin.firstName} {admin.lastName}
                          </p>
                          <p className="text-sm text-muted-foreground" data-testid={`text-admin-email-${admin.id}`}>
                            {admin.email}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRevokeAdmin(admin.id)}
                        disabled={revokeAdminMutation.isPending}
                        data-testid={`button-revoke-admin-${admin.id}`}
                      >
                        {revokeAdminMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <UserMinus className="h-4 w-4 mr-2" />
                            Revoke Admin
                          </>
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* Add New Admin Section */}
          <Card>
            <div className="p-6 border-b border-border">
              <h2 className="text-xl font-semibold text-foreground flex items-center gap-2" data-testid="text-add-admin-title">
                <UserPlus className="h-5 w-5" />
                Add New Administrator
              </h2>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                <div className="flex items-center space-x-4">
                  <div className="flex-1">
                    <Input
                      placeholder={t('admin.users.searchPlaceholder', {}, 'Search users by name or email...')}
                      value={userSearchQuery}
                      onChange={(e) => setUserSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleUserSearch()}
                      data-testid="input-user-search"
                    />
                  </div>
                  <Button
                    onClick={handleUserSearch}
                    disabled={searchingUsers || !userSearchQuery.trim()}
                    data-testid="button-search-users"
                  >
                    {searchingUsers ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Search className="h-4 w-4 mr-2" />
                        Search
                      </>
                    )}
                  </Button>
                </div>

                {/* Search Results */}
                {userSearchResults.length > 0 && (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    <h3 className="text-sm font-medium text-foreground" data-testid="text-search-results">
                      Search Results:
                    </h3>
                    {userSearchResults.map((user) => (
                      <div key={user.id} className="flex items-center justify-between p-3 border border-border rounded-lg" data-testid={`card-search-result-${user.id}`}>
                        <div className="flex items-center space-x-3">
                          <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                            <Users className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground text-sm" data-testid={`text-user-name-${user.id}`}>
                              {user.firstName} {user.lastName}
                            </p>
                            <p className="text-xs text-muted-foreground" data-testid={`text-user-email-${user.id}`}>
                              {user.email}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {user.isAdmin ? (
                            <Badge variant="secondary" data-testid={`badge-already-admin-${user.id}`}>
                              Already Admin
                            </Badge>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => handleGrantAdmin(user.id)}
                              disabled={grantAdminMutation.isPending}
                              data-testid={`button-grant-admin-${user.id}`}
                            >
                              {grantAdminMutation.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <>
                                  <UserPlus className="h-4 w-4 mr-2" />
                                  Grant Admin
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {userSearchQuery && userSearchResults.length === 0 && !searchingUsers && (
                  <div className="text-center py-8 text-muted-foreground" data-testid="text-no-search-results">
                    No users found matching "{userSearchQuery}"
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Product Creation/Editing Modal */}
      <Dialog open={showProductDialog} onOpenChange={setShowProductDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="modal-product-form">
          <DialogHeader>
            <DialogTitle>
              {editingProduct ? t('admin.product.editTitle', {}, 'Edit Product') : t('admin.product.createTitle', {}, 'Create New Product')}
            </DialogTitle>
            <DialogDescription>
              {editingProduct ? t('admin.product.editDescription', {}, 'Update the product information below.') : t('admin.product.createDescription', {}, 'Fill in the details to create a new product.')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="product-name">Product Name *</Label>
              <Input
                id="product-name"
                value={productForm.name}
                onChange={(e) => setProductForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder={t('admin.product.namePlaceholder', {}, 'Enter product name')}
                data-testid="input-product-name"
              />
            </div>
            
            <div>
              <Label htmlFor="product-brand">Brand *</Label>
              <Input
                id="product-brand"
                value={productForm.brandId}
                onChange={(e) => setProductForm(prev => ({ ...prev, brandId: e.target.value }))}
                placeholder={t('admin.product.brandPlaceholder', {}, 'Enter brand name')}
                data-testid="input-product-brand"
              />
            </div>

            <div>
              <Label htmlFor="product-category">Category *</Label>
              <Select
                value={productForm.category}
                onValueChange={(value) => setProductForm(prev => ({ ...prev, category: value }))}
              >
                <SelectTrigger data-testid="select-product-category">
                  <SelectValue placeholder={t('admin.product.categoryPlaceholder', {}, 'Select a category')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="skincare">{t('product.category.skincare', {}, 'Skincare')}</SelectItem>
                  <SelectItem value="makeup">{t('product.category.makeup', {}, 'Makeup')}</SelectItem>
                  <SelectItem value="haircare">{t('product.category.haircare', {}, 'Haircare')}</SelectItem>
                  <SelectItem value="bodycare">{t('product.category.bodycare', {}, 'Bodycare')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="product-description">Description</Label>
              <Textarea
                id="product-description"
                value={productForm.description}
                onChange={(e) => setProductForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder={t('admin.product.descriptionPlaceholder', {}, 'Enter product description')}
                rows={3}
                data-testid="textarea-product-description"
              />
            </div>

            <div>
              <Label htmlFor="product-image">Product Image *</Label>
              <SimpleImageUpload
                value={productForm.imageUrl}
                onChange={(imageUrl) => setProductForm(prev => ({ ...prev, imageUrl: imageUrl || "" }))}
                uploadType="products"
                maxFileSize={1024 * 1024} // 1MB for admin uploads
                required={true}
                data-testid="upload-product-image"
              />
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                onClick={() => setShowProductDialog(false)}
                variant="outline"
                className="flex-1"
                data-testid="button-cancel-product"
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
              <Button
                onClick={() => {
                  console.log('🚨 Create 버튼 클릭됨!');
                  console.log('🚨 버튼 disabled 상태:', createProductMutation.isPending || updateProductMutation.isPending);
                  console.log('🚨 productForm 상태:', productForm);
                  handleProductSubmit();
                }}
                disabled={createProductMutation.isPending || updateProductMutation.isPending}
                className="flex-1"
                data-testid="button-save-product"
              >
                {createProductMutation.isPending || updateProductMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {editingProduct ? t('admin.buttons.update', {}, 'Update') : t('admin.buttons.create', {}, 'Create')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Product Deletion Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="max-w-md" data-testid="modal-delete-product">
          <DialogHeader>
            <DialogTitle>Delete Product</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{deletingProduct?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 pt-4">
            <Button
              onClick={() => setShowDeleteDialog(false)}
              variant="outline"
              className="flex-1"
              data-testid="button-cancel-delete"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmDeleteProduct}
              disabled={deleteProductMutation.isPending}
              variant="destructive"
              className="flex-1"
              data-testid="button-confirm-delete"
            >
              {deleteProductMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Trash2 className="h-4 w-4 mr-2" />
              )}
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Brand Creation/Editing Modal */}
      <Dialog open={showBrandDialog} onOpenChange={setShowBrandDialog}>
        <DialogContent className="max-w-md" data-testid="modal-brand-form">
          <DialogHeader>
            <DialogTitle>
              {editingBrand ? t('admin.brand.editTitle', {}, 'Edit Brand') : t('admin.brand.createTitle', {}, 'Create New Brand')}
            </DialogTitle>
            <DialogDescription>
              {editingBrand ? t('admin.brand.editDescription', {}, 'Update the brand information below.') : t('admin.brand.createDescription', {}, 'Fill in the details to create a new brand.')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="brand-name">Brand Name *</Label>
              <Input
                id="brand-name"
                value={brandForm.name}
                onChange={(e) => setBrandForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder={t('admin.brand.namePlaceholder', {}, 'Enter brand name')}
                data-testid="input-brand-name"
              />
            </div>
            
            <div>
              <Label htmlFor="brand-description">Description</Label>
              <Textarea
                id="brand-description"
                value={brandForm.description}
                onChange={(e) => setBrandForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder={t('admin.brand.descriptionPlaceholder', {}, 'Enter brand description')}
                rows={3}
                data-testid="input-brand-description"
              />
            </div>

            <div>
              <Label htmlFor="brand-logo">Brand Logo <span className="text-sm text-muted-foreground font-normal">(선택사항)</span></Label>
              <SimpleImageUpload
                value={brandForm.logoUrl}
                onChange={(imageUrl) => setBrandForm(prev => ({ ...prev, logoUrl: imageUrl || "" }))}
                uploadType="brands"
                maxFileSize={1024 * 1024} // 1MB for brand logos
                required={false}
                data-testid="upload-brand-logo"
              />
            </div>

            <div>
              <Label htmlFor="brand-website">Website</Label>
              <Input
                id="brand-website"
                value={brandForm.website}
                onChange={(e) => setBrandForm(prev => ({ ...prev, website: e.target.value }))}
                placeholder={t('admin.brand.websitePlaceholder', {}, 'https://example.com')}
                data-testid="input-brand-website"
              />
            </div>

            <div>
              <Label htmlFor="brand-country">Country</Label>
              <Select
                value={brandForm.country}
                onValueChange={(value) => setBrandForm(prev => ({ ...prev, country: value }))}
              >
                <SelectTrigger data-testid="select-brand-country">
                  <SelectValue placeholder={t('admin.brand.countryPlaceholder', {}, 'Select a country')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="South Korea">South Korea</SelectItem>
                  <SelectItem value="Japan">Japan</SelectItem>
                  <SelectItem value="China">China</SelectItem>
                  <SelectItem value="United States">United States</SelectItem>
                  <SelectItem value="France">France</SelectItem>
                  <SelectItem value="Germany">Germany</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex gap-2 pt-4">
            <Button
              onClick={() => setShowBrandDialog(false)}
              variant="outline"
              className="flex-1"
              data-testid="button-cancel-brand"
            >
              Cancel
            </Button>
            <Button
              onClick={handleBrandSubmit}
              disabled={createBrandMutation.isPending || updateBrandMutation.isPending}
              className="flex-1"
              data-testid="button-save-brand"
            >
              {(createBrandMutation.isPending || updateBrandMutation.isPending) ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              {editingBrand ? "Update" : "Create"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Brand Deletion Confirmation Dialog */}
      <Dialog open={showBrandDeleteDialog} onOpenChange={setShowBrandDeleteDialog}>
        <DialogContent className="max-w-md" data-testid="modal-delete-brand">
          <DialogHeader>
            <DialogTitle>Delete Brand</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{deletingBrand?.name}"? This action cannot be undone and will remove all associated data.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 pt-4">
            <Button
              onClick={() => setShowBrandDeleteDialog(false)}
              variant="outline"
              className="flex-1"
              data-testid="button-cancel-brand-delete"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmDeleteBrand}
              disabled={deleteBrandMutation.isPending}
              variant="destructive"
              className="flex-1"
              data-testid="button-confirm-brand-delete"
            >
              {deleteBrandMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Trash2 className="h-4 w-4 mr-2" />
              )}
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* User Moderation Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="sm:max-w-[425px]" data-testid="modal-user-moderation">
          <DialogHeader>
            <DialogTitle>
              {moderationAction?.type === 'role' && (moderationAction.currentRole 
                ? 'Revoke Admin Access' 
                : 'Grant Admin Access'
              )}
              {moderationAction?.type === 'ban' && 'Ban User'}
              {moderationAction?.type === 'unban' && 'Unban User'}
              {moderationAction?.type === 'status' && 'Change Account Status'}
            </DialogTitle>
            <DialogDescription>
              {moderationAction?.type === 'role' && (moderationAction.currentRole 
                ? `Remove admin privileges from ${moderationAction.userName}? They will no longer have administrative access.`
                : `Grant admin privileges to ${moderationAction.userName}? They will have full administrative access.`
              )}
              {moderationAction?.type === 'ban' && 
                `Ban ${moderationAction.userName}? They will be immediately logged out and prevented from accessing the platform.`
              }
              {moderationAction?.type === 'unban' && 
                `Unban ${moderationAction.userName}? They will be able to access the platform again.`
              }
              {moderationAction?.type === 'status' && 
                `Change ${moderationAction.userName}'s account status to "${moderationAction.newStatus}"? This will affect their platform access.`
              }
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3 mt-6">
            <Button
              variant="outline"
              onClick={() => {
                setShowConfirmDialog(false);
                setModerationAction(null);
              }}
              data-testid="button-cancel-moderation"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmModerationAction}
              disabled={roleUpdateMutation.isPending || banUserMutation.isPending || unbanUserMutation.isPending || accountStatusMutation.isPending}
              variant={moderationAction?.type === 'ban' ? 'destructive' : 'default'}
              data-testid="button-confirm-moderation"
            >
              {(roleUpdateMutation.isPending || banUserMutation.isPending || unbanUserMutation.isPending || accountStatusMutation.isPending) && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              {moderationAction?.type === 'role' && (moderationAction.currentRole ? 'Revoke Admin' : 'Grant Admin')}
              {moderationAction?.type === 'ban' && 'Ban User'}
              {moderationAction?.type === 'unban' && 'Unban User'}
              {moderationAction?.type === 'status' && 'Change Status'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Campaign Invitation Dialog */}
      <Dialog open={showInvitationDialog} onOpenChange={setShowInvitationDialog}>
        <DialogContent className="max-w-md" data-testid="dialog-invitation-link">
          <DialogHeader>
            <DialogTitle>
              {t('admin.invitation.title', {}, 'Campaign Invitation Created')}
            </DialogTitle>
            <DialogDescription>
              {t('admin.invitation.description', {}, 'Share this link to invite users to the campaign')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedCampaignForInvitation && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-medium" data-testid="invitation-campaign-name">
                  {selectedCampaignForInvitation.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t('admin.invitation.expires', {}, 'Expires in 7 days')}
                </p>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="invitation-link">
                {t('admin.invitation.linkLabel', {}, 'Invitation Link')}
              </Label>
              <div className="flex gap-2">
                <Input
                  id="invitation-link"
                  value={generatedInvitationLink}
                  readOnly
                  className="text-sm"
                  data-testid="input-invitation-link"
                />
                <Button
                  size="sm"
                  onClick={handleCopyInvitationLink}
                  data-testid="button-copy-invitation-link"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* KPI Dashboard Tab */}
      {activeTab === "kpi" && (
        <div className="space-y-6" data-testid="tab-content-kpi">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">KPI 대시보드</h2>
              <p className="text-muted-foreground">핵심 성과 지표를 실시간으로 확인하고 분석하세요</p>
            </div>
            <Badge variant="outline" className="flex items-center space-x-1">
              <TrendingUp className="h-3 w-3" />
              <span>실시간 데이터</span>
            </Badge>
          </div>

          {/* KPI Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Crew Growth Trend Chart */}
            <CrewTrendChart
              data={(crewGrowthQuery.data as any)?.data}
              title={(crewGrowthQuery.data as any)?.title}
              description={(crewGrowthQuery.data as any)?.description}
              isLoading={crewGrowthQuery.isLoading}
              className="h-fit"
            />

            {/* Skin Type Distribution Chart */}
            <SkinTypeDistributionChart
              data={(skinTypeDistributionQuery.data as any)?.data}
              title={(skinTypeDistributionQuery.data as any)?.title}
              description={(skinTypeDistributionQuery.data as any)?.description}
              summary={(skinTypeDistributionQuery.data as any)?.summary}
              isLoading={skinTypeDistributionQuery.isLoading}
              className="h-fit"
            />
          </div>

          {/* Additional KPI Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">총 크루 수</p>
                  <p className="text-2xl font-bold text-primary">
                    {(skinTypeDistributionQuery.data as any)?.summary?.totalCrew || 0}
                  </p>
                </div>
                <Users className="h-6 w-6 text-primary" />
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">피부타입 등록율</p>
                  <p className="text-2xl font-bold text-green-600">
                    {(skinTypeDistributionQuery.data as any)?.summary?.completionRate || 0}%
                  </p>
                </div>
                <BarChart3 className="h-6 w-6 text-green-600" />
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">최근 30일 증가율</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {(crewGrowthQuery.data as any)?.data?.length > 30 ? '+12%' : 'N/A'}
                  </p>
                </div>
                <TrendingUp className="h-6 w-6 text-blue-600" />
              </div>
            </Card>
          </div>

          {/* Refresh Button */}
          <div className="flex justify-end">
            <Button
              variant="outline"
              onClick={() => {
                crewGrowthQuery.refetch();
                skinTypeDistributionQuery.refetch();
              }}
              disabled={crewGrowthQuery.isLoading || skinTypeDistributionQuery.isLoading}
              className="flex items-center space-x-2"
            >
              <RefreshCw className={`h-4 w-4 ${(crewGrowthQuery.isLoading || skinTypeDistributionQuery.isLoading) ? 'animate-spin' : ''}`} />
              <span>데이터 새로고침</span>
            </Button>
          </div>
        </div>
      )}

      {/* Metrics API Test Tab */}
      {activeTab === "metrics-test" && (
        <div className="space-y-6">
          <MetricsApiTest />
        </div>
      )}

      {/* Real-time Metrics Tab */}
      {activeTab === "realtime" && (
        <div className="space-y-6" data-testid="tab-content-realtime">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Real-time Metrics Dashboard</h2>
            <Badge variant="outline">
              Live Data
            </Badge>
          </div>
          
          {/* Real-time Metrics Cards */}
          <RealtimeMetricsDashboard />
          
          {/* Split Layout for Event Feed and Connection Status */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <RealtimeEventFeed />
            </div>
            <div className="lg:col-span-1">
              <WebSocketStatus />
            </div>
          </div>
        </div>
      )}

      {/* WebSocket Connection Test Tab */}
      {activeTab === "websocket-test" && (
        <div className="space-y-6" data-testid="tab-content-websocket-test">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">WebSocket Connection Test</h2>
            <Badge variant="outline">
              Development Tool
            </Badge>
          </div>
          
          <WebSocketConnectionTest />
        </div>
      )}

      {/* Campaign Invitation Manager Dialog */}
      <Dialog open={showInvitationManager} onOpenChange={setShowInvitationManager}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>AI Campaign Invitations</DialogTitle>
            <DialogDescription>
              Use AI-powered recommendations to invite the best crew members for this campaign
            </DialogDescription>
          </DialogHeader>
          {selectedCampaignForInvitationManager && (
            <CampaignInvitationManager
              campaignId={selectedCampaignForInvitationManager.id}
              campaignName={selectedCampaignForInvitationManager.name}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
