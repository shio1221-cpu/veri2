/**
 * 주소 검증 유틸리티
 * 국가별 우편번호 형식 검증 및 주소 정확성 확인
 */

// 국가별 우편번호 형식 정의
export const postalCodeFormats: Record<string, { 
  pattern: RegExp; 
  format: string; 
  example: string; 
}> = {
  // 미국 (ZIP Code)
  'United States': {
    pattern: /^\d{5}(-\d{4})?$/,
    format: 'NNNNN or NNNNN-NNNN',
    example: '90210 or 90210-1234'
  },
  'US': {
    pattern: /^\d{5}(-\d{4})?$/,
    format: 'NNNNN or NNNNN-NNNN',
    example: '90210 or 90210-1234'
  },
  
  // 한국 (우편번호)
  'South Korea': {
    pattern: /^\d{5}$/,
    format: 'NNNNN',
    example: '06292'
  },
  '대한민국': {
    pattern: /^\d{5}$/,
    format: 'NNNNN',
    example: '06292'
  },
  'Korea': {
    pattern: /^\d{5}$/,
    format: 'NNNNN',
    example: '06292'
  },
  
  // 캐나다 (Postal Code)
  'Canada': {
    pattern: /^[A-Z]\d[A-Z] ?\d[A-Z]\d$/i,
    format: 'ANA NAN',
    example: 'K1A 0A6'
  },
  
  // 영국 (UK Postcode)
  'United Kingdom': {
    pattern: /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i,
    format: 'ANAA NAA',
    example: 'SW1A 1AA'
  },
  'UK': {
    pattern: /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i,
    format: 'ANAA NAA',
    example: 'SW1A 1AA'
  },
  
  // 일본 (郵便番号)
  'Japan': {
    pattern: /^\d{3}-?\d{4}$/,
    format: 'NNN-NNNN',
    example: '150-0002'
  },
  
  // 중국 (邮政编码)
  'China': {
    pattern: /^\d{6}$/,
    format: 'NNNNNN',
    example: '100000'
  },
  
  // 독일 (Postleitzahl)
  'Germany': {
    pattern: /^\d{5}$/,
    format: 'NNNNN',
    example: '10115'
  },
  
  // 프랑스 (Code postal)
  'France': {
    pattern: /^\d{5}$/,
    format: 'NNNNN',
    example: '75001'
  },
  
  // 호주 (Postcode)
  'Australia': {
    pattern: /^\d{4}$/,
    format: 'NNNN',
    example: '2000'
  }
};

// 우편번호 검증 함수
export function validatePostalCode(country: string, postalCode: string): {
  isValid: boolean;
  message?: string;
  suggestion?: string;
} {
  if (!postalCode || !postalCode.trim()) {
    return { 
      isValid: false, 
      message: 'Postal code is required for accurate delivery' 
    };
  }

  const format = postalCodeFormats[country];
  if (!format) {
    // 알려지지 않은 국가의 경우 기본 검증 (3-10자리 숫자/문자)
    const basicPattern = /^[A-Z0-9\-\s]{3,10}$/i;
    return {
      isValid: basicPattern.test(postalCode.trim()),
      message: basicPattern.test(postalCode.trim()) 
        ? undefined 
        : 'Please enter a valid postal code for your country'
    };
  }

  const cleanCode = postalCode.trim().toUpperCase();
  const isValid = format.pattern.test(cleanCode);
  
  if (!isValid) {
    return {
      isValid: false,
      message: `Invalid postal code format for ${country}`,
      suggestion: `Expected format: ${format.format} (e.g., ${format.example})`
    };
  }

  return { isValid: true };
}

