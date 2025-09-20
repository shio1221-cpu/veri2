import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import type { Request, Response, NextFunction } from 'express';

// Firebase Admin SDK 초기화
function initializeFirebaseAdmin() {
  if (getApps().length === 0) {
    console.log('🔥 [FIREBASE ADMIN] 초기화 시작');
    
    // Firebase 프로젝트 설정 (환경변수에서 읽기)
    const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
    
    if (!projectId) {
      throw new Error('VITE_FIREBASE_PROJECT_ID 환경 변수가 설정되지 않았습니다.');
    }
    
    // Firebase Admin SDK 초기화 (서비스 계정 키 없이 기본 자격 증명 사용)
    // Replit 환경에서는 자동으로 Firebase 프로젝트 설정이 처리됨
    const app = initializeApp({
      projectId: projectId,
    });
    
    console.log('✅ [FIREBASE ADMIN] 초기화 완료:', {
      projectId: projectId,
      appName: app.name
    });
    
    return app;
  }
  
  return getApps()[0];
}

// Firebase Admin 인스턴스 초기화
const firebaseApp = initializeFirebaseAdmin();
const auth = getAuth(firebaseApp);

// Firebase 토큰 검증 미들웨어
export const verifyFirebaseToken = async (req: Request & { user?: any }, res: Response, next: NextFunction) => {
  try {
    // Authorization 헤더에서 토큰 추출
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('🚫 [FIREBASE AUTH] Authorization 헤더 없음 또는 잘못된 형식');
      // 토큰이 없으면 req.user를 null로 설정하고 계속 진행 (일부 API는 선택적 인증)
      req.user = null;
      return next();
    }
    
    const idToken = authHeader.split('Bearer ')[1];
    
    if (!idToken) {
      console.log('🚫 [FIREBASE AUTH] ID 토큰이 비어있음');
      req.user = null;
      return next();
    }
    
    console.log('🔍 [FIREBASE AUTH] ID 토큰 검증 시작:', {
      timestamp: new Date().toISOString(),
      tokenLength: idToken.length,
      tokenPrefix: idToken.substring(0, 20) + '...'
    });
    
    // Firebase Admin SDK로 토큰 검증
    const decodedToken: DecodedIdToken = await auth.verifyIdToken(idToken);
    
    console.log('✅ [FIREBASE AUTH] 토큰 검증 성공:', {
      timestamp: new Date().toISOString(),
      userId: decodedToken.sub,
      email: decodedToken.email,
      emailVerified: decodedToken.email_verified,
      iat: decodedToken.iat,
      exp: decodedToken.exp,
      provider: decodedToken.firebase?.sign_in_provider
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
    
    console.log('📝 [FIREBASE AUTH] req.user 설정 완료:', {
      timestamp: new Date().toISOString(),
      userId: req.user.claims.sub,
      hasEmail: !!req.user.claims.email
    });
    
    next();
    
  } catch (error) {
    console.error('💥 [FIREBASE AUTH] 토큰 검증 실패:', {
      timestamp: new Date().toISOString(),
      error: error,
      errorMessage: error instanceof Error ? error.message : String(error),
      errorCode: error instanceof Error && 'code' in error ? (error as any).code : undefined
    });
    
    // 토큰 검증 실패 시에도 req.user를 null로 설정하고 계속 진행
    // 각 라우트에서 필요에 따라 인증 여부를 확인
    req.user = null;
    
    // 특정 Firebase 오류에 대한 상세한 처리
    if (error instanceof Error) {
      if (error.message.includes('Token expired')) {
        console.log('⏰ [FIREBASE AUTH] 토큰 만료됨');
      } else if (error.message.includes('Token revoked')) {
        console.log('🚫 [FIREBASE AUTH] 토큰이 철회됨');
      } else if (error.message.includes('Invalid token')) {
        console.log('❌ [FIREBASE AUTH] 유효하지 않은 토큰');
      }
    }
    
    next();
  }
};