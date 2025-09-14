import { LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, TrendingUp } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

interface UserGrowthData {
  date: string;
  users: number;
  cumulative?: number;
}

interface UserGrowthChartProps {
  data: UserGrowthData[];
  isLoading?: boolean;
  error?: string;
  title?: string;
  dateRange?: { startDate: string; endDate: string };
  showCumulative?: boolean;
}


export function UserGrowthChart({ 
  data, 
  isLoading, 
  error, 
  title, 
  dateRange,
  showCumulative = false
}: UserGrowthChartProps) {
  const { t } = useTranslation();

  const chartConfig = {
    users: {
      label: t('charts.labels.dailySignups', {}, 'Daily Signups'),
      color: "hsl(var(--primary))",
    },
    cumulative: {
      label: t('charts.labels.totalUsers', {}, 'Total Users'),
      color: "hsl(var(--secondary))",
    },
  };

  const chartTitle = title || t('charts.userGrowth.title', {}, 'User Growth Trend');
  const description = dateRange 
    ? t('charts.userGrowth.dateRange', { 
        startDate: dateRange.startDate, 
        endDate: dateRange.endDate 
      }, `${dateRange.startDate} - ${dateRange.endDate}`)
    : t('charts.userGrowth.description', {}, 'Daily user registration trends');

  if (isLoading) {
    return (
      <Card data-testid="user-growth-chart-loading">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            <Skeleton className="h-6 w-32" />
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
      <Card data-testid="user-growth-chart-error">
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
      <Card data-testid="user-growth-chart-empty">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            {chartTitle}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-[300px] text-muted-foreground">
            {t('charts.noData.message', {}, 'No data available for the selected period')}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="user-growth-chart">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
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
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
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
            />
            <Line
              type="monotone"
              dataKey="users"
              stroke="var(--color-users)"
              strokeWidth={2}
              dot={{ fill: "var(--color-users)", strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6 }}
            />
            {showCumulative && (
              <Line
                type="monotone"
                dataKey="cumulative"
                stroke="var(--color-cumulative)"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ fill: "var(--color-cumulative)", strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6 }}
              />
            )}
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}