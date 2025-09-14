/**
 * Mock chart data for development and testing
 * VeriCrew 관리자 대시보드용 예제 데이터
 */

// Time series data for user growth trends
export const mockTimeSeriesData = [
  { date: '2024-01-01', userCount: 12, reviewCount: 8, voteCount: 15, verryPoints: 120 },
  { date: '2024-01-02', userCount: 15, reviewCount: 12, voteCount: 22, verryPoints: 180 },
  { date: '2024-01-03', userCount: 18, reviewCount: 15, voteCount: 28, verryPoints: 240 },
  { date: '2024-01-04', userCount: 22, reviewCount: 18, voteCount: 35, verryPoints: 320 },
  { date: '2024-01-05', userCount: 25, reviewCount: 22, voteCount: 42, verryPoints: 410 },
  { date: '2024-01-06', userCount: 28, reviewCount: 25, voteCount: 48, verryPoints: 495 },
  { date: '2024-01-07', userCount: 32, reviewCount: 28, voteCount: 55, verryPoints: 580 },
  { date: '2024-01-08', userCount: 35, reviewCount: 32, voteCount: 62, verryPoints: 670 },
  { date: '2024-01-09', userCount: 38, reviewCount: 35, voteCount: 68, verryPoints: 760 },
  { date: '2024-01-10', userCount: 42, reviewCount: 38, voteCount: 75, verryPoints: 850 },
];

// Extended time series with more data points
export const mockExtendedTimeSeriesData = Array.from({ length: 30 }, (_, i) => {
  const date = new Date('2024-01-01');
  date.setDate(date.getDate() + i);
  
  const baseUsers = 10 + i * 2;
  const variance = Math.random() * 5 - 2.5; // Random variance
  
  return {
    date: date.toISOString().split('T')[0],
    userCount: Math.max(0, Math.round(baseUsers + variance)),
    reviewCount: Math.max(0, Math.round((baseUsers + variance) * 0.7)),
    voteCount: Math.max(0, Math.round((baseUsers + variance) * 1.2)),
    verryPoints: Math.max(0, Math.round((baseUsers + variance) * 15)),
  };
});

// User tier distribution data
export const mockTierDistribution = [
  { name: 'Bronze', value: 450, color: '#cd7f32', percentage: 60.8 },
  { name: 'Silver', value: 180, color: '#c0c0c0', percentage: 24.3 },
  { name: 'Gold', value: 90, color: '#ffd700', percentage: 12.2 },
  { name: 'Platinum', value: 15, color: '#e5e4e2', percentage: 2.0 },
  { name: 'Diamond', value: 5, color: '#b9f2ff', percentage: 0.7 },
];

// Campaign status distribution
export const mockCampaignStatusData = [
  { status: 'active', count: 25, percentage: 35.7 },
  { status: 'completed', count: 20, percentage: 28.6 },
  { status: 'draft', count: 15, percentage: 21.4 },
  { status: 'paused', count: 8, percentage: 11.4 },
  { status: 'cancelled', count: 2, percentage: 2.9 },
];

// Top reviewers performance data
export const mockTopReviewers = [
  { name: 'User A', helpfulVotes: 156, reviews: 12, verryPoints: 1560, tier: 'Gold' },
  { name: 'User B', helpfulVotes: 142, reviews: 18, verryPoints: 1420, tier: 'Gold' },
  { name: 'User C', helpfulVotes: 138, reviews: 15, verryPoints: 1380, tier: 'Silver' },
  { name: 'User D', helpfulVotes: 125, reviews: 20, verryPoints: 1250, tier: 'Silver' },
  { name: 'User E', helpfulVotes: 118, reviews: 14, verryPoints: 1180, tier: 'Silver' },
  { name: 'User F', helpfulVotes: 102, reviews: 16, verryPoints: 1020, tier: 'Bronze' },
  { name: 'User G', helpfulVotes: 95, reviews: 13, verryPoints: 950, tier: 'Bronze' },
  { name: 'User H', helpfulVotes: 88, reviews: 11, verryPoints: 880, tier: 'Bronze' },
];

// Rating distribution data (1-5 stars)
export const mockRatingDistribution = [
  { rating: 1, count: 8, percentage: 3.2 },
  { rating: 2, count: 12, percentage: 4.8 },
  { rating: 3, count: 35, percentage: 14.0 },
  { rating: 4, count: 95, percentage: 38.0 },
  { rating: 5, count: 100, percentage: 40.0 },
];

// Brand performance data
export const mockBrandPerformance = [
  { name: 'Brand A', campaigns: 8, reviews: 145, avgRating: 4.5, revenue: 2500000 },
  { name: 'Brand B', campaigns: 12, reviews: 220, avgRating: 4.3, revenue: 3200000 },
  { name: 'Brand C', campaigns: 6, reviews: 98, avgRating: 4.7, revenue: 1800000 },
  { name: 'Brand D', campaigns: 15, reviews: 310, avgRating: 4.1, revenue: 4100000 },
  { name: 'Brand E', campaigns: 9, reviews: 175, avgRating: 4.4, revenue: 2900000 },
  { name: 'Brand F', campaigns: 5, reviews: 82, avgRating: 4.6, revenue: 1600000 },
];

