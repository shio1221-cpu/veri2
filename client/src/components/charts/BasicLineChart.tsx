import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, TrendingUp } from "lucide-react";
import { useFormatters } from "@/lib/format";

interface DataPoint {
  date: string;
  [key: string]: any;
}

interface LineConfig {
  dataKey: string;
  name: string;
  color: string;
}

interface BasicLineChartProps {
  data: DataPoint[];
  lines: LineConfig[];
  title?: string;
  description?: string;
  height?: number;
  isLoading?: boolean;
  error?: string;
  className?: string;
}

export function BasicLineChart({ 
  data, 
  lines, 
  title = "Line Chart", 
  description,
  height = 300,
  isLoading = false,
  error,
  className = ""
}: BasicLineChartProps) {
  const { formatNumber, formatDate } = useFormatters();
  
  // Create chart config from lines
  const chartConfig = lines.reduce((config, line) => {
    config[line.dataKey] = {
      label: line.name,
      color: line.color,
    };
    return config;
  }, {} as Record<string, { label: string; color: string }>);

  if (isLoading) {
    return (
      <Card className={className} data-testid="basic-line-chart-loading">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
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
      <Card className={className} data-testid="basic-line-chart-error">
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
      <Card className={className} data-testid="basic-line-chart-empty">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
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
    <Card className={className} data-testid="basic-line-chart">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          {title}
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="w-full" style={{ height: `${height}px` }}>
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
                // Try to format as date if possible
                try {
                  const date = new Date(value);
                  if (!isNaN(date.getTime())) {
                    return formatDate(date);
                  }
                } catch {
                  // Fall back to original value
                }
                return value;
              }}
              formatter={(value: number, name: string) => [
                formatNumber(value),
                name
              ]}
            />
            {lines.map((line) => (
              <Line
                key={line.dataKey}
                type="monotone"
                dataKey={line.dataKey}
                stroke={`var(--color-${line.dataKey})`}
                strokeWidth={2}
                dot={{ fill: `var(--color-${line.dataKey})`, strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6 }}
              />
            ))}
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}