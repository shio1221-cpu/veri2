import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Calendar } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { useFormatters } from "@/lib/format";

interface CampaignCreationData {
  month: string;
  campaigns: number;
  year?: number;
}

interface CampaignCreationChartProps {
  data: CampaignCreationData[];
  isLoading?: boolean;
  error?: string;
  title?: string;
  yearRange?: { startYear: number; endYear: number };
  totalCampaigns?: number;
}


export function CampaignCreationChart({ 
  data, 
  isLoading, 
  error, 
  title,
  yearRange,
  totalCampaigns
}: CampaignCreationChartProps) {
  const { t } = useTranslation();
  const { formatNumber, locale } = useFormatters();

  const chartConfig = {
    campaigns: {
      label: t('charts.labels.campaignsCreated', {}, 'Campaigns Created'),
      color: "hsl(173, 58%, 39%)", // Teal
    },
  };

  const chartTitle = title || t('charts.campaignCreation.title', {}, 'Campaign Creation Trend');
  const description = yearRange 
    ? t('charts.campaignCreation.yearRange', { 
        startYear: yearRange.startYear, 
        endYear: yearRange.endYear 
      }, `${yearRange.startYear} - ${yearRange.endYear}`)
    : totalCampaigns
    ? t('charts.campaignCreation.total', { total: totalCampaigns }, `Total: ${totalCampaigns} campaigns`)
    : t('charts.campaignCreation.description', {}, 'Monthly campaign creation activity');

  // Localized month names formatting
  const formatMonthName = (month: string) => {
    const monthNumber = {
      'Jan': 0, 'Feb': 1, 'Mar': 2, 'Apr': 3,
      'May': 4, 'Jun': 5, 'Jul': 6, 'Aug': 7,
      'Sep': 8, 'Oct': 9, 'Nov': 10, 'Dec': 11
    }[month];
    
    if (monthNumber !== undefined) {
      const date = new Date(2024, monthNumber, 1);
      return new Intl.DateTimeFormat(locale, { month: 'short' }).format(date);
    }
    return month;
  };

  if (isLoading) {
    return (
      <Card data-testid="campaign-creation-chart-loading">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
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
      <Card data-testid="campaign-creation-chart-error">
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
      <Card data-testid="campaign-creation-chart-empty">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            {chartTitle}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-[300px] text-muted-foreground">
            {t('charts.noData.message', {}, 'No campaign data available for the selected period')}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="campaign-creation-chart">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          {chartTitle}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px]">
          <BarChart
            data={data}
            margin={{
              top: 20,
              right: 30,
              left: 20,
              bottom: 5,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="month" 
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => formatMonthName(value)}
            />
            <YAxis 
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <ChartTooltip 
              content={<ChartTooltipContent />}
              labelFormatter={(value) => {
                const item = data.find(d => d.month === value);
                return item?.year 
                  ? `${formatMonthName(value)} ${item.year}`
                  : formatMonthName(value);
              }}
              formatter={(value: number) => [
                `${formatNumber(value)} ${t('charts.tooltips.campaigns', {}, 'campaigns')}`,
                t('charts.tooltips.created', {}, 'Created')
              ]}
            />
            <Bar 
              dataKey="campaigns" 
              fill="var(--color-campaigns)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}