import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import { Button } from "./button";
import { ThumbsUp, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface HelpfulVoteButtonProps {
  reviewId: string;
  helpfulCount: number;
  hasVoted?: boolean;
  disabled?: boolean;
  isOwnReview?: boolean;
  reviewAuthorId?: string;
  className?: string;
}

export function HelpfulVoteButton({ 
  reviewId, 
  helpfulCount, 
  hasVoted = false,
  disabled = false,
  isOwnReview = false,
  reviewAuthorId,
  className
}: HelpfulVoteButtonProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [optimisticVoted, setOptimisticVoted] = useState(hasVoted);
  const [optimisticCount, setOptimisticCount] = useState(helpfulCount);

  // Check if current user is the review author
  const isCurrentUserAuthor = user?.id === reviewAuthorId || isOwnReview;

  // Mutation for adding a helpful vote
  const addVoteMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", `/api/reviews/${reviewId}/vote`);
    },
    onMutate: () => {
      // Optimistic update
      setOptimisticVoted(true);
      setOptimisticCount(prev => prev + 1);
    },
    onSuccess: () => {
      // Invalidate queries to refetch latest data
      queryClient.invalidateQueries({ queryKey: ["/api/reviews"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews", reviewId] });
      
      toast({
        title: t('vote.added', {}, 'Marked as helpful!'),
        description: t('vote.addedDesc', {}, 'Your vote has been recorded.'),
      });
    },
    onError: (error) => {
      // Revert optimistic update
      setOptimisticVoted(hasVoted);
      setOptimisticCount(helpfulCount);
      
      console.error("Error adding vote:", error);
      toast({
        title: t('vote.error', {}, 'Failed to vote'),
        description: t('vote.errorDesc', {}, 'Please try again.'),
        variant: "destructive",
      });
    },
  });

  // Mutation for removing a helpful vote
  const removeVoteMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("DELETE", `/api/reviews/${reviewId}/vote`);
    },
    onMutate: () => {
      // Optimistic update
      setOptimisticVoted(false);
      setOptimisticCount(prev => Math.max(0, prev - 1));
    },
    onSuccess: () => {
      // Invalidate queries to refetch latest data
      queryClient.invalidateQueries({ queryKey: ["/api/reviews"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews", reviewId] });
      
      toast({
        title: t('vote.removed', {}, 'Removed helpful vote'),
        description: t('vote.removedDesc', {}, 'Your vote has been removed.'),
      });
    },
    onError: (error) => {
      // Revert optimistic update
      setOptimisticVoted(hasVoted);
      setOptimisticCount(helpfulCount);
      
      console.error("Error removing vote:", error);
      toast({
        title: t('vote.error', {}, 'Failed to remove vote'),
        description: t('vote.errorDesc', {}, 'Please try again.'),
        variant: "destructive",
      });
    },
  });

  const handleVote = () => {
    if (isCurrentUserAuthor) {
      toast({
        title: t('helpful.cannotVoteOwn', {}, 'Cannot vote on your own review'),
        description: t('helpful.cannotVoteOwnDesc', {}, 'You cannot vote on your own review.'),
        variant: "destructive",
      });
      return;
    }

    if (optimisticVoted) {
      removeVoteMutation.mutate();
    } else {
      addVoteMutation.mutate();
    }
  };

  const isLoading = addVoteMutation.isPending || removeVoteMutation.isPending;

  return (
    <Button
      variant={optimisticVoted ? "default" : "outline"}
      size="sm"
      className={cn(
        "flex items-center gap-2 text-xs",
        optimisticVoted && "bg-blue-500 hover:bg-blue-600 text-white",
        isCurrentUserAuthor && "opacity-50 cursor-not-allowed",
        className
      )}
      disabled={disabled || isCurrentUserAuthor || isLoading}
      onClick={handleVote}
      data-testid={`button-helpful-vote-${reviewId}`}
      aria-label={
        optimisticVoted 
          ? t('helpful.removeVote', {}, 'Remove helpful vote')
          : t('helpful.addVote', {}, 'Mark as helpful')
      }
    >
      {isLoading ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : (
        <ThumbsUp className={cn("h-3 w-3", optimisticVoted && "fill-current")} />
      )}
      
      <span data-testid={`text-helpful-count-${reviewId}`}>
        {optimisticCount}
      </span>
      
      <span className="hidden sm:inline">
        {optimisticVoted ? t('helpful.voted', {}, 'Helpful!') : t('helpful.vote', {}, 'Helpful')}
      </span>
    </Button>
  );
}