// Product category performance
export const mockCategoryPerformance = [
  { category: 'Skincare', products: 45, reviews: 520, avgRating: 4.4 },
  { category: 'Makeup', products: 38, reviews: 430, avgRating: 4.2 },
  { category: 'Haircare', products: 25, reviews: 280, avgRating: 4.3 },
  { category: 'Bodycare', products: 20, reviews: 195, avgRating: 4.5 },
  { category: 'Fragrance', products: 15, reviews: 120, avgRating: 4.1 },
  { category: 'Supplements', products: 12, reviews: 85, avgRating: 4.0 },
];

// Monthly revenue trend
export const mockRevenueData = [
  { month: '2024-01', revenue: 1200000, campaigns: 8, conversions: 245 },
  { month: '2024-02', revenue: 1450000, campaigns: 10, conversions: 290 },
  { month: '2024-03', revenue: 1680000, campaigns: 12, conversions: 335 },
  { month: '2024-04', revenue: 1520000, campaigns: 11, conversions: 305 },
  { month: '2024-05', revenue: 1890000, campaigns: 15, conversions: 378 },
  { month: '2024-06', revenue: 2100000, campaigns: 16, conversions: 420 },
  { month: '2024-07', revenue: 2250000, campaigns: 18, conversions: 450 },
  { month: '2024-08', revenue: 2380000, campaigns: 19, conversions: 476 },
];

// Geographic distribution data
export const mockGeographicData = [
  { region: 'Seoul', users: 1250, reviews: 2100, campaigns: 45 },
  { region: 'Busan', users: 680, reviews: 1150, campaigns: 25 },
  { region: 'Incheon', users: 520, reviews: 880, campaigns: 20 },
  { region: 'Daegu', users: 480, reviews: 810, campaigns: 18 },
  { region: 'Daejeon', users: 350, reviews: 590, campaigns: 15 },
  { region: 'Gwangju', users: 290, reviews: 490, campaigns: 12 },
  { region: 'Other', users: 1100, reviews: 1850, campaigns: 35 },
];

// Age group distribution
export const mockAgeGroupData = [
  { ageGroup: '18-24', users: 890, percentage: 24.7 },
  { ageGroup: '25-29', users: 1250, percentage: 34.7 },
  { ageGroup: '30-34', users: 750, percentage: 20.8 },
  { ageGroup: '35-39', users: 420, percentage: 11.7 },
  { ageGroup: '40-44', users: 210, percentage: 5.8 },
  { ageGroup: '45+', users: 80, percentage: 2.3 },
];

// Verry points distribution
export const mockVerryPointsDistribution = [
  { range: '0-99', users: 450, percentage: 30.0 },
  { range: '100-299', users: 380, percentage: 25.3 },
  { range: '300-599', users: 320, percentage: 21.3 },
  { range: '600-999', users: 210, percentage: 14.0 },
  { range: '1000-1999', users: 105, percentage: 7.0 },
  { range: '2000+', users: 35, percentage: 2.4 },
];

// Campaign creation trend
export const mockCampaignCreationData = [
  { date: '2024-01', campaigns: 8, premium: 2 },
  { date: '2024-02', campaigns: 10, premium: 3 },
  { date: '2024-03', campaigns: 12, premium: 4 },
  { date: '2024-04', campaigns: 11, premium: 3 },
  { date: '2024-05', campaigns: 15, premium: 5 },
  { date: '2024-06', campaigns: 16, premium: 6 },
  { date: '2024-07', campaigns: 18, premium: 7 },
  { date: '2024-08', campaigns: 19, premium: 8 },
];

// Review submission timeline
export const mockReviewSubmissionData = [
  { date: '2024-08-01', submissions: 25, averageRating: 4.2 },
  { date: '2024-08-02', submissions: 32, averageRating: 4.3 },
  { date: '2024-08-03', submissions: 28, averageRating: 4.1 },
  { date: '2024-08-04', submissions: 35, averageRating: 4.5 },
  { date: '2024-08-05', submissions: 42, averageRating: 4.4 },
  { date: '2024-08-06', submissions: 38, averageRating: 4.3 },
  { date: '2024-08-07', submissions: 45, averageRating: 4.6 },
  { date: '2024-08-08', submissions: 40, averageRating: 4.2 },
  { date: '2024-08-09', submissions: 48, averageRating: 4.4 },
  { date: '2024-08-10', submissions: 52, averageRating: 4.5 },
];

// Helper functions for generating additional mock data
export function generateRandomTimeSeriesData(
  days: number = 30,
  baseValue: number = 100,
  variance: number = 20
) {
  return Array.from({ length: days }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (days - i - 1));
    
    const randomVariance = (Math.random() - 0.5) * variance;
    const value = Math.max(0, Math.round(baseValue + randomVariance + (i * 2)));
    
    return {
      date: date.toISOString().split('T')[0],
      value,
      cumulative: value * (i + 1),
    };
  });
}

export function generateRandomPieData(
  categories: string[],
  totalValue: number = 1000
) {
  const values = categories.map(() => Math.random());
  const sum = values.reduce((a, b) => a + b, 0);
  
  return categories.map((category, index) => ({
    name: category,
    value: Math.round((values[index] / sum) * totalValue),
    percentage: Math.round((values[index] / sum) * 100),
  }));
}

export function generateRandomBarData(
  categories: string[],
  metrics: string[],
  maxValue: number = 100
) {
  return categories.map(category => {
    const data: any = { name: category };
    metrics.forEach(metric => {
      data[metric] = Math.round(Math.random() * maxValue);
    });
    return data;
  });
}