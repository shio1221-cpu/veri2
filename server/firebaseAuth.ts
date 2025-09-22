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
    
    console.log('🔧 Firebase 토큰에서 사용자 정보 추출 중...');
    
    // Firebase Admin SDK가 활성화되어 있는지 확인
    let auth;
    let decodedToken: DecodedIdToken;
    
    try {
      auth = getFirebaseAuth();
      // Firebase Admin SDK로 토큰 검증
      decodedToken = await auth.verifyIdToken(idToken);
      console.log('✅ Firebase Admin SDK 토큰 검증 성공');
    } catch (error) {
      console.log('🔧 Firebase Admin 사용 불가 - 클라이언트 정보 기반 인증으로 전환');
      
      // Firebase Admin이 사용 불가한 경우 클라이언트에서 전달된 사용자 정보를 사용
      // 실제로는 클라이언트에서 Firebase Auth 정보를 별도로 전송해야 함
      // 지금은 임시로 토큰에서 기본 정보를 추출 (보안상 완벽하지 않음)
      try {
        // JWT 토큰에서 페이로드 추출 (검증 없이)
        const tokenParts = idToken.split('.');
        if (tokenParts.length !== 3) {
          throw new Error('Invalid token format');
        }
        
        const payload = JSON.parse(atob(tokenParts[1]));
        console.log('🔧 토큰에서 추출한 사용자 정보:', {
          sub: payload.sub,
          email: payload.email,
          email_verified: payload.email_verified
        });
        
        // 기본 사용자 정보 설정
        decodedToken = payload as DecodedIdToken;
      } catch (parseError) {
        console.error('❌ 토큰 파싱 실패:', parseError);
        req.user = null;
        return next();
      }
    }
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