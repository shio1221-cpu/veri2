import { format, addDays, differenceInDays } from 'date-fns';

/**
 * Chart utility functions for data formatting, date handling, and color generation
 */

// Date formatting utilities
export function formatDateForChart(date: string | Date, formatStr: string = 'MM/dd'): string {
  try {
    return format(new Date(date), formatStr);
  } catch {
    return String(date);
  }
}

export function formatDateRangeForChart(
  startDate: Date, 
  endDate: Date, 
  intervalDays: number = 1
): string[] {
  const dates: string[] = [];
  const daysDiff = differenceInDays(endDate, startDate);
  
  for (let i = 0; i <= daysDiff; i += intervalDays) {
    const currentDate = addDays(startDate, i);
    dates.push(formatDateForChart(currentDate));
  }
  
  return dates;
}

export function formatDateRange(startDate: Date, endDate: Date): string {
  return `${formatDateForChart(startDate, 'yyyy-MM-dd')} - ${formatDateForChart(endDate, 'yyyy-MM-dd')}`;
}

// Data aggregation utilities
export function aggregateDataByDate<T extends { createdAt: string | Date }>(
  data: T[],
  dateFormat: string = 'yyyy-MM-dd'
): Record<string, T[]> {
  return data.reduce((acc, item) => {
    const date = formatDateForChart(item.createdAt, dateFormat);
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(item);
    return acc;
  }, {} as Record<string, T[]>);
}

export function aggregateDataByKey<T extends Record<string, any>>(
  data: T[],
  key: keyof T
): Record<string, T[]> {
  return data.reduce((acc, item) => {
    const keyValue = String(item[key]);
    if (!acc[keyValue]) {
      acc[keyValue] = [];
    }
    acc[keyValue].push(item);
    return acc;
  }, {} as Record<string, T[]>);
}

// Number formatting utilities
export function formatNumber(value: number, decimals: number = 0): string {
  return value.toLocaleString('ko-KR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatPercentage(value: number, total: number, decimals: number = 1): string {
  if (total === 0) return '0%';
  const percentage = (value / total) * 100;
  return `${percentage.toFixed(decimals)}%`;
}

export function formatCurrency(value: number, currency: string = 'KRW'): string {
  return value.toLocaleString('ko-KR', {
    style: 'currency',
    currency: currency,
  });
}

// Color generation utilities
export function generateChartColors(count: number, opacity: number = 1): string[] {
  const baseColors = [
    '#8884d8', '#82ca9d', '#ffc658', '#ff7c7c',
    '#8dd1e1', '#d084d0', '#87d068', '#ffb347',
    '#ff8042', '#00bcd4', '#4caf50', '#ff9800',
    '#9c27b0', '#e91e63', '#f44336', '#607d8b'
  ];
  
  const colors: string[] = [];
  for (let i = 0; i < count; i++) {
    const baseColor = baseColors[i % baseColors.length];
    if (opacity < 1) {
      // Convert hex to rgba with opacity
      const hex = baseColor.replace('#', '');
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      colors.push(`rgba(${r}, ${g}, ${b}, ${opacity})`);
    } else {
      colors.push(baseColor);
    }
  }
  
  return colors;
}

export function generateVeriCrewColors(): Record<string, string> {
  return {
    primary: 'hsl(221, 83%, 53%)', // Blue
    secondary: 'hsl(142, 76%, 36%)', // Green
    accent: 'hsl(48, 96%, 53%)', // Yellow
    destructive: 'hsl(0, 84%, 60%)', // Red
    muted: 'hsl(215, 25%, 27%)', // Gray
    bronze: 'hsl(25, 95%, 53%)', // Bronze
    silver: 'hsl(0, 0%, 75%)', // Silver
    gold: 'hsl(48, 100%, 50%)', // Gold
    platinum: 'hsl(0, 0%, 90%)', // Platinum
    diamond: 'hsl(197, 71%, 73%)', // Diamond
  };
}

// Chart data transformation utilities
export function transformToTimeSeriesData<T extends Record<string, any>>(
  data: T[],
  dateKey: keyof T,
  valueKeys: (keyof T)[],
  dateFormat: string = 'MM/dd'
): Array<{ date: string; [key: string]: any }> {
  const aggregated = aggregateDataByDate(
    data.map(item => ({ ...item, createdAt: item[dateKey] })),
    dateFormat
  );

  return Object.entries(aggregated).map(([date, items]) => {
    const result: { date: string; [key: string]: any } = { date };
    
    valueKeys.forEach(key => {
      result[String(key)] = items.reduce((sum, item) => {
        const value = item[key];
        return sum + (typeof value === 'number' ? value : 1);
      }, 0);
    });
    
    return result;
  }).sort((a, b) => a.date.localeCompare(b.date));
}

export function transformToPieChartData<T extends Record<string, any>>(
  data: T[],
  nameKey: keyof T,
  valueKey?: keyof T
): Array<{ name: string; value: number }> {
  const aggregated = aggregateDataByKey(data, nameKey);
  
  return Object.entries(aggregated).map(([name, items]) => ({
    name,
    value: valueKey 
      ? items.reduce((sum, item) => sum + (Number(item[valueKey]) || 0), 0)
      : items.length
  }));
}

export function transformToBarChartData<T extends Record<string, any>>(
  data: T[],
  nameKey: keyof T,
  valueKeys: (keyof T)[]
): Array<{ name: string; [key: string]: any }> {
  const aggregated = aggregateDataByKey(data, nameKey);
  
  return Object.entries(aggregated).map(([name, items]) => {
    const result: { name: string; [key: string]: any } = { name };
    
    valueKeys.forEach(key => {
      result[String(key)] = items.reduce((sum, item) => {
        const value = item[key];
        return sum + (typeof value === 'number' ? value : 1);
      }, 0);
    });
    
    return result;
  });
}

// Chart configuration utilities
export function createLineChartConfig(lines: Array<{ dataKey: string; name: string; color?: string }>) {
  const colors = generateChartColors(lines.length);
  
  return lines.map((line, index) => ({
    dataKey: line.dataKey,
    name: line.name,
    color: line.color || colors[index]
  }));
}

export function createBarChartConfig(bars: Array<{ dataKey: string; name: string; color?: string }>) {
  const colors = generateChartColors(bars.length);
  
  return bars.map((bar, index) => ({
    dataKey: bar.dataKey,
    name: bar.name,
    color: bar.color || colors[index]
  }));
}

// Chart responsive utilities
export function getResponsiveChartHeight(screenSize: 'sm' | 'md' | 'lg' | 'xl'): number {
  const heights = {
    sm: 200,
    md: 300,
    lg: 400,
    xl: 500
  };
  
  return heights[screenSize] || heights.md;
}

export function getChartMargins(hasLegend: boolean = false) {
  return {
    top: hasLegend ? 20 : 5,
    right: 30,
    left: 20,
    bottom: hasLegend ? 30 : 5,
  };
}