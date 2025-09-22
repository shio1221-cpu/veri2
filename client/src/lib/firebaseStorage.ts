import { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject } from "firebase/storage";
import { auth } from "./firebase";

// Firebase Storage 인스턴스 가져오기 (auth에서 앱 인스턴스 사용)
const getStorageInstance = () => {
  return getStorage(auth.app);
};

// 파일 크기 제한
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB (기본값)
const ADMIN_MAX_FILE_SIZE = 1 * 1024 * 1024; // 1MB (관리자용: 브랜드 로고, 제품 이미지)

export interface UploadImageOptions {
  folder: string; // 이미지 저장할 폴더 (예: 'profiles', 'reviews', 'products', 'brands')
  userId?: string; // 사용자 ID (옵션)
  filename?: string; // 사용자 정의 파일명 (옵션)
  onProgress?: (progress: number) => void; // 진행률 콜백 함수
}

export interface UploadImageResult {
  downloadURL: string;
  filename: string;
  path: string;
}

export const imageUploadHelpers = {
  allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'],
  maxFileSize: MAX_FILE_SIZE,
  adminMaxFileSize: ADMIN_MAX_FILE_SIZE,
  
  formatFileSize: (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },

  validateImageFile: (file: File, isAdminUpload: boolean = false): void => {
    if (!imageUploadHelpers.allowedTypes.includes(file.type)) {
      throw new Error(`지원하지 않는 파일 형식입니다. 허용되는 형식: ${imageUploadHelpers.allowedTypes.join(', ')}`);
    }
    
    const maxSize = isAdminUpload ? imageUploadHelpers.adminMaxFileSize : imageUploadHelpers.maxFileSize;
    if (file.size > maxSize) {
      if (isAdminUpload) {
        throw new Error(`파일 크기가 초과되었습니다. 브랜드 로고 및 제품 이미지는 최대 ${imageUploadHelpers.formatFileSize(maxSize)} 이하로 업로드해주세요.`);
      } else {
        throw new Error(`파일 크기가 너무 큽니다. 최대 크기: ${imageUploadHelpers.formatFileSize(maxSize)}`);
      }
    }
  }
};

/**
 * Firebase Cloud Storage에 이미지 업로드
 * @param file - 업로드할 파일
 * @param options - 업로드 옵션
 * @returns 업로드된 이미지의 다운로드 URL과 메타데이터
 */
