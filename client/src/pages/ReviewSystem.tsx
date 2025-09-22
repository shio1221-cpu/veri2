import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ImageUpload } from "@/components/ui/image-upload";
import { ArrowLeft, Package, Star, Upload, Loader2, Send } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const createReviewSchema = (t: any) => z.object({
  overallRating: z.number().min(1).max(5),
  recommendation: z.enum(["definitely", "probably", "maybe", "no"]),
  colorPayoff: z.string().optional(),
  longevity: z.string().optional(),
  textureDescription: z.string().min(1, t('review.form.textureDescription')),
  overallReview: z.string().min(10, t('review.form.detailedReview')),
});

type ReviewForm = z.infer<ReturnType<typeof createReviewSchema>>;

export default function ReviewSystem() {
  const { assignmentId } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [rating, setRating] = useState(0);
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);

  const { data: assignment, isLoading } = useQuery({
    queryKey: ["/api/crew/campaigns", assignmentId],
    retry: false,
  });

  const form = useForm<ReviewForm>({
    resolver: zodResolver(createReviewSchema(t)),
    defaultValues: {
      overallRating: 0,
      recommendation: "maybe",
      colorPayoff: "",
      longevity: "",
      textureDescription: "",
      overallReview: "",
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async (reviewData: ReviewForm) => {
      return await apiRequest("POST", "/api/crew/submit-review", {
        assignmentId,
        productId: (assignment as any)?.campaign?.productId,
        ...reviewData,
        photoUrls: uploadedPhotos,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crew/campaigns"] });
      toast({
        title: t('msg.reviewSubmitted.title', {}, 'Review Submitted'),
        description: t('msg.reviewSubmitted.desc', {}, 'Your review has been submitted successfully!'),
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 1500);
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: t('msg.unauthorized.title', {}, 'Unauthorized'),
          description: t('msg.unauthorized.desc', {}, 'You are logged out. Logging in again...'),
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: t('msg.reviewFailed.title', {}, 'Review Error'),
        description: t('msg.reviewFailed.desc', {}, 'Failed to submit review. Please try again.'),
        variant: "destructive",
      });
    },
  });

  const handleImageUpload = (imageUrl: string, imageType: 'before-after' | 'product') => {
    if (imageUrl) {
      setUploadedPhotos(prev => [...prev, imageUrl]);
      toast({
        title: t('msg.photoUploaded.title', {}, 'Photo Uploaded'),
        description: t('msg.photoUploaded.desc', {}, 'Photo uploaded successfully!'),
      });
    }
  };

  const onSubmit = (data: ReviewForm) => {
    if (rating === 0) {
      toast({
        title: t('msg.ratingRequired.title', {}, 'Rating Required'),
        description: t('msg.ratingRequired.desc', {}, 'Please provide an overall rating'),
        variant: "destructive",
      });
      return;
    }

    reviewMutation.mutate({
      ...data,
      overallRating: rating,
    });
  };

  const handleStarClick = (selectedRating: number) => {
    setRating(selectedRating);
    form.setValue("overallRating", selectedRating);
  };

  const getRatingText = (rating: number) => {
    const texts = [
      t('review.rating.clickToRate', {}, 'Click to rate'),
      t('review.rating.poor', {}, 'Poor'),
      t('review.rating.fair', {}, 'Fair'),
      t('review.rating.good', {}, 'Good'),
      t('review.rating.veryGood', {}, 'Very Good'),
      t('review.rating.excellent', {}, 'Excellent')
    ];
    return texts[rating] || t('review.rating.clickToRate', {}, 'Click to rate');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">{t('review.errors.campaignNotFound', {}, 'Campaign Not Found')}</h1>
          <p className="text-muted-foreground mb-4">{t('review.errors.campaignNotFoundDesc', {}, 'The campaign you are looking for could not be found.')}</p>
          <Button onClick={() => window.location.href = "/"} data-testid="button-back-home">
            {t('review.buttons.backToDashboard', {}, 'Back to Dashboard')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="bg-card border-b border-border sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16">
            <Button
              variant="ghost"
              onClick={() => window.location.href = "/"}
              className="mr-4"
              data-testid="button-back"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              {t('common.back', {}, 'Back')}
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-primary" data-testid="brand-logo">VeriCrew</h1>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-page-title">
            {t('review.page.title', {}, 'Submit Your Review')}
          </h1>
          <p className="text-muted-foreground" data-testid="text-page-description">
            {t('review.page.description', {}, 'Share your experience with this product')}
          </p>
          
          {/* Product Info Card */}
          <Card className="mt-6 bg-muted/25">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-primary/20 rounded-lg flex items-center justify-center">
                  <Package className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-foreground" data-testid="text-product-name">
                    {(assignment as any)?.campaign?.name || t('review.default.productCampaign', {}, 'Product Campaign')}
                  </h2>
                  <p className="text-muted-foreground" data-testid="text-product-description">
                    {t('review.default.beautyProductTesting', {}, 'Beauty product testing campaign')}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1" data-testid="text-testing-period">
                    Testing period: {(assignment as any)?.campaign?.testingPeriodDays || 14} days
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card>
            <CardContent className="p-8 space-y-8">
              {/* Overall Rating */}
              <div>
                <label className="block text-lg font-semibold text-foreground mb-4" data-testid="label-rating">
                  {t('review.labels.overallRating', {}, 'Overall Rating')}
                </label>
                <div className="flex items-center space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => handleStarClick(star)}
                      className={`transition-colors ${
                        star <= rating ? "text-yellow-400" : "text-gray-300"
                      } hover:text-yellow-400`}
                      data-testid={`star-${star}`}
                    >
                      <Star className="h-8 w-8" fill={star <= rating ? "currentColor" : "none"} />
                    </button>
                  ))}
                  <span className="ml-4 text-muted-foreground" data-testid="rating-text">
                    {getRatingText(rating)}
                  </span>
                </div>
              </div>

              {/* Detailed Questions */}
              <div className="space-y-6">
                {/* Color Payoff Question */}
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-3" data-testid="label-color-payoff">
                    How would you describe the color payoff?
                  </label>
                  <div className="space-y-2">
                    {[
                      { value: "excellent", label: "Excellent - Highly pigmented, vibrant colors" },
                      { value: "good", label: "Good - Nice color with some buildable coverage" },
                      { value: "average", label: "Average - Requires multiple layers for desired intensity" },
                      { value: "poor", label: "Poor - Colors appear faded or chalky" },
                    ].map((option) => (
                      <label
                        key={option.value}
                        className="flex items-center p-3 border border-input rounded-lg cursor-pointer hover:bg-muted/25"
                        data-testid={`option-color-payoff-${option.value}`}
                      >
                        <input
                          type="radio"
                          {...form.register("colorPayoff")}
                          value={option.value}
                          className="mr-3"
                        />
                        <span className="text-sm">{option.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Longevity Question */}
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-3" data-testid="label-longevity">
                    How long did the product last throughout the day?
                  </label>
                  <div className="space-y-2">
                    {[
                      { value: "allDay", label: "All day (8+ hours) without fading" },
                      { value: "mostDay", label: "Most of the day (6-8 hours) with minimal fading" },
                      { value: "halfDay", label: "Half day (4-6 hours) before noticeable fading" },
                      { value: "fewHours", label: "Few hours (2-4 hours) before significant fading" },
                    ].map((option) => (
                      <label
                        key={option.value}
                        className="flex items-center p-3 border border-input rounded-lg cursor-pointer hover:bg-muted/25"
                        data-testid={`option-longevity-${option.value}`}
                      >
                        <input
                          type="radio"
                          {...form.register("longevity")}
                          value={option.value}
                          className="mr-3"
                        />
                        <span className="text-sm">{option.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Texture Description */}
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-3" data-testid="label-texture">
                    Describe the texture and blendability
                  </label>
                  <Textarea
                    {...form.register("textureDescription")}
                    rows={4}
                    placeholder={t('review.form.texturePlaceholder', {}, 'Share your thoughts on how the product felt and blended...')}
                    data-testid="textarea-texture"
                  />
                  {form.formState.errors.textureDescription && (
                    <p className="text-destructive text-sm mt-1" data-testid="error-texture">
                      {form.formState.errors.textureDescription.message}
                    </p>
                  )}
                </div>

                {/* Recommendation */}
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-3" data-testid="label-recommendation">
                    Would you recommend this product to others?
                  </label>
                  <div className="space-y-2">
                    {[
                      { value: "definitely", label: "Definitely - Would highly recommend" },
                      { value: "probably", label: "Probably - Good product with minor reservations" },
                      { value: "maybe", label: "Maybe - Depends on individual preferences" },
                      { value: "no", label: "No - Would not recommend" },
                    ].map((option) => (
                      <label
                        key={option.value}
                        className="flex items-center p-3 border border-input rounded-lg cursor-pointer hover:bg-muted/25"
                        data-testid={`option-recommendation-${option.value}`}
                      >
                        <input
                          type="radio"
                          {...form.register("recommendation")}
                          value={option.value}
                          className="mr-3"
                        />
                        <span className="text-sm">{option.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Overall Review */}
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-3" data-testid="label-overall-review">
                    Overall Review
                  </label>
                  <Textarea
                    {...form.register("overallReview")}
                    rows={6}
                    placeholder={t('review.form.overallPlaceholder', {}, 'Please share your detailed experience with this product. Include what you liked, didn\'t like, and any tips for other users...')}
                    data-testid="textarea-overall-review"
                  />
                  {form.formState.errors.overallReview && (
                    <p className="text-destructive text-sm mt-1" data-testid="error-overall-review">
                      {form.formState.errors.overallReview.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Photo Upload Section */}
              <div>
                <label className="block text-lg font-semibold text-foreground mb-4" data-testid="label-photos">
                  Upload Photos
                </label>
                <p className="text-sm text-muted-foreground mb-4" data-testid="text-photo-instructions">
                  Please upload high-quality photos showing your experience with the product
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium text-foreground mb-3">Before/After Photos</h4>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Before photo:</p>
                        <ImageUpload
                          value=""
                          onChange={(imageUrl) => handleImageUpload(imageUrl || "", 'before-after')}
                          uploadOptions={{
                            folder: "reviews",
                            userId: user?.id,
                          }}
                          buttonText="Upload Before Photo"
                          dragText="Drag before photo here or click to upload"
                          previewSize="md"
                          data-testid="uploader-before"
                        />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground mb-2">After photo:</p>
                        <ImageUpload
                          value=""
                          onChange={(imageUrl) => handleImageUpload(imageUrl || "", 'before-after')}
                          uploadOptions={{
                            folder: "reviews",
                            userId: user?.id,
                          }}
                          buttonText="Upload After Photo"
                          dragText="Drag after photo here or click to upload"
                          previewSize="md"
                          data-testid="uploader-after"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium text-foreground mb-3">Product Photos</h4>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Product in packaging:</p>
                        <ImageUpload
                          value=""
                          onChange={(imageUrl) => handleImageUpload(imageUrl || "", 'product')}
                          uploadOptions={{
                            folder: "reviews",
                            userId: user?.id,
                          }}
                          buttonText="Upload Package Photo"
                          dragText="Drag product package photo here or click to upload"
                          previewSize="md"
                          data-testid="uploader-package"
                        />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Product swatch/texture:</p>
                        <ImageUpload
                          value=""
                          onChange={(imageUrl) => handleImageUpload(imageUrl || "", 'product')}
                          uploadOptions={{
                            folder: "reviews",
                            userId: user?.id,
                          }}
                          buttonText="Upload Swatch Photo"
                          dragText="Drag swatch photo here or click to upload"
                          previewSize="md"
                          data-testid="uploader-swatch"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {uploadedPhotos.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm text-accent" data-testid="text-uploaded-count">
                      {uploadedPhotos.length} photo(s) uploaded
                    </p>
                  </div>
                )}
              </div>
            </CardContent>

            {/* Form Actions */}
            <div className="p-8 border-t border-border bg-muted/25">
              <div className="flex items-center justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => window.location.href = "/"}
                  data-testid="button-save-draft"
                >
                  Save as Draft
                </Button>
                <Button
                  type="submit"
                  disabled={reviewMutation.isPending}
                  className="bg-primary text-primary-foreground"
                  data-testid="button-submit-review"
                >
                  {reviewMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Submit Review
                    </>
                  )}
                </Button>
              </div>
            </div>
          </Card>
        </form>
      </div>
    </div>
  );
}
