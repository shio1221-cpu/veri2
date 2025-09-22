import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Upload, X, CheckCircle, AlertCircle, ImageIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { uploadImageToStorage, imageUploadHelpers } from "@/lib/firebaseStorage";
import { useFirebaseAuth } from "@/hooks/useFirebaseAuth";

interface SimpleImageUploadProps {
  value?: string;
  onChange: (imageUrl: string) => void;
  uploadType: "products" | "brands" | "reviews";
  maxFileSize?: number;
  required?: boolean;
  className?: string;
  "data-testid"?: string;
}

/**
 * Simple drag-and-drop image upload component
 * Features:
 * - Easy drag-and-drop interface
 * - Click to select files
 * - Visual feedback and progress
 * - Clear error handling
 */
export function SimpleImageUpload({
  value,
  onChange,
  uploadType,
  maxFileSize = 1024 * 1024, // 1MB default
  required = false,
  className = "",
  "data-testid": testId,
}: SimpleImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user } = useFirebaseAuth();

  const handleFileUpload = useCallback(async (file: File) => {
    console.log("🔧 Firebase Storage 직접 업로드 시작:", file.name, file.size);
    
    // 사용자 인증 확인
    if (!user) {
      const errorMessage = "로그인이 필요합니다.";
      setUploadError(errorMessage);
      toast({
        title: "인증 오류",
        description: errorMessage,
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(false);
    setUploadProgress(0);

    try {
      // Firebase Storage 직접 업로드 (파일 검증 포함)
      const result = await uploadImageToStorage(file, {
        folder: uploadType, // "products", "brands", "reviews"
        // userId는 Firebase Storage에서 자동으로 auth.currentUser.uid를 사용
        onProgress: (progress) => {
          setUploadProgress(progress);
        }
      });
      
      console.log("✅ Firebase Storage 업로드 완료:", result);
      
      // 폼에 다운로드 URL 설정
      onChange(result.downloadURL);
      setUploadSuccess(true);
      setUploadError(null);
      
      toast({
        title: "업로드 성공",
        description: "이미지가 성공적으로 업로드되었습니다.",
      });
      
      // 성공 상태는 3초 후 리셋
      setTimeout(() => setUploadSuccess(false), 3000);
      
    } catch (error) {
      console.error("❌ Firebase Storage 업로드 실패:", error);
      const errorMessage = error instanceof Error ? error.message : "이미지 업로드에 실패했습니다.";
      setUploadError(errorMessage);
      
      toast({
        title: "업로드 실패",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  }, [user, uploadType, onChange, toast]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  }, [handleFileUpload]);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  }, [handleFileUpload]);

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const clearImage = useCallback(() => {
    onChange("");
    setUploadError(null);
    setUploadSuccess(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [onChange]);

  const getStatusIcon = () => {
    if (isUploading) return <Upload className="h-5 w-5 animate-pulse text-blue-500" />;
    if (uploadSuccess) return <CheckCircle className="h-5 w-5 text-green-500" />;
    if (uploadError) return <AlertCircle className="h-5 w-5 text-red-500" />;
    return <ImageIcon className="h-5 w-5 text-gray-400" />;
  };

  const getStatusText = () => {
    if (isUploading) return `업로드 중... ${uploadProgress}%`;
    if (uploadSuccess) return "업로드 완료!";
    if (uploadError) return "업로드 실패";
    return "이미지를 드래그하거나 클릭하여 업로드";
  };

  const getBorderStyle = () => {
    if (isDragOver) return "border-blue-500 border-2 bg-blue-50";
    if (uploadSuccess) return "border-green-500 border-2 bg-green-50";
    if (uploadError) return "border-red-500 border-2 bg-red-50";
    return "border-dashed border-2 border-gray-300 hover:border-gray-400";
  };

  return (
    <div className={`space-y-4 ${className}`} data-testid={testId}>
      {/* 현재 이미지 미리보기 */}
      {value && value.trim() && (
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className="w-24 h-24 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
              <img
                src={value}
                alt="업로드된 이미지"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
            <div className="flex-1">
              <p className="font-medium">현재 이미지</p>
              <p className="text-sm text-green-600 font-medium">✓ 이미지 업로드 완료</p>
              <Button
                variant="outline"
                size="sm"
                onClick={clearImage}
                className="mt-2"
                data-testid="button-clear-image"
              >
                <X className="h-4 w-4 mr-2" />
                이미지 제거
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* 드래그 앤 드롭 업로드 영역 */}
      <div
        className={`
          relative w-full h-32 rounded-lg transition-all duration-200 cursor-pointer
          flex flex-col items-center justify-center gap-2 p-4
          ${getBorderStyle()}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
        data-testid="dropzone-upload"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileInputChange}
          className="hidden"
          data-testid="input-file"
        />
        
        {getStatusIcon()}
        
        <div className="text-center w-full">
          <p className="text-sm font-medium">{getStatusText()}</p>
          <p className="text-xs text-muted-foreground mt-1">
            JPG, PNG, GIF 파일 • 최대 {Math.round(maxFileSize / 1024 / 1024)}MB • 권장 500x500픽셀
          </p>
          
          {/* 업로드 진행률 표시 */}
          {isUploading && (
            <div className="mt-3 w-full max-w-xs mx-auto">
              <Progress value={uploadProgress} className="h-2" />
            </div>
          )}
        </div>

        {isUploading && (
          <div className="absolute inset-0 bg-white/80 rounded-lg flex items-center justify-center">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-sm">업로드 중...</span>
            </div>
          </div>
        )}
      </div>

      {/* 오류 메시지 */}
      {uploadError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md">
          <div className="flex items-center gap-2 text-red-700">
            <AlertCircle className="h-4 w-4" />
            <span className="font-medium">업로드 오류</span>
          </div>
          <p className="text-red-600 text-sm mt-1">{uploadError}</p>
        </div>
      )}

      {/* 성공 메시지 */}
      {uploadSuccess && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-md">
          <div className="flex items-center gap-2 text-green-700">
            <CheckCircle className="h-4 w-4" />
            <span className="font-medium">업로드 성공</span>
          </div>
          <p className="text-green-600 text-sm mt-1">
            이미지가 성공적으로 업로드되었습니다.
          </p>
        </div>
      )}
    </div>
  );
}