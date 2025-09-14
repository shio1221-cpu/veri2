import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/lib/i18n";
import LanguageToggle from "@/components/LanguageToggle";
import { useLocation } from "wouter";
import { Home, LogOut, Plus, Loader2, Send, MessageCircle, ArrowRight, MessageSquare, Reply, Heart } from "lucide-react";
import logoImage from "@assets/11_1757763754936.png";

interface CommunityPost {
  id: string;
  title: string;
  content: string;
  category: string;
  author: {
    id: string;
    firstName: string;
    lastName: string;
    skinType: string;
  };
  createdAt: string;
  likes: number;
  comments: number;
  tags: string[];
  isLiked?: boolean;
}

interface Comment {
  id: string;
  content: string;
  author: {
    id: string;
    firstName: string;
    lastName: string;
    skinType: string;
  };
  createdAt: string;
  likes: number;
  isLiked?: boolean;
}

export default function Community() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showNewPost, setShowNewPost] = useState(false);
  const [selectedPost, setSelectedPost] = useState<CommunityPost | null>(null);
  const [newComment, setNewComment] = useState("");

  const form = useForm({
    defaultValues: {
      title: "",
      content: "",
      category: "general",
      tags: "",
    },
  });

  // Fetch community posts with real API
  const { data: posts = [], isLoading: postsLoading } = useQuery({
    queryKey: ['/api/community/posts', selectedCategory],
    queryFn: () => {
      const params = new URLSearchParams();
      if (selectedCategory !== 'all') {
        params.append('category', selectedCategory);
      }
      const url = `/api/community/posts?${params.toString()}`;
      return fetch(url).then(res => res.json());
    },
  });

  // Fetch comments for selected post
  const { data: comments = [], isLoading: commentsLoading } = useQuery({
    queryKey: ['/api/community/posts', selectedPost?.id, 'comments'],
    queryFn: () => {
      return fetch(`/api/community/posts/${selectedPost?.id}/comments`).then(res => res.json());
    },
    enabled: !!selectedPost?.id,
  });

  const categories = [
    { value: "all", label: t('community.categories.all') },
    { value: "general", label: t('community.categories.general') },
    { value: "product-reviews", label: t('community.categories.reviews') },
    { value: "skincare-tips", label: t('community.categories.tips') },
    { value: "ingredients", label: t('community.categories.ingredients') },
    { value: "beginner-tips", label: t('community.categories.beginner') },
    { value: "troubleshooting", label: t('community.categories.troubleshooting') }
  ];

  const createPostMutation = useMutation({
    mutationFn: async (postData: any) => {
      const response = await fetch("/api/community/posts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(postData),
      });
      if (!response.ok) throw new Error("Failed to create post");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: t('msg.postCreated.title', 'Post Created'),
        description: t('msg.postCreated.desc', 'Your post has been shared with the community!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/community/posts"] });
      setShowNewPost(false);
      form.reset();
    },
    onError: () => {
      toast({
        title: t('msg.generalError.title', 'Error'),
        description: t('msg.generalError.desc', 'Failed to create post. Please try again.'),
        variant: "destructive",
      });
    },
  });

  const createCommentMutation = useMutation({
    mutationFn: async ({ postId, content }: { postId: string; content: string }) => {
      const response = await fetch(`/api/community/posts/${postId}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content }),
      });
      if (!response.ok) throw new Error("Failed to create comment");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: t('msg.commentAdded.title', 'Comment Added'),
        description: t('msg.commentAdded.desc', 'Your comment has been posted!'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/community/posts", selectedPost?.id, "comments"] });
    },
    onError: () => {
      toast({
        title: t('msg.generalError.title', 'Error'),
        description: t('msg.generalError.desc', 'Failed to post comment. Please try again.'),
        variant: "destructive",
      });
    },
  });

  const togglePostLikeMutation = useMutation({
    mutationFn: async (postId: string) => {
      const response = await fetch(`/api/community/posts/${postId}/like`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("Failed to toggle like");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/posts"] });
    },
  });

  const toggleCommentLikeMutation = useMutation({
    mutationFn: async (commentId: string) => {
      const response = await fetch(`/api/community/comments/${commentId}/like`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("Failed to toggle like");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/posts", selectedPost?.id, "comments"] });
    },
  });

  const filteredPosts = posts || [];

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return t('community.time.justNow');
    if (diffInHours < 24) return `${diffInHours}${t('community.time.hoursAgo')}`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  const getSkinTypeColor = (skinType: string) => {
    const colors: { [key: string]: string } = {
      "dry": "bg-amber-100 text-amber-800",
      "oily": "bg-blue-100 text-blue-800", 
      "combination": "bg-purple-100 text-purple-800",
      "normal": "bg-green-100 text-green-800",
      "sensitive": "bg-pink-100 text-pink-800",
      "acne-prone": "bg-red-100 text-red-800"
    };
    return colors[skinType] || "bg-gray-100 text-gray-800";
  };

  const onSubmit = (data: any) => {
    const postData = {
      ...data,
      tags: data.tags.split(",").map((tag: string) => tag.trim()).filter(Boolean),
      authorId: user?.id,
    };
    createPostMutation.mutate(postData);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="bg-card border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <img src={logoImage} alt="VeriCrew" className="h-8 cursor-pointer" onClick={() => window.location.href = "/discover"} data-testid="brand-logo" />
              <span className="text-lg font-semibold text-foreground">Community</span>
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                variant="outline" 
                onClick={() => setLocation("/crew")}
                data-testid="button-dashboard"
              >
                <Home className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
              <Button 
                variant="outline" 
                onClick={() => window.location.href = "/api/logout"}
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-page-title">
              VeriCrew Community
            </h1>
            <p className="text-muted-foreground" data-testid="text-page-description">
              Connect, share experiences, and learn from fellow K-beauty enthusiasts
            </p>
          </div>
          <Dialog open={showNewPost} onOpenChange={setShowNewPost}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground" data-testid="button-new-post">
                <Plus className="h-4 w-4 mr-2" />
                New Post
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Post</DialogTitle>
              </DialogHeader>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    placeholder={t('community.form.titlePlaceholder', {}, "What's your question or topic?")}
                    {...form.register("title", { required: true })}
                  />
                </div>
                <div>
                  <Label htmlFor="category">Category *</Label>
                  <Select onValueChange={(value) => form.setValue("category", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder={t('community.form.selectCategory')} />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.slice(1).map((category) => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="content">Content *</Label>
                  <Textarea
                    id="content"
                    placeholder={t('community.form.contentPlaceholder', {}, 'Share your thoughts, experiences, or questions...')}
                    rows={5}
                    {...form.register("content", { required: true })}
                  />
                </div>
                <div>
                  <Label htmlFor="tags">Tags (comma-separated)</Label>
                  <Input
                    id="tags"
                    placeholder={t('community.form.tagsPlaceholder', {}, 'acne, routine, winter-skincare')}
                    {...form.register("tags")}
                  />
                </div>
                <div className="flex justify-end space-x-4">
                  <Button type="button" variant="outline" onClick={() => setShowNewPost(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createPostMutation.isPending}>
                    {createPostMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        {t('community.buttons.posting')}
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Post
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle>Categories</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {categories.map((category) => (
                  <button
                    key={category.value}
                    onClick={() => setSelectedCategory(category.value)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      selectedCategory === category.value
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-muted"
                    }`}
                    data-testid={`category-${category.value}`}
                  >
                    {category.label}
                  </button>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* Community Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <Card>
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold text-primary mb-1">1,247</div>
                  <div className="text-sm text-muted-foreground">Active Members</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold text-accent mb-1">3,582</div>
                  <div className="text-sm text-muted-foreground">Posts Shared</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold text-secondary mb-1">12,439</div>
                  <div className="text-sm text-muted-foreground">Helpful Answers</div>
                </CardContent>
              </Card>
            </div>

            {/* Posts */}
            {postsLoading ? (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mb-4 mx-auto" />
                <p className="text-muted-foreground">Loading community posts...</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredPosts.map((post: any) => (
                <Card key={post.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
                          <span className="text-sm font-bold text-primary">
                            {post.author.firstName[0]}{post.author.lastName[0]}
                          </span>
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-semibold">{post.author.firstName} {post.author.lastName}</span>
                            <Badge variant="secondary" className={getSkinTypeColor(post.author.skinType)}>
                              {post.author.skinType}
                            </Badge>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {formatTimeAgo(post.createdAt)}
                          </div>
                        </div>
                      </div>
                      <Badge variant="outline">
                        {categories.find(c => c.value === post.category)?.label}
                      </Badge>
                    </div>

                    <h3 className="text-xl font-semibold text-foreground mb-3" data-testid={`post-title-${post.id}`}>
                      {post.title}
                    </h3>
                    
                    <p className="text-muted-foreground mb-4 line-clamp-3">
                      {post.content}
                    </p>

                    {post.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {post.tags.map((tag: string, index: number) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-6">
                        <button 
                          className={`flex items-center space-x-1 text-sm ${
                            post.isLiked ? "text-red-600" : "text-muted-foreground hover:text-red-600"
                          }`}
                          onClick={() => togglePostLikeMutation.mutate(post.id)}
                          disabled={togglePostLikeMutation.isPending}
                          data-testid={`like-post-${post.id}`}
                        >
                          <Heart className={`h-4 w-4 ${post.isLiked ? "fill-red-600 text-red-600" : "text-muted-foreground"}`} />
                          <span>{post.likes}</span>
                        </button>
                        <button 
                          className="flex items-center space-x-1 text-sm text-muted-foreground hover:text-primary"
                          onClick={() => setSelectedPost(post)}
                          data-testid={`comment-post-${post.id}`}
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span>{post.comments}</span>
                        </button>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => setSelectedPost(post)}
                        data-testid={`view-post-${post.id}`}
                      >
                        Read More
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              
              {filteredPosts.length === 0 && (
                <Card>
                  <CardContent className="p-12 text-center">
                    <MessageSquare className="h-16 w-16 text-muted-foreground mb-4 mx-auto" />
                    <h3 className="text-xl font-semibold text-foreground mb-2">No posts yet</h3>
                    <p className="text-muted-foreground mb-4">
                      Be the first to start a conversation in this category!
                    </p>
                    <Button onClick={() => setShowNewPost(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Create First Post
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Post Detail Modal */}
      {selectedPost && (
        <Dialog open={!!selectedPost} onOpenChange={() => setSelectedPost(null)}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedPost.title}</DialogTitle>
            </DialogHeader>
            <div className="space-y-6">
              {/* Post Content */}
              <div className="flex items-start space-x-3">
                <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-sm font-bold text-primary">
                    {selectedPost.author.firstName[0]}{selectedPost.author.lastName[0]}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="font-semibold">{selectedPost.author.firstName} {selectedPost.author.lastName}</span>
                    <Badge variant="secondary" className={getSkinTypeColor(selectedPost.author.skinType)}>
                      {selectedPost.author.skinType}
                    </Badge>
                    <span className="text-sm text-muted-foreground">•</span>
                    <span className="text-sm text-muted-foreground">
                      {formatTimeAgo(selectedPost.createdAt)}
                    </span>
                  </div>
                  <p className="text-foreground mb-4">{selectedPost.content}</p>
                  {selectedPost.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {selectedPost.tags.map((tag, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Comments Section */}
              <div className="border-t pt-6">
                <h4 className="font-semibold mb-4">
                  Comments ({comments.length})
                </h4>
                
                {/* Add Comment Form */}
                <div className="mb-6 p-4 bg-muted/50 rounded-lg">
                  <Textarea 
                    placeholder={t('community.comment.placeholder', {}, 'Share your thoughts or advice...')} 
                    rows={3} 
                    className="mb-3" 
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    data-testid="textarea-new-comment"
                  />
                  <div className="flex justify-end">
                    <Button 
                      size="sm" 
                      onClick={() => {
                        if (newComment.trim() && selectedPost) {
                          createCommentMutation.mutate({ postId: selectedPost.id, content: newComment.trim() });
                          setNewComment("");
                        }
                      }}
                      disabled={!newComment.trim() || createCommentMutation.isPending}
                      data-testid="button-submit-comment"
                    >
                      <Reply className="h-4 w-4 mr-2" />
                      {createCommentMutation.isPending ? t('community.buttons.posting') : t('community.buttons.reply')}
                    </Button>
                  </div>
                </div>

                {/* Comments List */}
                {commentsLoading ? (
                  <div className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground mx-auto" />
                    <p className="text-muted-foreground mt-2">Loading comments...</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {comments.map((comment: any) => (
                      <div key={comment.id} className="flex items-start space-x-3">
                        <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
                          <span className="text-xs font-bold text-primary">
                            {comment.author.firstName[0]}{comment.author.lastName[0]}
                          </span>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="font-medium text-sm">{comment.author.firstName} {comment.author.lastName}</span>
                            <Badge variant="outline" className={`text-xs ${getSkinTypeColor(comment.author.skinType)}`}>
                              {comment.author.skinType}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatTimeAgo(comment.createdAt)}
                            </span>
                          </div>
                          <p className="text-sm text-foreground mb-2">{comment.content}</p>
                          <button 
                            className={`flex items-center space-x-1 text-xs ${
                              comment.isLiked ? "text-red-600" : "text-muted-foreground hover:text-red-600"
                            }`}
                            onClick={() => toggleCommentLikeMutation.mutate(comment.id)}
                            disabled={toggleCommentLikeMutation.isPending}
                            data-testid={`like-comment-${comment.id}`}
                          >
                            <Heart className={`h-3 w-3 ${comment.isLiked ? "fill-red-600 text-red-600" : "text-muted-foreground"}`} />
                            <span>{comment.likes}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}