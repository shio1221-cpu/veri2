import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Users, Percent } from "lucide-react";

interface SkinTypeData {
  skinType: string;
  count: number;
  percentage: number;
  label: string;
}

interface SkinTypeDistributionChartProps {
  data?: SkinTypeData[];
  title?: string;
  description?: string;
  summary?: {
    totalCrew: number;
    totalWithSkinType: number;
    completionRate: number;
  };
  isLoading?: boolean;
  className?: string;
}

const COLORS = [
  '#8884d8', // 보라
  '#82ca9d', // 초록
  '#ffc658', // 노랑
  '#ff7c7c', // 빨강
  '#8dd1e1', // 하늘색
  '#d084d0', // 핑크
  '#ffb347', // 주황
];

export function SkinTypeDistributionChart({ 
  data = [], 
  title = "크루 피부 타입 분포", 
  description = "등록된 크루들의 피부 타입별 분포 현황",
  summary,
  isLoading = false,
  className = "",
}: SkinTypeDistributionChartProps) {
  if (isLoading) {
    return (
      <Card className={className} data-testid="skin-type-chart-loading">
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

  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return percent > 0.05 ? (
      <text 
        x={x} 
        y={y} 
        fill="white" 
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
        fontSize={12}
        fontWeight="bold"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    ) : null;
  };

  return (
    <Card className={className} data-testid="skin-type-distribution-chart">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-primary" />
              <span>{title}</span>
            </CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          {summary && (
            <div className="text-right">
              <div className="text-2xl font-bold text-primary">{summary.totalWithSkinType}</div>
              <div className="text-sm text-muted-foreground flex items-center">
                <Percent className="h-3 w-3 mr-1" />
                {summary.completionRate}% 완료율
              </div>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">
            피부 타입 데이터가 없습니다
          </div>
        ) : (
          <div className="space-y-4">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={renderCustomizedLabel}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string, props: any) => [
                    `${value}명 (${props.payload.percentage}%)`, 
                    props.payload.label
                  ]}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            
            {/* Legend */}
            <div className="flex flex-wrap gap-2 justify-center">
              {data.map((entry, index) => (
                <Badge 
                  key={entry.skinType} 
                  variant="outline"
                  className="flex items-center space-x-2"
                >
                  <div 
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span>{entry.label}</span>
                  <span className="text-muted-foreground">
                    {entry.count}명 ({entry.percentage}%)
                  </span>
                </Badge>
              ))}
            </div>
            
            {summary && (
              <div className="mt-4 p-3 bg-muted/30 rounded-lg">
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">전체 크루:</span>
                    <span className="font-medium">{summary.totalCrew}명</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">피부타입 등록:</span>
                    <span className="font-medium">{summary.totalWithSkinType}명</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">완료율:</span>
                    <span className="font-medium text-primary">{summary.completionRate}%</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}