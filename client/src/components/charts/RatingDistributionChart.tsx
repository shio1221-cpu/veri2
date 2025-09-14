import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Star } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

interface RatingDistributionData {
  rating: number;
  count: number;
  percentage?: number;
}

interface RatingDistributionChartProps {
  data: RatingDistributionData[];
  isLoading?: boolean;
  error?: string;
  title?: string;
  totalReviews?: number;
  averageRating?: number;
}


export function RatingDistributionChart({ 
  data, 
  isLoading, 
  error, 
  title,
  totalReviews,
  averageRating
}: RatingDistributionChartProps) {
  const { t } = useTranslation();

  const chartConfig = {
    count: {
      label: t('charts.labels.reviewCount', {}, 'Review Count'),
      color: "hsl(25, 95%, 53%)", // Orange
    },
  };

  const chartTitle = title || t('charts.ratingDistribution.title', {}, 'Rating Distribution');
  const description = totalReviews && averageRating
    ? t('charts.ratingDistribution.stats', { 
        total: totalReviews, 
        average: averageRating.toFixed(1) 
      }, `${totalReviews} reviews • ${averageRating.toFixed(1)}⭐ average`)
    : t('charts.ratingDistribution.description', {}, 'Distribution of user ratings (1-5 stars)');

  if (isLoading) {
    return (
      <Card data-testid="rating-distribution-chart-loading">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="h-5 w-5" />
            <Skeleton className="h-6 w-36" />
          </CardTitle>
          <CardDescription>
            <Skeleton className="h-4 w-44" />
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card data-testid="rating-distribution-chart-error">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            {t('charts.error.title', {}, 'Chart Error')}
          </CardTitle>
          <CardDescription className="text-destructive">
            {error}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-[300px] text-muted-foreground">
            {t('charts.error.message', {}, 'Unable to load chart data')}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card data-testid="rating-distribution-chart-empty">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="h-5 w-5" />
            {chartTitle}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-[300px] text-muted-foreground">
            {t('charts.noData.message', {}, 'No rating data available')}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Ensure we have data for all 5 star ratings
  const fullRatingData = [1, 2, 3, 4, 5].map(rating => {
    const existing = data.find(d => d.rating === rating);
    return existing || { rating, count: 0, percentage: 0 };
  });

  // Calculate percentages if not provided
  const total = totalReviews || fullRatingData.reduce((sum, d) => sum + d.count, 0);
  const chartData = fullRatingData.map(item => ({
    ...item,
    percentage: item.percentage || (total > 0 ? Math.round((item.count / total) * 100) : 0)
  }));

  return (
    <Card data-testid="rating-distribution-chart">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Star className="h-5 w-5" />
          {chartTitle}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px]">
          <BarChart
            data={chartData}
            margin={{
              top: 20,
              right: 30,
              left: 20,
              bottom: 5,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="rating" 
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => `${value}⭐`}
            />
            <YAxis 
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <ChartTooltip 
              content={<ChartTooltipContent />}
              labelFormatter={(value) => `${value} ${t('charts.tooltips.stars', {}, 'Stars')}`}
              formatter={(value: number, name: string) => {
                const item = chartData.find(d => d.rating === parseInt(name));
                return [
                  `${value} ${t('charts.tooltips.reviews', {}, 'reviews')} (${item?.percentage || 0}%)`,
                  `${name} ${t('charts.tooltips.starReviews', {}, 'Star Reviews')}`
                ];
              }}
            />
            <Bar 
              dataKey="count" 
              fill="var(--color-count)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}