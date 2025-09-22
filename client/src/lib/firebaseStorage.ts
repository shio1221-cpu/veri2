import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { auth } from "./firebase";

// Firebase Storage 인스턴스 가져오기 (auth에서 앱 인스턴스 사용)
const getStorageInstance = () => {
  return getStorage(auth.app);
};

export interface UploadImageOptions {
  folder: string; // 이미지 저장할 폴더 (예: 'profiles', 'reviews', 'products')
  userId?: string; // 사용자 ID (옵션)
  filename?: string; // 사용자 정의 파일명 (옵션)
}

export interface UploadImageResult {
  downloadURL: string;
  filename: string;
  path: string;
}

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
  // 사용자 인증 확인
  const user = auth.currentUser;
  if (!user) {
    throw new Error('사용자가 로그인되지 않았습니다.');
  }

  // 파일 유효성 검사
  if (!file.type.startsWith('image/')) {
    throw new Error('이미지 파일만 업로드 가능합니다.');
  }

  // 파일 크기 제한 (10MB)
  const maxSize = 10 * 1024 * 1024; // 10MB
  if (file.size > maxSize) {
    throw new Error('파일 크기는 10MB 이하여야 합니다.');
  }

  try {
    // 파일명 생성 (타임스탬프 + 랜덤 문자열 + 원본 확장자)
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 15);
    const fileExtension = file.name.split('.').pop() || 'jpg';
    const fileName = options.filename || `${timestamp}_${randomString}.${fileExtension}`;

    // 저장 경로 생성
    const userId = options.userId || user.uid;
    const storagePath = `${options.folder}/${userId}/${fileName}`;

    console.log('🔧 Firebase Storage 업로드 시작:', {
      originalName: file.name,
      fileName,
      storagePath,
      fileSize: file.size,
      fileType: file.type
    });

    // Firebase Storage 참조 생성
    const storage = getStorageInstance();
    const storageRef = ref(storage, storagePath);

    // 파일 업로드
    const snapshot = await uploadBytes(storageRef, file, {
      contentType: file.type,
      customMetadata: {
        'uploaded-by': user.uid,
        'uploaded-at': new Date().toISOString(),
        'original-name': file.name
      }
    });

    console.log('✅ Firebase Storage 업로드 완료:', snapshot.metadata.fullPath);

    // 다운로드 URL 가져오기
    const downloadURL = await getDownloadURL(snapshot.ref);

    console.log('✅ 다운로드 URL 생성 완료:', downloadURL);

    return {
      downloadURL,
      filename: fileName,
      path: storagePath
    };

  } catch (error) {
    console.error('❌ Firebase Storage 업로드 에러:', error);
    throw new Error(`이미지 업로드에 실패했습니다: ${(error as Error).message}`);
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

/**
 * 다운로드 URL에서 저장 경로 추출
 * @param downloadURL - Firebase Storage 다운로드 URL
 * @returns 저장 경로
 */
export function extractPathFromDownloadURL(downloadURL: string): string | null {
  try {
    const url = new URL(downloadURL);
    const pathMatch = url.pathname.match(/\/o\/(.+?)\?/);
    return pathMatch ? decodeURIComponent(pathMatch[1]) : null;
  } catch (error) {
    console.error('❌ 다운로드 URL 파싱 에러:', error);
    return null;
  }
}

/**
 * 이미지 업로드를 위한 유틸리티 함수들
 */
export const imageUploadHelpers = {
  // 허용된 이미지 타입
  allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  
  // 파일 유효성 검사
  validateImageFile: (file: File) => {
    if (!imageUploadHelpers.allowedTypes.includes(file.type)) {
      throw new Error('JPEG, PNG, WebP, GIF 형식의 이미지만 업로드 가능합니다.');
    }
    
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      throw new Error('파일 크기는 10MB 이하여야 합니다.');
    }
    
    return true;
  },
  
  // 파일 크기를 읽기 쉬운 형태로 변환
  formatFileSize: (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
};