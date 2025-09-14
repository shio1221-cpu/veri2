import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Download, RefreshCw, TrendingUp, BarChart3, PieChart as PieChartIcon } from "lucide-react";
import { useState } from "react";

interface EnhancedChartContainerProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  isLoading?: boolean;
  error?: string;
  icon?: 'line' | 'bar' | 'pie';
  onRefresh?: () => void;
  onExport?: () => void;
  refreshing?: boolean;
  showControls?: boolean;
  height?: number;
}

const CHART_ICONS = {
  line: TrendingUp,
  bar: BarChart3,
  pie: PieChartIcon,
};

export function EnhancedChartContainer({ 
  title, 
  description, 
  children, 
  className = "",
  isLoading = false,
  error,
  icon = 'line',
  onRefresh,
  onExport,
  refreshing = false,
  showControls = true,
  height = 300
}: EnhancedChartContainerProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  const IconComponent = CHART_ICONS[icon];

  const handleRefresh = async () => {
    if (onRefresh && !refreshing) {
      setIsRefreshing(true);
      try {
        await onRefresh();
      } finally {
        setIsRefreshing(false);
      }
    }
  };

  const handleExport = () => {
    if (onExport) {
      onExport();
    }
  };

  if (isLoading) {
    return (
      <Card className={`w-full ${className}`} data-testid={`enhanced-chart-container-loading`}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <IconComponent className="h-5 w-5" />
              <Skeleton className="h-6 w-32" />
            </div>
            {showControls && (
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-8 rounded" />
                <Skeleton className="h-8 w-8 rounded" />
              </div>
            )}
          </div>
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
      <Card className={`w-full ${className}`} data-testid={`enhanced-chart-container-error`}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              Chart Error
            </CardTitle>
            {showControls && onRefresh && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isRefreshing}
                data-testid="button-refresh-chart"
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </Button>
            )}
          </div>
          <CardDescription className="text-destructive">
            {error}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center text-muted-foreground gap-4" style={{ height: `${height}px` }}>
            <AlertCircle className="h-12 w-12" />
            <p className="text-center">Unable to load chart data</p>
            {onRefresh && (
              <Button
                variant="outline"
                onClick={handleRefresh}
                disabled={isRefreshing}
                data-testid="button-retry-chart"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                Try Again
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`w-full ${className}`} data-testid={`enhanced-chart-container`}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <IconComponent className="h-5 w-5" />
              {title}
            </CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          {showControls && (onRefresh || onExport) && (
            <div className="flex items-center gap-2">
              {onRefresh && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRefresh}
                  disabled={isRefreshing || refreshing}
                  data-testid="button-refresh"
                >
                  <RefreshCw className={`h-4 w-4 ${(isRefreshing || refreshing) ? 'animate-spin' : ''}`} />
                </Button>
              )}
              {onExport && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExport}
                  data-testid="button-export"
                >
                  <Download className="h-4 w-4" />
                </Button>
              )}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {children}
      </CardContent>
    </Card>
  );
}