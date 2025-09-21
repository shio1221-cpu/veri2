import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import type { Request, Response, NextFunction } from 'express';

// Firebase Admin SDK 초기화
function initializeFirebaseAdmin() {
  try {
    console.log('🔧 Firebase Admin SDK 초기화 시작...');
    
    if (getApps().length === 0) {
      
      // Firebase 프로젝트 설정 (환경변수에서 읽기)
      const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
      const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
      
      console.log('🔧 환경변수 확인:', {
        projectId: projectId ? '설정됨' : '없음',
        serviceAccount: serviceAccount ? '설정됨' : '없음'
      });
      
      if (!projectId) {
        const error = 'VITE_FIREBASE_PROJECT_ID 환경 변수가 설정되지 않았습니다.';
        console.error('❌', error);
        throw new Error(error);
      }
      
      if (!serviceAccount) {
        const error = 'FIREBASE_SERVICE_ACCOUNT 환경 변수가 설정되지 않았습니다.';
        console.error('❌', error);
        throw new Error(error);
      }
      
      let credential;
      try {
        console.log('🔧 서비스 계정 키 파싱 중...');
        // 서비스 계정 키를 JSON으로 파싱
        const serviceAccountKey = JSON.parse(serviceAccount);
        credential = cert(serviceAccountKey);
        console.log('✅ 서비스 계정 키 파싱 성공');
      } catch (error) {
        const errorMsg = 'FIREBASE_SERVICE_ACCOUNT JSON 파싱 실패: ' + error;
        console.error('❌', errorMsg);
        throw new Error(errorMsg);
      }
      
      console.log('🔧 Firebase Admin 앱 초기화 중...');
      // Firebase Admin SDK 초기화 (서비스 계정 키 사용)
      const app = initializeApp({
        credential: credential,
        projectId: projectId,
      });
      
      console.log('✅ Firebase Admin SDK 초기화 완료');
      return app;
    }
    
    console.log('✅ 기존 Firebase Admin 앱 사용');
    return getApps()[0];
  } catch (error) {
    console.error('❌ Firebase Admin SDK 초기화 실패:', error);
    throw error;
  }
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
      // 토큰이 없으면 req.user를 null로 설정하고 계속 진행 (일부 API는 선택적 인증)
      req.user = null;
      return next();
    }
    
    const idToken = authHeader.split('Bearer ')[1];
    
    if (!idToken) {
      req.user = null;
      return next();
    }
    
    // Firebase Admin SDK로 토큰 검증
    const decodedToken: DecodedIdToken = await auth.verifyIdToken(idToken);
    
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
    
    next();
    
  } catch (error) {
    
    // 토큰 검증 실패 시에도 req.user를 null로 설정하고 계속 진행
    // 각 라우트에서 필요에 따라 인증 여부를 확인
    req.user = null;
    
    // 특정 Firebase 오류에 대한 상세한 처리
    if (error instanceof Error) {
      if (error.message.includes('Token expired')) {
      } else if (error.message.includes('Token revoked')) {
      } else if (error.message.includes('Invalid token')) {
      }
    }
    
    next();
  }
};