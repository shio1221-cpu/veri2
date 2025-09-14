import { 
  UserGrowthChart, 
  CampaignStatusChart, 
  ReviewSubmissionsChart, 
  RatingDistributionChart, 
  CampaignCreationChart 
} from './charts';

// Sample data for testing charts
const userGrowthData = [
  { date: '2024-01-01', users: 15, cumulative: 100 },
  { date: '2024-01-02', users: 23, cumulative: 123 },
  { date: '2024-01-03', users: 18, cumulative: 141 },
  { date: '2024-01-04', users: 31, cumulative: 172 },
  { date: '2024-01-05', users: 27, cumulative: 199 },
  { date: '2024-01-06', users: 19, cumulative: 218 },
  { date: '2024-01-07', users: 25, cumulative: 243 },
];

const campaignStatusData = [
  { status: 'active', count: 12, percentage: 40 },
  { status: 'completed', count: 8, percentage: 27 },
  { status: 'paused', count: 5, percentage: 17 },
  { status: 'draft', count: 3, percentage: 10 },
  { status: 'cancelled', count: 2, percentage: 6 },
];

const reviewSubmissionsData = [
  { date: '2024-01-01', submissions: 5, averageRating: 4.2 },
  { date: '2024-01-02', submissions: 8, averageRating: 4.1 },
  { date: '2024-01-03', submissions: 12, averageRating: 4.3 },
  { date: '2024-01-04', submissions: 15, averageRating: 4.0 },
  { date: '2024-01-05', submissions: 18, averageRating: 4.4 },
  { date: '2024-01-06', submissions: 22, averageRating: 4.2 },
  { date: '2024-01-07', submissions: 20, averageRating: 4.5 },
];

const ratingDistributionData = [
  { rating: 1, count: 2, percentage: 4 },
  { rating: 2, count: 3, percentage: 6 },
  { rating: 3, count: 8, percentage: 16 },
  { rating: 4, count: 15, percentage: 30 },
  { rating: 5, count: 22, percentage: 44 },
];

const campaignCreationData = [
  { month: 'Jan', campaigns: 3, year: 2024 },
  { month: 'Feb', campaigns: 5, year: 2024 },
  { month: 'Mar', campaigns: 8, year: 2024 },
  { month: 'Apr', campaigns: 6, year: 2024 },
  { month: 'May', campaigns: 9, year: 2024 },
  { month: 'Jun', campaigns: 7, year: 2024 },
];

export default function ChartsTestPage() {
  return (
    <div className="container mx-auto p-6 space-y-8" data-testid="charts-test-page">
      <h1 className="text-3xl font-bold mb-8">Chart Components Test</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <UserGrowthChart 
          data={userGrowthData}
          dateRange={{ startDate: '2024-01-01', endDate: '2024-01-07' }}
          showCumulative={true}
        />
        
        <CampaignStatusChart 
          data={campaignStatusData}
          total={30}
        />
        
        <ReviewSubmissionsChart 
          data={reviewSubmissionsData}
          dateRange={{ startDate: '2024-01-01', endDate: '2024-01-07' }}
          showAverageRating={true}
        />
        
        <RatingDistributionChart 
          data={ratingDistributionData}
          totalReviews={50}
          averageRating={4.2}
        />
        
        <div className="lg:col-span-2">
          <CampaignCreationChart 
            data={campaignCreationData}
            yearRange={{ startYear: 2024, endYear: 2024 }}
            totalCampaigns={38}
          />
        </div>
      </div>

      {/* Test loading states */}
      <div className="mt-12">
        <h2 className="text-2xl font-bold mb-4">Loading States</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <UserGrowthChart 
            data={[]}
            isLoading={true}
          />
          
          <CampaignStatusChart 
            data={[]}
            isLoading={true}
          />
        </div>
      </div>

      {/* Test error states */}
      <div className="mt-8">
        <h2 className="text-2xl font-bold mb-4">Error States</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <ReviewSubmissionsChart 
            data={[]}
            error="Failed to fetch review data"
          />
          
          <RatingDistributionChart 
            data={[]}
            error="Unable to load rating statistics"
          />
        </div>
      </div>

      {/* Test empty states */}
      <div className="mt-8">
        <h2 className="text-2xl font-bold mb-4">Empty States</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <UserGrowthChart 
            data={[]}
          />
          
          <CampaignCreationChart 
            data={[]}
          />
        </div>
      </div>
    </div>
  );
}