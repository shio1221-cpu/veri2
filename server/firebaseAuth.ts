import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { getFirebaseAuth } from './firebaseAdmin';

// Firebase 토큰 검증 미들웨어
export const verifyFirebaseToken = async (req: Request & { user?: any }, res: Response, next: NextFunction) => {
  try {
    console.log('🔧 Firebase 토큰 검증 시작...');
    
    // Authorization 헤더에서 토큰 추출
    const authHeader = req.headers.authorization;
    console.log('🔧 Authorization 헤더:', authHeader ? '있음' : '없음');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('🔧 토큰 없음 - 인증되지 않은 사용자로 처리');
      // 토큰이 없으면 req.user를 null로 설정하고 계속 진행 (일부 API는 선택적 인증)
      req.user = null;
      return next();
    }
    
    const idToken = authHeader.split('Bearer ')[1];
    console.log('🔧 토큰 추출 완료, 길이:', idToken?.length || 0);
    
    if (!idToken) {
      console.log('🔧 빈 토큰 - 인증되지 않은 사용자로 처리');
      req.user = null;
      return next();
    }
    
    console.log('🔧 Firebase Admin SDK로 토큰 검증 중...');
    
    // Firebase Admin SDK가 활성화되어 있는지 확인
    let auth;
    try {
      auth = getFirebaseAuth();
    } catch (error) {
      console.log('🔧 Firebase Admin 비활성화됨 - PostgreSQL 전용 모드로 운영');
      // Firebase Admin이 비활성화된 상태에서는 토큰 검증을 건너뛰고
      // 클라이언트 측 Firebase Auth 정보를 신뢰하여 기본 사용자 정보 설정
      req.user = null; // 실제 환경에서는 클라이언트에서 전달받은 정보를 사용할 수 있음
      return next();
    }
    
    // Firebase Admin SDK로 토큰 검증
    const decodedToken: DecodedIdToken = await auth.verifyIdToken(idToken);
    console.log('✅ Firebase 토큰 검증 성공:', {
      sub: decodedToken.sub,
      email: decodedToken.email,
      email_verified: decodedToken.email_verified
    });
    
    // 검증된 토큰 정보를 req.user에 설정 (기존 Replit Auth 형식과 호환되도록)
    req.user = {
      claims: {
        sub: decodedToken.sub,
        email: decodedToken.email,
        email_verified: decodedToken.email_verified,
        name: decodedToken.name,
        picture: decodedToken.picture,
        provider: decodedToken.firebase?.sign_in_provider,
        iat: decodedToken.iat,
        exp: decodedToken.exp
      },
      // 추가 정보 (호환성을 위해)
      expires_at: decodedToken.exp * 1000, // 밀리초로 변환
      access_token: idToken,
      // Firebase 특정 정보
      firebase: {
        decodedToken: decodedToken
      }
    };
    
    console.log('✅ req.user 설정 완료');
    next();
    
  } catch (error) {
    console.error('❌ Firebase 토큰 검증 실패:', error);
    
    // 토큰 검증 실패 시에도 req.user를 null로 설정하고 계속 진행
    // 각 라우트에서 필요에 따라 인증 여부를 확인
    req.user = null;
    
    // 특정 Firebase 오류에 대한 상세한 처리
    if (error instanceof Error) {
      if (error.message.includes('Token expired')) {
        console.log('🔶 만료된 토큰');
      } else if (error.message.includes('Token revoked')) {
        console.log('🔶 취소된 토큰');
      } else if (error.message.includes('Invalid token')) {
        console.log('🔶 유효하지 않은 토큰');
      } else {
        console.error('🔶 알 수 없는 Firebase 에러:', error.message);
      }
    }
    
    next();
  }
};