// 주소 필드 검증
export function validateAddressField(field: string, value: string, country?: string): {
  isValid: boolean;
  message?: string;
} {
  if (!value || !value.trim()) {
    return {
      isValid: false,
      message: `${field} is required for delivery`
    };
  }

  const trimmedValue = value.trim();

  switch (field.toLowerCase()) {
    case 'country':
      // 최소 2글자, 알파벳만
      if (trimmedValue.length < 2) {
        return { isValid: false, message: 'Country name must be at least 2 characters' };
      }
      break;
      
    case 'city':
      // 최소 2글자
      if (trimmedValue.length < 2) {
        return { isValid: false, message: 'City name must be at least 2 characters' };
      }
      break;
      
    case 'streetaddress':
      // 최소 5글자 (상세 주소)
      if (trimmedValue.length < 5) {
        return { 
          isValid: false, 
          message: 'Please provide a complete street address including building number' 
        };
      }
      break;
      
    case 'state':
      // 선택적 필드지만, 있다면 최소 2글자
      if (trimmedValue && trimmedValue.length < 2) {
        return { isValid: false, message: 'State/Province name must be at least 2 characters' };
      }
      break;
  }

  return { isValid: true };
}

// 전체 주소 검증
export interface AddressData {
  country: string;
  state?: string;
  city: string;
  streetAddress: string;
  postalCode: string;
}

export function validateCompleteAddress(address: AddressData): {
  isValid: boolean;
  errors: Record<string, string>;
  score: number; // 0-100 점수 (완성도)
} {
  const errors: Record<string, string> = {};
  let score = 0;

  // 필수 필드 검증
  const requiredFields: (keyof AddressData)[] = ['country', 'city', 'streetAddress', 'postalCode'];
  
  for (const field of requiredFields) {
    const validation = validateAddressField(field, address[field] || '', address.country);
    if (!validation.isValid) {
      errors[field] = validation.message || `${field} is invalid`;
    } else {
      score += 20; // 각 필수 필드당 20점
    }
  }

  // 우편번호 특별 검증
  if (address.postalCode && address.country) {
    const postalValidation = validatePostalCode(address.country, address.postalCode);
    if (!postalValidation.isValid) {
      errors.postalCode = postalValidation.message || 'Invalid postal code';
      score -= 10; // 우편번호 오류시 점수 차감
    }
  }

  // 선택적 필드 (state) 보너스 점수
  if (address.state) {
    const stateValidation = validateAddressField('state', address.state);
    if (stateValidation.isValid) {
      score += 20;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    score: Math.min(100, Math.max(0, score))
  };
}

// 주소 자동완성 힌트 (향후 확장 가능)
export function getAddressHints(country: string): {
  streetAddressPlaceholder: string;
  stateLabel: string;
  statePlaceholder: string;
  postalCodeLabel: string;
  postalCodePlaceholder: string;
} {
  const hints: Record<string, any> = {
    'United States': {
      streetAddressPlaceholder: '123 Main St, Apt 4B',
      stateLabel: 'State',
      statePlaceholder: 'California',
      postalCodeLabel: 'ZIP Code',
      postalCodePlaceholder: '90210'
    },
    'South Korea': {
      streetAddressPlaceholder: '서울특별시 강남구 테헤란로 123',
      stateLabel: 'Province/City',
      statePlaceholder: '서울특별시',
      postalCodeLabel: '우편번호',
      postalCodePlaceholder: '06292'
    },
    'Canada': {
      streetAddressPlaceholder: '123 Maple Street, Suite 456',
      stateLabel: 'Province',
      statePlaceholder: 'Ontario',
      postalCodeLabel: 'Postal Code',
      postalCodePlaceholder: 'K1A 0A6'
    },
    'United Kingdom': {
      streetAddressPlaceholder: '123 High Street, Flat 2',
      stateLabel: 'County',
      statePlaceholder: 'Greater London',
      postalCodeLabel: 'Postcode',
      postalCodePlaceholder: 'SW1A 1AA'
    }
  };

  return hints[country] || {
    streetAddressPlaceholder: 'Enter your complete street address',
    stateLabel: 'State/Province',
    statePlaceholder: 'Enter state or province',
    postalCodeLabel: 'Postal Code',
    postalCodePlaceholder: 'Enter postal code'
  };
}