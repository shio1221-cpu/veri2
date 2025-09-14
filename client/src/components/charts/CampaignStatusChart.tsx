import { PieChart, Pie, Cell } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, BarChart3 } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { useFormatters } from "@/lib/format";

interface CampaignStatusData {
  status: string;
  count: number;
  percentage?: number;
}

interface CampaignStatusChartProps {
  data: CampaignStatusData[];
  isLoading?: boolean;
  error?: string;
  title?: string;
  total?: number;
}


const COLORS = {
  active: "hsl(221, 83%, 53%)",
  completed: "hsl(142, 76%, 36%)",
  paused: "hsl(48, 96%, 53%)",
  draft: "hsl(215, 25%, 27%)",
  cancelled: "hsl(0, 84%, 60%)",
};

export function CampaignStatusChart({ 
  data, 
  isLoading, 
  error, 
  title,
  total
}: CampaignStatusChartProps) {
  const { t } = useTranslation();
  const { formatNumber, formatPercent } = useFormatters();

  const chartConfig = {
    active: {
      label: t('charts.campaignStatus.active', {}, 'Active'),
      color: "hsl(221, 83%, 53%)", // Blue
    },
    completed: {
      label: t('charts.campaignStatus.completed', {}, 'Completed'), 
      color: "hsl(142, 76%, 36%)", // Green
    },
    paused: {
      label: t('charts.campaignStatus.paused', {}, 'Paused'),
      color: "hsl(48, 96%, 53%)", // Yellow
    },
    draft: {
      label: t('charts.campaignStatus.draft', {}, 'Draft'),
      color: "hsl(215, 25%, 27%)", // Gray
    },
    cancelled: {
      label: t('charts.campaignStatus.cancelled', {}, 'Cancelled'),
      color: "hsl(0, 84%, 60%)", // Red
    },
  };

  const chartTitle = title || t('charts.campaignStatus.title', {}, 'Campaign Status Distribution');
  const description = total 
    ? t('charts.campaignStatus.totalCount', { total }, `Total: ${total} campaigns`)
    : t('charts.campaignStatus.description', {}, 'Current status breakdown of all campaigns');

  // Translate status labels
  const getStatusLabel = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
        return t('charts.campaignStatus.active', {}, 'Active');
      case 'completed':
        return t('charts.campaignStatus.completed', {}, 'Completed');
      case 'paused':
        return t('charts.campaignStatus.paused', {}, 'Paused');
      case 'draft':
        return t('charts.campaignStatus.draft', {}, 'Draft');
      case 'cancelled':
        return t('charts.campaignStatus.cancelled', {}, 'Cancelled');
      default:
        return status;
    }
  };

  if (isLoading) {
    return (
      <Card data-testid="campaign-status-chart-loading">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            <Skeleton className="h-6 w-40" />
          </CardTitle>
          <CardDescription>
            <Skeleton className="h-4 w-32" />
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[300px] w-full rounded-full" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card data-testid="campaign-status-chart-error">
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
      <Card data-testid="campaign-status-chart-empty">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            {chartTitle}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-[300px] text-muted-foreground">
            {t('charts.noData.message', {}, 'No campaign data available')}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Prepare data with colors and labels
  const chartData = data.map(item => ({
    ...item,
    label: getStatusLabel(item.status),
    fill: COLORS[item.status.toLowerCase() as keyof typeof COLORS] || COLORS.draft
  }));

  return (
    <Card data-testid="campaign-status-chart">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          {chartTitle}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px]">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ label, count, percentage }) => 
                `${label}: ${count} (${percentage || Math.round((count / (total || chartData.reduce((sum, d) => sum + d.count, 0))) * 100)}%)`
              }
              outerRadius={80}
              fill="#8884d8"
              dataKey="count"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
            <ChartTooltip 
              content={<ChartTooltipContent />}
              formatter={(value: number, name: string) => [
                `${value} ${t('charts.tooltips.campaigns', {}, 'campaigns')}`,
                name
              ]}
            />
            <ChartLegend 
              content={<ChartLegendContent />} 
              verticalAlign="bottom"
              height={36}
            />
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}