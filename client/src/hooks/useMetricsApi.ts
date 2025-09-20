import { useQuery } from '@tanstack/react-query';

// Types for comprehensive metrics API responses
export interface TimeSeriesMetricsResponse {
  data: Array<{
    date: string;
    userCount: number;
    reviewCount: number;
    voteCount: number;
    campaignCount: number;
    applicationCount: number;
  }>;
  summary: {
    totalUsers: number;
    totalReviews: number;
    totalVotes: number;
    totalCampaigns: number;
    dateRange: {
      startDate: string;
      endDate: string;
    };
  };
}

export interface UserTierDistributionResponse {
  data: Array<{
    tier: string;
    count: number;
    percentage: number;
  }>;
  total: number;
}

export interface TopReviewsResponse {
  data: Array<{
    reviewId: string;
    userId: string;
    userName: string;
    productName: string;
    helpfulVotes: number;
    rating: number;
    createdAt: string;
    reviewText: string;
  }>;
}

export interface InfluentialCrewResponse {
  data: Array<{
    userId: string;
    userName: string;
    tier: string;
    verryPoints: number;
    totalReviews: number;
    totalHelpfulVotes: number;
    averageRating: number;
    influenceScore: number;
  }>;
}

export interface CampaignPerformanceResponse {
  data: Array<{
    campaignId: string;
    campaignName: string;
    status: string;
    applicationsCount: number;
    reviewsCount: number;
    averageRating: number;
    completionRate: number;
  }>;
}

export interface DashboardSummaryResponse {
  totalUsers: number;
  totalReviews: number;
  totalVotes: number;
  activeCampaigns: number;
  pendingApplications: number;
  recentActivity: Array<{
    type: string;
    timestamp: string;
    description: string;
  }>;
  trends: {
    usersGrowth: number;
    reviewsGrowth: number;
    votesGrowth: number;
  };
}

// Comprehensive Metrics API Hooks for VeriCrew Admin Dashboard

/**
 * Time Series Metrics API - provides date-filtered aggregated data for dashboard charts
 * @param startDate - Start date in YYYY-MM-DD format
 * @param endDate - End date in YYYY-MM-DD format  
 * @param interval - Time interval: 'day', 'week', or 'month'
 */
export function useTimeSeriesMetrics(
  startDate: string, 
  endDate: string, 
  interval: 'day' | 'week' | 'month' = 'day'
) {
  const params = new URLSearchParams({
    startDate,
    endDate,
    interval
  });
  
  return useQuery<TimeSeriesMetricsResponse>({
    queryKey: ['/api/admin/metrics/timeseries', startDate, endDate, interval],
    queryFn: async () => {
      const res = await fetch(`/api/admin/metrics/timeseries?${params}`, {
        credentials: 'include'
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`HTTP ${res.status}: ${text}`);
      }
      return res.json();
    },
    enabled: !!startDate && !!endDate && startDate < endDate,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
  });
}

/**
 * User Tier Distribution API - shows distribution of users across Bronze/Silver/Gold/Diamond tiers
 */
export function useUserTierDistribution() {
  return useQuery<UserTierDistributionResponse>({
    queryKey: ['/api/admin/metrics/user-tiers'],
    staleTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
  });
}

/**
 * Top Reviews API - most helpful reviews for credibility metrics
 * @param limit - Number of top reviews to fetch (1-100)
 */
export function useTopReviews(limit: number = 10) {
  return useQuery<TopReviewsResponse>({
    queryKey: ['/api/admin/metrics/top-reviews', limit],
    queryFn: async () => {
      const res = await fetch(`/api/admin/metrics/top-reviews?limit=${limit}`, {
        credentials: 'include'
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`HTTP ${res.status}: ${text}`);
      }
      return res.json();
    },
    enabled: limit > 0 && limit <= 100,
    staleTime: 15 * 60 * 1000, // 15 minutes
    retry: 2,
  });
}

/**
 * Influential Crew API - top most influential users based on various metrics
 * @param limit - Number of influential crew members to fetch (1-100)
 */
export function useInfluentialCrew(limit: number = 10) {
  return useQuery<InfluentialCrewResponse>({
    queryKey: ['/api/admin/metrics/influential-crew', limit],
    queryFn: async () => {
      const res = await fetch(`/api/admin/metrics/influential-crew?limit=${limit}`, {
        credentials: 'include'
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`HTTP ${res.status}: ${text}`);
      }
      return res.json();
    },
    enabled: limit > 0 && limit <= 100,
    staleTime: 15 * 60 * 1000, // 15 minutes
    retry: 2,
  });
}

/**
 * Campaign Performance API - performance metrics for campaigns with optional date filtering
 * @param startDate - Optional start date in YYYY-MM-DD format
 * @param endDate - Optional end date in YYYY-MM-DD format
 */
export function useCampaignPerformance(startDate?: string, endDate?: string) {
  const queryKey = ['/api/admin/metrics/campaign-performance'];
  if (startDate && endDate) {
    queryKey.push(startDate, endDate);
  }

  return useQuery<CampaignPerformanceResponse>({
    queryKey,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      
      const url = `/api/admin/metrics/campaign-performance${
        params.toString() ? `?${params}` : ''
      }`;
      
      const res = await fetch(url, {
        credentials: 'include'
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`HTTP ${res.status}: ${text}`);
      }
      return res.json();
    },
    enabled: !startDate || !endDate || startDate < endDate,
    staleTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
  });
}

/**
 * Dashboard Summary API - real-time summary statistics for admin dashboard
 * Automatically refreshes every 30 seconds for real-time updates
 */
export function useDashboardSummary() {
  return useQuery<DashboardSummaryResponse>({
    queryKey: ['/api/admin/metrics/dashboard-summary'],
    refetchInterval: 30000, // 30 seconds for real-time updates
    staleTime: 30000, // 30 seconds
    retry: 3,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
  });
}

// Combined hook for dashboard overview that fetches multiple metrics at once
export function useDashboardOverview(
  startDate: string,
  endDate: string,
  interval: 'day' | 'week' | 'month' = 'day'
) {
  const timeSeriesQuery = useTimeSeriesMetrics(startDate, endDate, interval);
  const tierDistributionQuery = useUserTierDistribution();
  const dashboardSummaryQuery = useDashboardSummary();
  const topReviewsQuery = useTopReviews(5);
  const influentialCrewQuery = useInfluentialCrew(5);

  return {
    timeSeries: timeSeriesQuery,
    tierDistribution: tierDistributionQuery,
    summary: dashboardSummaryQuery,
    topReviews: topReviewsQuery,
    influentialCrew: influentialCrewQuery,
    isLoading: 
      timeSeriesQuery.isLoading ||
      tierDistributionQuery.isLoading ||
      dashboardSummaryQuery.isLoading ||
      topReviewsQuery.isLoading ||
      influentialCrewQuery.isLoading,
    error: 
      timeSeriesQuery.error ||
      tierDistributionQuery.error ||
      dashboardSummaryQuery.error ||
      topReviewsQuery.error ||
      influentialCrewQuery.error,
  };
}