import { useState, useEffect } from "react";
import { CalendarIcon, Filter, X } from "lucide-react";
import { format, subDays } from "date-fns";
import { DateRange } from "react-day-picker";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export interface DateRangeFilterProps {
  onDateRangeChange: (startDate: string, endDate: string) => void;
  onIntervalChange?: (interval: 'day' | 'week' | 'month') => void;
  defaultRange?: { start: Date; end: Date };
  defaultInterval?: 'day' | 'week' | 'month';
  className?: string;
  showIntervalSelector?: boolean;
  showQuickFilters?: boolean;
}

export function DateRangeFilter({
  onDateRangeChange,
  onIntervalChange,
  defaultRange,
  defaultInterval = 'day',
  className,
  showIntervalSelector = true,
  showQuickFilters = true
}: DateRangeFilterProps) {
  const [date, setDate] = useState<DateRange | undefined>(
    defaultRange ? { from: defaultRange.start, to: defaultRange.end } : {
      from: subDays(new Date(), 30),
      to: new Date()
    }
  );
  const [interval, setInterval] = useState<'day' | 'week' | 'month'>(defaultInterval);
  const [isOpen, setIsOpen] = useState(false);

  // Apply filters when date range or interval changes
  useEffect(() => {
    if (date?.from && date?.to) {
      const startDate = format(date.from, 'yyyy-MM-dd');
      const endDate = format(date.to, 'yyyy-MM-dd');
      onDateRangeChange(startDate, endDate);
    }
  }, [date, onDateRangeChange]);

  useEffect(() => {
    if (onIntervalChange) {
      onIntervalChange(interval);
    }
  }, [interval, onIntervalChange]);

  const handleQuickFilter = (days: number) => {
    const endDate = new Date();
    const startDate = subDays(endDate, days);
    setDate({ from: startDate, to: endDate });
    setIsOpen(false);
  };

  const clearFilter = () => {
    const endDate = new Date();
    const startDate = subDays(endDate, 30);
    setDate({ from: startDate, to: endDate });
  };

  const formatDateRange = () => {
    if (!date?.from) {
      return "Pick a date range";
    }
    if (date.to) {
      return `${format(date.from, "MMM dd, yyyy")} - ${format(date.to, "MMM dd, yyyy")}`;
    }
    return format(date.from, "MMM dd, yyyy");
  };

  return (
    <div className={cn("flex items-center gap-4", className)}>
      {/* Date Range Picker */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="date-range" className="text-sm font-medium">
          Date Range
        </Label>
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button
              id="date-range"
              variant="outline"
              className={cn(
                "w-[280px] justify-start text-left font-normal",
                !date && "text-muted-foreground"
              )}
              data-testid="date-range-picker"
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {formatDateRange()}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <div className="p-4 space-y-4">
              {/* Quick Filter Buttons */}
              {showQuickFilters && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Quick Filters</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickFilter(7)}
                      data-testid="filter-last-7-days"
                    >
                      Last 7 days
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickFilter(30)}
                      data-testid="filter-last-30-days"
                    >
                      Last 30 days
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickFilter(90)}
                      data-testid="filter-last-90-days"
                    >
                      Last 90 days
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickFilter(365)}
                      data-testid="filter-last-year"
                    >
                      Last year
                    </Button>
                  </div>
                </div>
              )}
              
              {/* Calendar */}
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={date?.from}
                selected={date}
                onSelect={setDate}
                numberOfMonths={2}
                disabled={(date) => date > new Date() || date < new Date('2020-01-01')}
                data-testid="calendar"
              />
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Interval Selector */}
      {showIntervalSelector && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="interval" className="text-sm font-medium">
            Interval
          </Label>
          <Select value={interval} onValueChange={(value: 'day' | 'week' | 'month') => setInterval(value)}>
            <SelectTrigger className="w-[120px]" id="interval" data-testid="interval-selector">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="day" data-testid="interval-day">Daily</SelectItem>
              <SelectItem value="week" data-testid="interval-week">Weekly</SelectItem>
              <SelectItem value="month" data-testid="interval-month">Monthly</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Clear Filter Button */}
      <div className="flex flex-col gap-2">
        <Label className="text-sm font-medium opacity-0">Clear</Label>
        <Button
          variant="outline"
          size="icon"
          onClick={clearFilter}
          title="Clear filters"
          data-testid="button-clear-filter"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// Preset date ranges for common use cases
export const DATE_RANGE_PRESETS = {
  last7Days: () => ({
    start: subDays(new Date(), 7),
    end: new Date()
  }),
  last30Days: () => ({
    start: subDays(new Date(), 30),
    end: new Date()
  }),
  last90Days: () => ({
    start: subDays(new Date(), 90),
    end: new Date()
  }),
  lastYear: () => ({
    start: subDays(new Date(), 365),
    end: new Date()
  }),
  thisMonth: () => {
    const now = new Date();
    return {
      start: new Date(now.getFullYear(), now.getMonth(), 1),
      end: now
    };
  },
  thisYear: () => {
    const now = new Date();
    return {
      start: new Date(now.getFullYear(), 0, 1),
      end: now
    };
  }
};

// Hook for managing date range state
export function useDateRangeFilter(
  initialStartDate?: string,
  initialEndDate?: string,
  initialInterval: 'day' | 'week' | 'month' = 'day'
) {
  const [startDate, setStartDate] = useState(
    initialStartDate || format(subDays(new Date(), 30), 'yyyy-MM-dd')
  );
  const [endDate, setEndDate] = useState(
    initialEndDate || format(new Date(), 'yyyy-MM-dd')
  );
  const [interval, setInterval] = useState<'day' | 'week' | 'month'>(initialInterval);

  const handleDateRangeChange = (newStartDate: string, newEndDate: string) => {
    setStartDate(newStartDate);
    setEndDate(newEndDate);
  };

  const handleIntervalChange = (newInterval: 'day' | 'week' | 'month') => {
    setInterval(newInterval);
  };

  const setPreset = (preset: keyof typeof DATE_RANGE_PRESETS) => {
    const range = DATE_RANGE_PRESETS[preset]();
    setStartDate(format(range.start, 'yyyy-MM-dd'));
    setEndDate(format(range.end, 'yyyy-MM-dd'));
  };

  return {
    startDate,
    endDate,
    interval,
    handleDateRangeChange,
    handleIntervalChange,
    setPreset,
  };
}