import { useFormatters } from '@/lib/format';

interface FormattedDateProps {
  date: Date | string | number | null | undefined;
  format?: 'date' | 'datetime' | 'relative';
  className?: string;
  'data-testid'?: string;
  fallback?: string;
}

/**
 * FormattedDate Component
 * 
 * 사용자의 언어 설정에 따라 날짜를 올바른 형식으로 표시합니다.
 * 
 * Examples:
 * - English: 2024-09-14, 9/14/2024, 12:30 PM, 2 hours ago
 * - Korean: 2024. 9. 14., 2024. 9. 14. 오후 12:30, 2시간 전
 */
export function FormattedDate({ 
  date, 
  format = 'date', 
  className,
  'data-testid': dataTestId,
  fallback = '--'
}: FormattedDateProps) {
  const { formatDate, formatDateTime, formatRelativeTime } = useFormatters();
  
  // Handle null/undefined values
  if (date === null || date === undefined) {
    return (
      <span 
        className={className}
        data-testid={dataTestId}
        title="No date available"
      >
        {fallback}
      </span>
    );
  }
  
  let formatted: string;
  let title: string;
  
  try {
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) {
      throw new Error('Invalid date');
    }
    
    switch (format) {
      case 'datetime':
        formatted = formatDateTime(date);
        title = formatted;
        break;
      case 'relative':
        formatted = formatRelativeTime(date);
        title = formatDateTime(date); // 툴팁에는 전체 날짜/시간 표시
        break;
      default:
        formatted = formatDate(date);
        title = formatDateTime(date); // 툴팁에는 전체 날짜/시간 표시
    }
    
    return (
      <time 
        dateTime={new Date(date).toISOString()} 
        className={className}
        title={title}
        data-testid={dataTestId}
      >
        {formatted}
      </time>
    );
  } catch (error) {
    // 날짜 파싱 오류가 발생한 경우 fallback
    return (
      <span 
        className={className}
        data-testid={dataTestId}
        title="Invalid date"
      >
        {fallback}
      </span>
    );
  }
}