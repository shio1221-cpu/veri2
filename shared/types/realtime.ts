import { z } from "zod";

/**
 * Real-time metric event interface for VeriCrew events
 * Used for broadcasting live activity to admin dashboard
 */
export interface RealtimeMetricEvent {
  type: 'user_joined' | 'review_created' | 'helpful_vote' | 'campaign_applied' | 'metrics_update';
  timestamp: string;
  data: {
    userId?: string;
    userName?: string;
    reviewId?: string;
    campaignId?: string;
    campaignName?: string;
    productName?: string;
    rating?: number;
    // Aggregated metric data
    totalUsers?: number;
    totalReviews?: number;
    totalVotes?: number;
    activeCampaigns?: number;
    applicationCount?: number;
    // Event-specific data
    [key: string]: any;
  };
  description: string; // User-friendly description for display
}

/**
 * Dashboard metrics update for comprehensive real-time summary
 */
export interface DashboardMetricsUpdate {
  type: 'dashboard_summary_update';
  data: {
    totalUsers: number;
    totalReviews: number;
    totalVotes: number;
    activeCampaigns: number;
    recentActivity: RealtimeMetricEvent[];
    trends: {
      usersGrowth: number;
      reviewsGrowth: number;
      votesGrowth: number;
    };
  };
}

/**
 * Initial dashboard data sent on WebSocket connection
 */
export interface InitialDashboardData {
  type: 'initial_dashboard_data';
  data: {
    totalUsers: number;
    totalReviews: number;
    totalVotes: number;
    activeCampaigns: number;
    recentActivity: RealtimeMetricEvent[];
    trends: {
      usersGrowth: number;
      reviewsGrowth: number;
      votesGrowth: number;
    };
  };
}

/**
 * Zod schemas for validation
 */
export const realtimeMetricEventSchema = z.object({
  type: z.enum(['user_joined', 'review_created', 'helpful_vote', 'campaign_applied', 'metrics_update']),
  timestamp: z.string(),
  data: z.object({
    userId: z.string().optional(),
    userName: z.string().optional(),
    reviewId: z.string().optional(),
    campaignId: z.string().optional(),
    campaignName: z.string().optional(),
    productName: z.string().optional(),
    rating: z.number().optional(),
    totalUsers: z.number().optional(),
    totalReviews: z.number().optional(),
    totalVotes: z.number().optional(),
    activeCampaigns: z.number().optional(),
    applicationCount: z.number().optional(),
  }).catchall(z.any()),
  description: z.string(),
});

export const dashboardMetricsUpdateSchema = z.object({
  type: z.literal('dashboard_summary_update'),
  data: z.object({
    totalUsers: z.number(),
    totalReviews: z.number(),
    totalVotes: z.number(),
    activeCampaigns: z.number(),
    recentActivity: z.array(realtimeMetricEventSchema),
    trends: z.object({
      usersGrowth: z.number(),
      reviewsGrowth: z.number(),
      votesGrowth: z.number(),
    }),
  }),
});

/**
 * Type exports
 */
export type RealtimeMetricEventType = RealtimeMetricEvent['type'];
export type DashboardSummaryData = DashboardMetricsUpdate['data'];
export type InitialDashboardDataPayload = InitialDashboardData['data'];

/**
 * Event type mappings for UI display
 */
export const EVENT_TYPE_LABELS: Record<RealtimeMetricEventType, string> = {
  user_joined: 'User Joined',
  review_created: 'Review Created',
  helpful_vote: 'Helpful Vote',
  campaign_applied: 'Campaign Applied',
  metrics_update: 'Metrics Updated',
};

export const EVENT_TYPE_COLORS: Record<RealtimeMetricEventType, string> = {
  user_joined: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  review_created: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  helpful_vote: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  campaign_applied: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  metrics_update: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
};