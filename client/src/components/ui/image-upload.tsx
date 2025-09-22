import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { X, Upload, Image as ImageIcon, AlertCircle } from "lucide-react";
import { uploadImageToStorage, imageUploadHelpers, type UploadImageOptions } from "@/lib/firebaseStorage";
import { useToast } from "@/hooks/use-toast";

export interface ImageUploadProps {
  /** 업로드된 이미지 URL */
  value?: string;
  /** 이미지 변경 시 호출되는 콜백 */
  onChange: (imageUrl: string | null) => void;
  /** 업로드 옵션 */
  uploadOptions: UploadImageOptions;
  /** 업로드 버튼 텍스트 */
  buttonText?: string;
  /** 드래그 영역 텍스트 */
  dragText?: string;
  /** 비활성화 상태 */
  disabled?: boolean;
  /** 이미지 미리보기 크기 */
  previewSize?: "sm" | "md" | "lg";
  /** 다중 이미지 업로드 지원 (향후 확장용) */
  multiple?: boolean;
}

export function ImageUpload({
  value,
  onChange,
  uploadOptions,
  buttonText = "이미지 업로드",
  dragText = "이미지를 드래그하거나 클릭하여 업로드하세요",
  disabled = false,
  previewSize = "md",
  multiple = false
}: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const previewSizes = {
    sm: "w-20 h-20",
    md: "w-32 h-32", 
    lg: "w-48 h-48"
  };

  const handleFileSelect = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    const file = files[0]; // 현재는 단일 파일만 지원

    try {
      // 관리자 업로드 여부 확인 (products, brands 폴더)
      const isAdminUpload = uploadOptions.folder === 'products' || uploadOptions.folder === 'brands';
      
      // 파일 유효성 검사
      imageUploadHelpers.validateImageFile(file, isAdminUpload);

      setIsUploading(true);
      setUploadProgress(0);
      
      // Firebase Storage CORS 에러 임시 해결: 업로드 비활성화
      console.warn('⚠️ Firebase Storage CORS 에러로 인해 이미지 업로드가 일시적으로 비활성화되었습니다.');
      
      // 예상 업로드 시간 시뮬레이션 (2초)
      for (let i = 0; i <= 100; i += 20) {
        setUploadProgress(i);
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      // 에러 발생 시뮬레이션
      throw new Error('Firebase Storage CORS 에러: 네트워크 설정을 확인해주세요. 현재 이미지 업로드가 일시적으로 비활성화되었습니다.');

      console.log('🔧 이미지 업로드 시작:', {
        name: file.name,
        size: imageUploadHelpers.formatFileSize(file.size),
        type: file.type
      });

      // Firebase Storage에 업로드 (진행률 콜백 추가)
      const result = await uploadImageToStorage(file, {
        ...uploadOptions,
        onProgress: (progress) => {
          setUploadProgress(progress);
        }
      });

      console.log('✅ 이미지 업로드 성공:', result);

      // 업로드된 이미지 URL을 부모 컴포넌트에 전달
      onChange(result.downloadURL);

      setUploadProgress(100);

      toast({
        title: "이미지 업로드 완료",
        description: `${file.name}이 성공적으로 업로드되었습니다.`,
      });

    } catch (error) {
      console.error('❌ 이미지 업로드 에러:', error);
      
      toast({
        title: "이미지 업로드 실패",
        description: `${(error as Error).message} 이미지 없이 계속 진행하시려면 다른 필드를 작성하세요.`,
        variant: "destructive",
      });
      
      // 에러 발생 시에도 빈 값으로 설정하여 폼 제출이 가능하도록 함
      onChange("");
      
      // CORS 에러 시 Firebase Storage 설정 안내
      console.log('📝 Firebase Storage CORS 설정 안내:');
      console.log('1. Firebase Console에서 Storage 설정 확인');
      console.log('2. CORS 규칙 설정 확인');
      console.log('3. 버클어 도메인 허용 설정 확인');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      // 파일 입력 초기화
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [onChange, uploadOptions, toast]);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);

    if (disabled || isUploading) return;

    const files = e.dataTransfer.files;
    handleFileSelect(files);
  }, [disabled, isUploading, handleFileSelect]);

  const handleClick = useCallback(() => {
    if (disabled || isUploading) return;
    fileInputRef.current?.click();
  }, [disabled, isUploading]);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    handleFileSelect(e.target.files);
  }, [handleFileSelect]);

  const handleRemoveImage = useCallback(() => {
    onChange(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [onChange]);

  return (
    <div className="space-y-4">
      {/* 현재 이미지 미리보기 */}
      {value && (
        <div className="relative inline-block">
          <img
            src={value}
            alt="업로드된 이미지"
            className={`${previewSizes[previewSize]} object-cover rounded-lg border-2 border-gray-200 dark:border-gray-700`}
            data-testid="uploaded-image-preview"
          />
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="absolute -top-2 -right-2 w-6 h-6 rounded-full p-0"
            onClick={handleRemoveImage}
            disabled={disabled || isUploading}
            data-testid="button-remove-image"
          >
            <X className="w-3 h-3" />
          </Button>
        </div>
      )}

      {/* 업로드 영역 */}
      <Card 
        className={`
          border-2 border-dashed transition-colors cursor-pointer
          ${dragOver ? 'border-primary bg-primary/5' : 'border-gray-300 dark:border-gray-600'}
          ${disabled || isUploading ? 'opacity-50 cursor-not-allowed' : 'hover:border-primary'}
        `}
        onClick={handleClick}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        data-testid="image-upload-area"
      >
        <CardContent className="flex flex-col items-center justify-center p-6 text-center">
          {isUploading ? (
            <div className="w-full space-y-4">
              <div className="flex flex-col items-center space-y-2">
                <Upload className="w-8 h-8 text-primary animate-bounce" />
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  이미지 업로드 중...
                </p>
              </div>
              <Progress value={uploadProgress} className="w-full" />
              <p className="text-xs text-gray-500">
                {uploadProgress}% 완료
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <ImageIcon className="w-8 h-8 text-gray-400 mx-auto" />
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {dragText}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                data-testid="button-select-image"
              >
                {buttonText}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 파일 입력 (숨김) */}
      <input
        ref={fileInputRef}
        type="file"
        accept={imageUploadHelpers.allowedTypes.join(',')}
        multiple={multiple}
        onChange={handleFileInputChange}
        className="hidden"
        disabled={disabled || isUploading}
        data-testid="file-input"
      />

      {/* 업로드 가이드 */}
      <div className="flex items-start space-x-2 text-xs text-gray-500 dark:text-gray-400">
        <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
        <div>
          <p>• JPEG, PNG, WebP, GIF 형식 지원</p>
          {uploadOptions.folder === 'products' || uploadOptions.folder === 'brands' ? (
            <>
              <p>• 최대 파일 크기: 1MB (브랜드 로고/제품 이미지)</p>
              <p>• 권장 크기: 500x500px 이하</p>
            </>
          ) : (
            <>
              <p>• 최대 파일 크기: 5MB</p>
              <p>• 고해상도 이미지 권장</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}