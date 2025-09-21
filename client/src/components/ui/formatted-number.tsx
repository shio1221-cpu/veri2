import { useFormatters } from '@/lib/format';

interface FormattedNumberProps {
  value: number | null | undefined;
  format?: 'number' | 'percent' | 'currency' | 'compact' | 'ordinal';
  currency?: string;
  decimals?: number;
  className?: string;
  'data-testid'?: string;
  fallback?: string;
}

/**
 * FormattedNumber Component
 * 
 * 사용자의 언어 설정에 따라 숫자를 올바른 형식으로 표시합니다.
 * 
 * Examples:
 * - English: 1,234.56, 45.3%, $29.99, 1.2K, 1st
 * - Korean: 1.234,56, 45,3%, ₩29,990, 1.2천, 1번째
 */
export function FormattedNumber({ 
  value, 
  format = 'number', 
  currency,
  decimals,
  className,
  'data-testid': dataTestId,
  fallback = '--'
}: FormattedNumberProps) {
  const { formatNumber, formatPercent, formatCurrency, formatCompactNumber, formatOrdinal } = useFormatters();
  
  // Handle null/undefined values
  if (value === null || value === undefined) {
    return (
      <span 
        className={className}
        data-testid={dataTestId}
        title="No value available"
      >
        {fallback}
      </span>
    );
  }
  
  let formatted: string;
  
  try {
    // NaN이나 무한값 체크
    if (!isFinite(value)) {
      throw new Error('Invalid number');
    }
    
    switch (format) {
      case 'percent':
        formatted = formatPercent(value, decimals);
        break;
      case 'currency':
        formatted = formatCurrency(value, currency);
        break;
      case 'compact':
        formatted = formatCompactNumber(value);
        break;
      case 'ordinal':
        formatted = formatOrdinal(Math.round(value));
        break;
      default:
        formatted = formatNumber(value, decimals !== undefined ? { 
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals 
        } : undefined);
    }
    
    return (
      <span 
        className={className}
        data-testid={dataTestId}
      >
        {formatted}
      </span>
    );
  } catch (error) {
    // 숫자 포맷팅 오류가 발생한 경우 fallback
    return (
      <span 
        className={className}
        data-testid={dataTestId}
        title="Invalid number"
      >
        {fallback}
      </span>
    );
  }
}