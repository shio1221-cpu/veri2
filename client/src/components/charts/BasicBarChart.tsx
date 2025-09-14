import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, BarChart3 } from "lucide-react";
import { useFormatters } from "@/lib/format";

interface BarDataPoint {
  name: string;
  [key: string]: any;
}

interface BarConfig {
  dataKey: string;
  name: string;
  color: string;
}

interface BasicBarChartProps {
  data: BarDataPoint[];
  bars: BarConfig[];
  title?: string;
  description?: string;
  height?: number;
  isLoading?: boolean;
  error?: string;
  className?: string;
  showLegend?: boolean;
  layout?: 'horizontal' | 'vertical';
}

export function BasicBarChart({ 
  data, 
  bars, 
  title = "Bar Chart", 
  description,
  height = 300,
  isLoading = false,
  error,
  className = "",
  showLegend = true,
  layout = 'vertical'
}: BasicBarChartProps) {
  const { formatNumber } = useFormatters();
  
  // Create chart config from bars
  const chartConfig = bars.reduce((config, bar) => {
    config[bar.dataKey] = {
      label: bar.name,
      color: bar.color,
    };
    return config;
  }, {} as Record<string, { label: string; color: string }>);

  if (isLoading) {
    return (
      <Card className={className} data-testid="basic-bar-chart-loading">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            <Skeleton className="h-6 w-32" />
          </CardTitle>
          {description && (
            <CardDescription>
              <Skeleton className="h-4 w-48" />
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <Skeleton className={`w-full`} style={{ height: `${height}px` }} />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={className} data-testid="basic-bar-chart-error">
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
      <Card className={className} data-testid="basic-bar-chart-empty">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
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

  return (
    <Card className={className} data-testid="basic-bar-chart">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          {title}
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="w-full" style={{ height: `${height}px` }}>
          <BarChart
            data={data}
            layout={layout}
            margin={{
              top: 20,
              right: 30,
              left: 20,
              bottom: 5,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="name" 
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              type={layout === 'vertical' ? 'category' : 'number'}
            />
            <YAxis 
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              type={layout === 'vertical' ? 'number' : 'category'}
              dataKey={layout === 'horizontal' ? 'name' : undefined}
            />
            <ChartTooltip 
              content={<ChartTooltipContent />}
              formatter={(value: number, name: string) => [
                formatNumber(value),
                name
              ]}
            />
            {showLegend && bars.length > 1 && (
              <ChartLegend 
                content={<ChartLegendContent />} 
                verticalAlign="top"
                height={36}
              />
            )}
            {bars.map((bar) => (
              <Bar
                key={bar.dataKey}
                dataKey={bar.dataKey}
                fill={`var(--color-${bar.dataKey})`}
                name={bar.name}
                radius={[2, 2, 0, 0]}
              />
            ))}
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}