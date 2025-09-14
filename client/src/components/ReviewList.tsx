import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useTranslation } from "@/lib/i18n";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { HelpfulVoteButton } from "@/components/ui/helpful-vote-button";
import { Star, Calendar, User, ChevronDown, ChevronUp, Package, RefreshCw } from "lucide-react";
import { format } from "date-fns";

export interface ReviewListProps {
  productId?: string;
  campaignId?: string;
  showTitle?: boolean;
  initialLimit?: number;
  className?: string;
}

type SortOption = 'newest' | 'helpful' | 'rating';

const SORT_OPTIONS: { value: SortOption; labelKey: string }[] = [
  { value: 'newest', labelKey: 'sort.newest' },
  { value: 'helpful', labelKey: 'sort.helpful' },
  { value: 'rating', labelKey: 'sort.rating' },
];

export function ReviewList({ 
  productId, 
  campaignId, 
  showTitle = true,
  initialLimit = 10,
  className 
}: ReviewListProps) {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [limit, setLimit] = useState(initialLimit);
  const [showAll, setShowAll] = useState(false);

  // Fetch reviews with user's vote status
  const { 
    data: reviews = [], 
    isLoading, 
    error,
    refetch 
  } = useQuery({
    queryKey: ['/api/reviews', { sortBy, limit: showAll ? 1000 : limit, productId, campaignId }],
    retry: false,
  });

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
        }`}
      />
    ));
  };

  const getRecommendationBadge = (recommendation: string) => {
    const variants = {
      definitely: 'bg-green-100 text-green-800',
      probably: 'bg-blue-100 text-blue-800',
      maybe: 'bg-yellow-100 text-yellow-800',
      no: 'bg-red-100 text-red-800',
    };
    
    const labels = {
      definitely: t('review.recommendation.definitely', {}, 'Definitely recommend'),
      probably: t('review.recommendation.probably', {}, 'Probably recommend'),
      maybe: t('review.recommendation.maybe', {}, 'Maybe recommend'),
      no: t('review.recommendation.no', {}, 'Would not recommend'),
    };

    return (
      <Badge 
        className={variants[recommendation as keyof typeof variants] || variants.maybe}
        data-testid={`badge-recommendation-${recommendation}`}
      >
        {labels[recommendation as keyof typeof labels] || recommendation}
      </Badge>
    );
  };

  const getUserInitials = (firstName?: string, lastName?: string) => {
    if (!firstName && !lastName) return 'U';
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
  };

  const displayedReviews = showAll ? reviews : reviews.slice(0, limit);
  const hasMoreReviews = reviews.length > limit;

  if (isLoading) {
    return (
      <div className={`space-y-4 ${className}`}>
        {showTitle && (
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-foreground">
              {t('reviews.loading', {}, 'Loading reviews...')}
            </h2>
          </div>
        )}
        {Array.from({ length: 3 }, (_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="flex items-start space-x-4">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-16 w-full" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-foreground mb-2">
          {t('reviews.error', {}, 'Failed to load reviews')}
        </h3>
        <Button onClick={() => refetch()} variant="outline" data-testid="button-retry-reviews">
          <RefreshCw className="h-4 w-4 mr-2" />
          {t('reviews.tryAgain', {}, 'Try Again')}
        </Button>
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-foreground mb-2">
          {t('reviews.empty', {}, 'No reviews yet')}
        </h3>
        <p className="text-muted-foreground">
          {t('reviews.emptyDesc', {}, 'Be the first to share your experience!')}
        </p>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header with title and sorting */}
      {showTitle && (
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h2 className="text-2xl font-bold text-foreground" data-testid="text-reviews-title">
            {t('reviews.title', {}, 'Reviews')} ({reviews.length})
          </h2>
          
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {t('sort.sortBy', {}, 'Sort by:')}
            </span>
            <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortOption)}>
              <SelectTrigger className="w-[150px]" data-testid="select-sort-reviews">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {t(option.labelKey, {}, option.value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {/* Reviews list */}
      <div className="space-y-4">
        {displayedReviews.map((review) => (
          <Card key={review.id} className="overflow-hidden" data-testid={`card-review-${review.id}`}>
            <CardContent className="p-6">
              <div className="flex items-start space-x-4">
                {/* User avatar and info */}
                <div className="flex-shrink-0">
                  <Avatar className="h-12 w-12">
                    <AvatarImage 
                      src={review.user?.profileImageUrl} 
                      alt={`${review.user?.firstName} ${review.user?.lastName}`}
                    />
                    <AvatarFallback>
                      {getUserInitials(review.user?.firstName, review.user?.lastName)}
                    </AvatarFallback>
                  </Avatar>
                </div>

                {/* Review content */}
                <div className="flex-1 space-y-3">
                  {/* User name and date */}
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center space-x-2">
                      <span className="font-semibold text-foreground" data-testid={`text-reviewer-name-${review.id}`}>
                        {review.user?.firstName} {review.user?.lastName?.[0]}.
                      </span>
                      {review.user?.skinType && (
                        <Badge variant="outline" className="text-xs">
                          {review.user.skinType}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4 mr-1" />
                      <span data-testid={`text-review-date-${review.id}`}>
                        {format(new Date(review.createdAt), 'MMM dd, yyyy')}
                      </span>
                    </div>
                  </div>

                  {/* Rating and recommendation */}
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center space-x-2">
                      <div className="flex items-center" data-testid={`rating-stars-${review.id}`}>
                        {renderStars(review.overallRating)}
                      </div>
                      <span className="text-sm font-medium">
                        {review.overallRating}/5
                      </span>
                    </div>
                    {getRecommendationBadge(review.recommendation)}
                  </div>

                  {/* Product info */}
                  {review.product && (
                    <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                      <Package className="h-4 w-4" />
                      <span data-testid={`text-product-name-${review.id}`}>
                        {review.product.name}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {review.product.category}
                      </Badge>
                    </div>
                  )}

                  {/* Review text */}
                  <div className="text-foreground leading-relaxed" data-testid={`text-review-content-${review.id}`}>
                    {review.overallReview}
                  </div>

                  {/* Review data (texture, color payoff, etc.) */}
                  {review.reviewData && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-muted-foreground">
                      {review.reviewData.colorPayoff && (
                        <div>
                          <span className="font-medium">Color Payoff:</span> {review.reviewData.colorPayoff}
                        </div>
                      )}
                      {review.reviewData.longevity && (
                        <div>
                          <span className="font-medium">Longevity:</span> {review.reviewData.longevity}
                        </div>
                      )}
                      {review.reviewData.textureDescription && (
                        <div className="col-span-full">
                          <span className="font-medium">Texture:</span> {review.reviewData.textureDescription}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Photos */}
                  {review.photoUrls && review.photoUrls.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto">
                      {review.photoUrls.map((url, index) => (
                        <img
                          key={index}
                          src={url}
                          alt={`Review photo ${index + 1}`}
                          className="h-20 w-20 object-cover rounded-lg border"
                          data-testid={`img-review-photo-${review.id}-${index}`}
                        />
                      ))}
                    </div>
                  )}

                  {/* Helpful vote button */}
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <HelpfulVoteButton
                      reviewId={review.id}
                      helpfulCount={review.helpfulCount}
                      hasVoted={review.hasVoted}
                      isOwnReview={review.user?.id === user?.id}
                      reviewAuthorId={review.user?.id}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Show more/less button */}
      {hasMoreReviews && (
        <div className="text-center">
          <Button
            variant="outline"
            onClick={() => setShowAll(!showAll)}
            data-testid="button-toggle-reviews"
          >
            {showAll ? (
              <>
                <ChevronUp className="h-4 w-4 mr-2" />
                {t('reviews.hideReviews', {}, 'Hide Reviews')}
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4 mr-2" />
                {t('reviews.showAll', {}, 'Show All Reviews')} ({reviews.length - limit} {t('common.more', {}, 'more')})
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}