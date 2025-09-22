import { useState } from "react";
import type { UploadResult } from "@uppy/core";
import { ObjectUploader } from "@/components/ObjectUploader";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Upload, X, CheckCircle, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ReplitImageUploadProps {
  value?: string;
  onChange: (imageUrl: string) => void;
  uploadType: "products" | "brands" | "reviews";
  maxFileSize?: number;
  buttonText?: string;
  dragText?: string;
  previewSize?: "sm" | "md" | "lg";
  className?: string;
  "data-testid"?: string;
}

/**
 * Enhanced image upload component using Replit's App Storage
 * Features:
 * - Uses Replit's Object Storage for reliable uploads
 * - Shows upload progress and status
 * - Provides fallback options when upload fails
 * - Supports different upload types (products, brands, reviews)
 * - Shows image preview when available
 */
export function ReplitImageUpload({
  value,
  onChange,
  uploadType,
  maxFileSize = 5 * 1024 * 1024, // 5MB default
  buttonText,
  dragText,
  previewSize = "md",
  className = "",
  "data-testid": testId,
}: ReplitImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const { toast } = useToast();

  // Size mapping for previews
  const sizeClasses = {
    sm: "w-20 h-20",
    md: "w-32 h-32", 
    lg: "w-48 h-48"
  };

  const getUploadParameters = async () => {
    try {
      console.log("🔧 Replit App Storage: 업로드 URL 요청 중...");
      
      const response = await apiRequest("POST", "/api/objects/upload", {});
      console.log("✅ Replit App Storage: 업로드 URL 받음:", response);
      
      return {
        method: "PUT" as const,
        url: (response as any).uploadURL,
      };
    } catch (error) {
      console.error("❌ Replit App Storage: 업로드 URL 요청 실패:", error);
      throw new Error("업로드 URL을 가져오는데 실패했습니다.");
    }
  };

  const handleUploadComplete = async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    try {
      console.log("🔧 업로드 완료, ACL 정책 설정 중...", result);
      
      if (result.successful && result.successful.length > 0) {
        const uploadedFile = result.successful[0];
        const uploadURL = (uploadedFile as any).uploadURL;
        
        console.log("🔧 업로드된 파일 URL:", uploadURL);
        
        // Set ACL policy for the uploaded image
        const endpoint = uploadType === "products" ? "/api/product-images" : 
                        uploadType === "brands" ? "/api/brand-images" :
                        "/api/review-photos";
                        
        const response = await apiRequest("PUT", endpoint, {
          [uploadType === "reviews" ? "photoURL" : "imageURL"]: uploadURL
        });
        
        console.log("✅ ACL 정책 설정 완료:", response);
        
        // Update form with the object path
        onChange((response as any).objectPath);
        setUploadSuccess(true);
        setUploadError(null);
        
        toast({
          title: "이미지 업로드 성공",
          description: "이미지가 성공적으로 업로드되었습니다.",
        });
        
        // Reset success state after 3 seconds
        setTimeout(() => setUploadSuccess(false), 3000);
      }
    } catch (error) {
      console.error("❌ ACL 정책 설정 실패:", error);
      const errorMessage = "이미지 업로드 후 설정에 실패했습니다.";
      setUploadError(errorMessage);
      
      toast({
        title: "업로드 오류",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const clearImage = () => {
    onChange("");
    setUploadError(null);
    setUploadSuccess(false);
  };

  const getStatusIcon = () => {
    if (isUploading) return <Upload className="h-4 w-4 animate-pulse" />;
    if (uploadSuccess) return <CheckCircle className="h-4 w-4 text-green-500" />;
    if (uploadError) return <AlertCircle className="h-4 w-4 text-red-500" />;
    return <Upload className="h-4 w-4" />;
  };

  const getStatusText = () => {
    if (isUploading) return "업로드 중...";
    if (uploadSuccess) return "업로드 완료!";
    if (uploadError) return "업로드 실패";
    return buttonText || "이미지 업로드";
  };

  return (
    <div className={`space-y-4 ${className}`} data-testid={testId}>
      {/* Current image preview */}
      {value && (
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className={`${sizeClasses[previewSize]} rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center`}>
              {value.startsWith('/objects/') ? (
                <img
                  src={value}
                  alt="업로드된 이미지"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    // If image fails to load, show placeholder
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className="text-gray-400 text-sm text-center p-2">
                  이미지 미리보기<br />사용 불가
                </div>
              )}
            </div>
            <div className="flex-1">
              <p className="font-medium">현재 이미지</p>
              <p className="text-sm text-muted-foreground">{value}</p>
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

      {/* Upload section */}
      <div className="space-y-3">
        <ObjectUploader
          maxNumberOfFiles={1}
          maxFileSize={maxFileSize}
          onGetUploadParameters={getUploadParameters}
          onComplete={handleUploadComplete}
          buttonClassName={`w-full ${uploadSuccess ? 'border-green-500 bg-green-50' : uploadError ? 'border-red-500 bg-red-50' : ''}`}
        >
          <div className="flex items-center gap-2">
            {getStatusIcon()}
            <span>{getStatusText()}</span>
          </div>
        </ObjectUploader>

        {/* Upload guidance */}
        <div className="text-sm text-muted-foreground space-y-1">
          <p>• 지원 형식: JPG, PNG, GIF</p>
          <p>• 최대 파일 크기: {Math.round(maxFileSize / 1024 / 1024)}MB</p>
          <p>• 권장 해상도: 1200x800px 이상</p>
          {uploadType === "products" && (
            <p>• 제품 이미지는 공개적으로 표시됩니다</p>
          )}
        </div>

        {/* Error message */}
        {uploadError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md">
            <div className="flex items-center gap-2 text-red-700">
              <AlertCircle className="h-4 w-4" />
              <span className="font-medium">업로드 오류</span>
            </div>
            <p className="text-red-600 text-sm mt-1">{uploadError}</p>
            <p className="text-red-600 text-sm mt-2">
              💡 이미지 없이도 제품 생성이 가능합니다. 나중에 이미지를 추가할 수 있습니다.
            </p>
          </div>
        )}

        {/* Success message */}
        {uploadSuccess && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-md">
            <div className="flex items-center gap-2 text-green-700">
              <CheckCircle className="h-4 w-4" />
              <span className="font-medium">업로드 성공</span>
            </div>
            <p className="text-green-600 text-sm mt-1">
              이미지가 성공적으로 업로드되어 설정되었습니다.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}