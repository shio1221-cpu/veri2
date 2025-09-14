import { LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, FileText } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

interface ReviewSubmissionData {
  date: string;
  submissions: number;
  averageRating?: number;
}

interface ReviewSubmissionsChartProps {
  data: ReviewSubmissionData[];
  isLoading?: boolean;
  error?: string;
  title?: string;
  dateRange?: { startDate: string; endDate: string };
  showAverageRating?: boolean;
}


export function ReviewSubmissionsChart({ 
  data, 
  isLoading, 
  error, 
  title, 
  dateRange,
  showAverageRating = false
}: ReviewSubmissionsChartProps) {
  const { t } = useTranslation();

  const chartConfig = {
    submissions: {
      label: t('charts.labels.reviewSubmissions', {}, 'Review Submissions'),
      color: "hsl(262, 83%, 58%)", // Purple
    },
    averageRating: {
      label: t('charts.labels.averageRating', {}, 'Average Rating'),
      color: "hsl(47, 100%, 60%)", // Gold
    },
  };

  const chartTitle = title || t('charts.reviewSubmissions.title', {}, 'Review Submissions Trend');
  const description = dateRange 
    ? t('charts.reviewSubmissions.dateRange', { 
        startDate: dateRange.startDate, 
        endDate: dateRange.endDate 
      }, `${dateRange.startDate} - ${dateRange.endDate}`)
    : t('charts.reviewSubmissions.description', {}, 'Daily review submission activity');

  if (isLoading) {
    return (
      <Card data-testid="review-submissions-chart-loading">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            <Skeleton className="h-6 w-40" />
          </CardTitle>
          <CardDescription>
            <Skeleton className="h-4 w-48" />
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
      <Card data-testid="review-submissions-chart-error">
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
      <Card data-testid="review-submissions-chart-empty">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {chartTitle}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-[300px] text-muted-foreground">
            {t('charts.noData.message', {}, 'No review data available for the selected period')}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="review-submissions-chart">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          {chartTitle}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px]">
          <LineChart
            data={data}
            margin={{
              top: 5,
              right: 30,
              left: 20,
              bottom: 5,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="date" 
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis 
              yAxisId="submissions"
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            {showAverageRating && (
              <YAxis 
                yAxisId="rating"
                orientation="right"
                tick={{ fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                domain={[0, 5]}
              />
            )}
            <ChartTooltip 
              content={<ChartTooltipContent />}
              labelFormatter={(value) => {
                const date = new Date(value);
                return date.toLocaleDateString('ko-KR', {
                  year: 'numeric',
                  month: 'short', 
                  day: 'numeric'
                });
              }}
              formatter={(value: number, name: string) => {
                if (name === 'averageRating') {
                  return [`${value?.toFixed(1)} ⭐`, t('charts.labels.averageRating', {}, 'Average Rating')];
                }
                return [`${value} ${t('charts.tooltips.reviews', {}, 'reviews')}`, t('charts.tooltips.submissions', {}, 'Submissions')];
              }}
            />
            <Line
              yAxisId="submissions"
              type="monotone"
              dataKey="submissions"
              stroke="var(--color-submissions)"
              strokeWidth={3}
              dot={{ fill: "var(--color-submissions)", strokeWidth: 2, r: 5 }}
              activeDot={{ r: 7 }}
            />
            {showAverageRating && (
              <Line
                yAxisId="rating"
                type="monotone"
                dataKey="averageRating"
                stroke="var(--color-averageRating)"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ fill: "var(--color-averageRating)", strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6 }}
              />
            )}
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}