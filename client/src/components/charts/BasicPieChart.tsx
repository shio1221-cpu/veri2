import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, PieChart as PieChartIcon } from "lucide-react";
import { useFormatters } from "@/lib/format";

interface PieDataPoint {
  name: string;
  value: number;
  color?: string;
}

interface BasicPieChartProps {
  data: PieDataPoint[];
  title?: string;
  description?: string;
  height?: number;
  isLoading?: boolean;
  error?: string;
  className?: string;
  colors?: string[];
  showLabels?: boolean;
  showLegend?: boolean;
}

const DEFAULT_COLORS = [
  "hsl(221, 83%, 53%)", // Blue
  "hsl(142, 76%, 36%)", // Green
  "hsl(48, 96%, 53%)", // Yellow
  "hsl(0, 84%, 60%)", // Red
  "hsl(262, 83%, 58%)", // Purple
  "hsl(25, 95%, 53%)", // Orange
  "hsl(197, 71%, 73%)", // Light Blue
  "hsl(315, 70%, 65%)", // Pink
];

export function BasicPieChart({ 
  data, 
  title = "Pie Chart", 
  description,
  height = 300,
  isLoading = false,
  error,
  className = "",
  colors = DEFAULT_COLORS,
  showLabels = true,
  showLegend = true
}: BasicPieChartProps) {
  const { formatNumber, formatPercent } = useFormatters();
  
  // Create chart config from data
  const chartConfig = data.reduce((config, item, index) => {
    const color = item.color || colors[index % colors.length];
    config[item.name] = {
      label: item.name,
      color: color,
    };
    return config;
  }, {} as Record<string, { label: string; color: string }>);

  if (isLoading) {
    return (
      <Card className={className} data-testid="basic-pie-chart-loading">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PieChartIcon className="h-5 w-5" />
            <Skeleton className="h-6 w-32" />
          </CardTitle>
          {description && (
            <CardDescription>
              <Skeleton className="h-4 w-48" />
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <Skeleton className={`w-full rounded-full`} style={{ height: `${height}px` }} />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={className} data-testid="basic-pie-chart-error">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            Chart Error
          </CardTitle>
          <CardDescription className="text-destructive">
            {error}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center text-muted-foreground" style={{ height: `${height}px` }}>
            Unable to load chart data
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card className={className} data-testid="basic-pie-chart-empty">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PieChartIcon className="h-5 w-5" />
            {title}
          </CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center text-muted-foreground" style={{ height: `${height}px` }}>
            No data available
          </div>
        </CardContent>
      </Card>
    );
  }

  // Prepare data with colors
  const chartData = data.map((item, index) => ({
    ...item,
    fill: item.color || colors[index % colors.length]
  }));

  // Calculate total for percentage calculation
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <Card className={className} data-testid="basic-pie-chart">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PieChartIcon className="h-5 w-5" />
          {title}
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="w-full" style={{ height: `${height}px` }}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={showLabels ? ({ name, value }) => 
                `${name}: ${formatNumber(value)} (${formatPercent((value / total) * 100)})`
              : false}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
            <ChartTooltip 
              content={<ChartTooltipContent />}
              formatter={(value: number, name: string) => [
                `${formatNumber(value)} (${formatPercent((value / total) * 100)})`,
                name
              ]}
            />
            {showLegend && (
              <ChartLegend 
                content={<ChartLegendContent />} 
                verticalAlign="bottom"
                height={36}
              />
            )}
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}