export async function uploadImageToStorage(
  file: File,
  options: UploadImageOptions
): Promise<UploadImageResult> {
  try {
    // 관리자 업로드 여부 확인 (products, brands 폴더)
    const isAdminUpload = options.folder === 'products' || options.folder === 'brands';
    
    // 파일 유효성 검사
    imageUploadHelpers.validateImageFile(file, isAdminUpload);

    // 사용자 인증 확인
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('사용자가 로그인되지 않았습니다.');
    }

    // 파일명 생성 (타임스탬프 + 랜덤 문자열 + 원본 확장자)
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 15);
    const fileExtension = file.name.split('.').pop() || 'jpg';
    const fileName = options.filename || `${timestamp}_${randomString}.${fileExtension}`;

    // 저장 경로 생성
    const userId = options.userId || currentUser.uid;
    
    // 폴더별 경로 설정 (보안 규칙과 일치)
    let storagePath: string;
    if (options.folder === 'reviews') {
      storagePath = `reviews/${userId}/${fileName}`; // 크루용: /reviews/{userId}/
    } else {
      storagePath = `${options.folder}/${fileName}`; // 관리자용: /products/, /brands/
    }

    console.log('🔧 Firebase Storage 업로드 시작:', {
      originalName: file.name,
      fileName,
      storagePath,
      fileSize: file.size,
      fileType: file.type,
      currentUser: currentUser?.uid,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebasestorage.app`
    });

    // Firebase Storage 참조 생성
    const storage = getStorageInstance();
    const storageRef = ref(storage, storagePath);

    // Firebase Storage에 업로드 (진행률 추적)
    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
      customMetadata: {
        originalName: file.name,
        uploadedBy: currentUser?.uid || 'anonymous',
        uploadedAt: new Date().toISOString()
      }
    });

    const snapshot = await new Promise<any>((resolve, reject) => {
      // 30초 타임아웃 설정
      const timeout = setTimeout(() => {
        uploadTask.cancel();
        reject(new Error('업로드 시간이 초과되었습니다. 네트워크 연결을 확인하고 다시 시도해주세요.'));
      }, 30000);

      uploadTask.on('state_changed',
        (snapshot) => {
          // 진행률 계산 및 콜백 호출
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          if (options.onProgress) {
            options.onProgress(Math.round(progress));
          }
        },
        (error) => {
          clearTimeout(timeout);
          reject(error);
        },
        () => {
          clearTimeout(timeout);
          resolve(uploadTask.snapshot);
        }
      );
    });

    console.log('✅ Firebase Storage 업로드 완료:', (snapshot as any).metadata.fullPath);

    // 다운로드 URL 가져오기
    const downloadURL = await getDownloadURL((snapshot as any).ref);

    console.log('✅ 다운로드 URL 생성 완료:', downloadURL);

    return {
      downloadURL,
      filename: fileName,
      path: storagePath
    };

  } catch (error: any) {
    console.error('❌ Firebase Storage 업로드 에러 상세:', {
      error,
      code: error?.code,
      message: error?.message,
      name: error?.name,
      currentUser: auth.currentUser?.uid,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID
    });
    
    // 진행률을 0%로 리셋
    if (options.onProgress) {
      options.onProgress(0);
    }
    
    if (error.code === 'storage/unauthorized') {
      throw new Error('업로드 권한이 없습니다. Firebase Storage 보안 규칙을 확인하거나 다시 로그인해주세요.');
    } else if (error.code === 'storage/canceled') {
      throw new Error('업로드가 취소되었습니다.');
    } else if (error.code === 'storage/retry-limit-exceeded') {
      throw new Error('네트워크 연결이 불안정합니다. 잠시 후 다시 시도해주세요.');
    } else if (error.code === 'storage/unknown') {
      throw new Error(`알 수 없는 Firebase Storage 오류가 발생했습니다: ${error.message}`);
    } else if (error.code === 'storage/invalid-url' || error.code === 'storage/invalid-default-bucket') {
      throw new Error('Firebase Storage 설정 오류입니다. 스토리지 버킷이 올바르게 설정되었는지 확인해주세요.');
    } else if (error.message && error.message.includes('업로드 시간이 초과')) {
      throw error; // 타임아웃 에러는 그대로 전달
    }
    
    // 기본 오류 메시지에 더 많은 정보 포함
    throw new Error(`Firebase Storage 업로드 실패: ${error.message || error.code || '알 수 없는 오류'}`);
  }
}

/**
 * Firebase Cloud Storage에서 이미지 삭제
 * @param imagePath - 삭제할 이미지의 저장 경로
 */
export async function deleteImageFromStorage(imagePath: string): Promise<void> {
  // 사용자 인증 확인
  const user = auth.currentUser;
  if (!user) {
    throw new Error('사용자가 로그인되지 않았습니다.');
  }

  try {
    console.log('🔧 Firebase Storage 이미지 삭제 시작:', imagePath);

    // Firebase Storage 참조 생성
    const storage = getStorageInstance();
    const storageRef = ref(storage, imagePath);

    // 이미지 삭제
    await deleteObject(storageRef);

    console.log('✅ Firebase Storage 이미지 삭제 완료:', imagePath);

  } catch (error) {
    console.error('❌ Firebase Storage 이미지 삭제 에러:', error);
    throw new Error(`이미지 삭제에 실패했습니다: ${(error as Error).message}`);
  }
}