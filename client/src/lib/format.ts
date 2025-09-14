import { useTranslation } from './i18n';

/**
 * VeriCrew Localization Utilities
 * 
 * 사용자의 언어 설정에 따라 날짜, 숫자, 통화를 올바른 형식으로 표시
 * 
 * 지원 언어/로케일:
 * - 영어 (en): en-US (미국 형식)
 * - 한국어 (ko): ko-KR (한국 형식)
 */

// 언어별 로케일 매핑
const LOCALE_MAP: Record<string, string> = {
  'en': 'en-US',
  'ko': 'ko-KR',
};

// 로케일 가져오기 함수
function getLocale(language: string): string {
  return LOCALE_MAP[language] || 'en-US';
}

// 날짜 포맷팅 함수들
export function useFormatters() {
  const { language } = useTranslation();
  const locale = getLocale(language);

  return {
    // 날짜 포맷팅 (YYYY-MM-DD vs YYYY. M. D.)
    formatDate: (date: Date | string | number): string => {
      const dateObj = new Date(date);
      return new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(dateObj);
    },

    // 날짜/시간 포맷팅 (full datetime)
    formatDateTime: (date: Date | string | number): string => {
      const dateObj = new Date(date);
      return new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: locale === 'en-US'
      }).format(dateObj);
    },

    // 상대 시간 포맷팅 (2 days ago, 3시간 전)
    formatRelativeTime: (date: Date | string | number): string => {
      const now = new Date();
      const target = new Date(date);
      const diffMs = now.getTime() - target.getTime();
      const diffMinutes = Math.round(diffMs / (1000 * 60));
      const diffHours = Math.round(diffMs / (1000 * 60 * 60));
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

      const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

      if (Math.abs(diffMinutes) < 60) {
        return rtf.format(-diffMinutes, 'minute');
      } else if (Math.abs(diffHours) < 24) {
        return rtf.format(-diffHours, 'hour');
      } else {
        return rtf.format(-diffDays, 'day');
      }
    },

    // 숫자 포맷팅 (1,234.56 vs 1.234,56)
    formatNumber: (number: number, options?: Intl.NumberFormatOptions): string => {
      return new Intl.NumberFormat(locale, options).format(number);
    },

    // 백분율 포맷팅 (45.3% vs 45,3%)
    formatPercent: (number: number, decimals: number = 1): string => {
      return new Intl.NumberFormat(locale, {
        style: 'percent',
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      }).format(number / 100);
    },

    // 통화 포맷팅 ($1,234.56 vs ₩1,234,567)
    formatCurrency: (amount: number, currency?: string): string => {
      // 한국어일 때 기본 통화를 KRW로 설정
      const defaultCurrency = language === 'ko' ? 'KRW' : 'USD';
      const finalCurrency = currency ?? defaultCurrency;
      
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: finalCurrency
      }).format(amount);
    },

    // 큰 숫자 축약 (1.2K, 1.5M vs 1.2천, 1.5만)
    formatCompactNumber: (number: number): string => {
      return new Intl.NumberFormat(locale, {
        notation: 'compact',
        compactDisplay: 'short'
      }).format(number);
    },

    // 순서 숫자 (1st, 2nd, 3rd vs 1번째, 2번째, 3번째)
    formatOrdinal: (number: number): string => {
      // Intl.PluralRules로 구현 (영어/한국어 모두 지원)
      if (locale === 'ko-KR') {
        return `${number}번째`;
      } else {
        const pr = new Intl.PluralRules(locale, { type: 'ordinal' });
        const rule = pr.select(number);
        const suffixes: Record<string, string> = {
          'one': 'st',
          'two': 'nd',
          'few': 'rd',
          'other': 'th'
        };
        return `${number}${suffixes[rule]}`;
      }
    },

    // 로케일 정보 노출
    locale,
    language
  };
}

// 개별 사용을 위한 standalone 함수들도 제공
export function formatDateStandalone(date: Date | string | number, language: string): string {
  const locale = getLocale(language);
  const dateObj = new Date(date);
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(dateObj);
}

export function formatNumberStandalone(number: number, language: string, options?: Intl.NumberFormatOptions): string {
  const locale = getLocale(language);
  return new Intl.NumberFormat(locale, options).format(number);
}

export function formatCurrencyStandalone(amount: number, language: string, currency?: string): string {
  const locale = getLocale(language);
  const defaultCurrency = language === 'ko' ? 'KRW' : 'USD';
  const finalCurrency = currency ?? defaultCurrency;
  
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: finalCurrency
  }).format(amount);
}

// 차트에서 자주 사용되는 포맷터들
export function createChartFormatters(language: string) {
  const locale = getLocale(language);
  
  return {
    // 차트 축 숫자 포맷팅
    formatAxisNumber: (value: number): string => {
      if (value >= 1000000) {
        return new Intl.NumberFormat(locale, { notation: 'compact', compactDisplay: 'short' }).format(value);
      }
      return new Intl.NumberFormat(locale).format(value);
    },
    
    // 차트 툴팁 포맷팅
    formatTooltipValue: (value: number, unit?: string): string => {
      const formatted = new Intl.NumberFormat(locale).format(value);
      return unit ? `${formatted} ${unit}` : formatted;
    },
    
    // 차트 백분율 포맷팅
    formatTooltipPercent: (value: number): string => {
      return new Intl.NumberFormat(locale, {
        style: 'percent',
        minimumFractionDigits: 1,
        maximumFractionDigits: 1
      }).format(value / 100);
    }
  };
}