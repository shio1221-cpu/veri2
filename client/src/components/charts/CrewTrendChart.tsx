import { Line, LineChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, Users } from "lucide-react";

interface CrewTrendData {
  date: string;
  count: number;
  totalCrew: number;
}

interface CrewTrendChartProps {
  data?: CrewTrendData[];
  title?: string;
  description?: string;
  isLoading?: boolean;
  className?: string;
}

export function CrewTrendChart({ 
  data = [], 
  title = "총 크루 수 추이", 
  description = "일별 크루 가입 현황",
  isLoading = false,
  className = "",
}: CrewTrendChartProps) {
  if (isLoading) {
    return (
      <Card className={className} data-testid="crew-trend-chart-loading">
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Users className="h-4 w-4 text-primary" />
            <Skeleton className="h-5 w-32" />
          </div>
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
    );
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('ko-KR', { 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const totalCrew = data.length > 0 ? Math.max(...data.map(d => d.totalCrew)) : 0;
  const latestGrowth = data.length > 1 ? data[data.length - 1].count - data[data.length - 2].count : 0;

  return (
    <Card className={className} data-testid="crew-trend-chart">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-primary" />
              <span>{title}</span>
            </CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-primary">{totalCrew}</div>
            <div className="text-sm text-muted-foreground flex items-center">
              <TrendingUp className={`h-3 w-3 mr-1 ${latestGrowth >= 0 ? 'text-green-500' : 'text-red-500'}`} />
              {latestGrowth >= 0 ? '+' : ''}{latestGrowth} 어제 대비
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">
            데이터가 없습니다
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis 
                dataKey="date" 
                tickFormatter={formatDate}
                className="text-xs"
              />
              <YAxis className="text-xs" />
              <Tooltip
                labelFormatter={(label) => `날짜: ${formatDate(label)}`}
                formatter={(value: number, name: string) => {
                  const labels = {
                    count: '신규 가입',
                    totalCrew: '누적 크루'
                  };
                  return [`${value}명`, labels[name as keyof typeof labels] || name];
                }}
                contentStyle={{
                  backgroundColor: 'hsl(var(--background))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '6px',
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#8884d8"
                strokeWidth={2}
                dot={{ fill: '#8884d8', strokeWidth: 2, r: 4 }}
                name="신규 가입"
              />
              <Line
                type="monotone"
                dataKey="totalCrew"
                stroke="#82ca9d"
                strokeWidth={2}
                dot={{ fill: '#82ca9d', strokeWidth: 2, r: 4 }}
                name="누적 크루"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}