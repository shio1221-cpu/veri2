import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { UserIcon, SparklesIcon, TrophyIcon, CheckCircle2Icon, ClockIcon, XCircleIcon } from 'lucide-react';
import type { CrewRecommendationScore, User, CampaignInvitation } from '@shared/schema';

interface CampaignInvitationManagerProps {
  campaignId: string;
  campaignName: string;
}

export function CampaignInvitationManager({ campaignId, campaignName }: CampaignInvitationManagerProps) {
  const { toast } = useToast();
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [customMessage, setCustomMessage] = useState('');
  const [filters, setFilters] = useState({
    minScore: 50,
    requireProfileMatch: true,
    excludeRecentParticipants: true,
    limit: 20,
  });

  // Get AI recommendations
  const { data: recommendations = [], isLoading: isLoadingRecommendations } = useQuery({
    queryKey: ['/api/admin/campaigns', campaignId, 'recommendations', filters],
    queryFn: async () => {
      try {
        const response = await apiRequest('POST', `/api/admin/campaigns/${campaignId}/recommendations`, { ...filters });
        const data = await response.json();
        return data || [];
      } catch (error) {
        console.error('Failed to get recommendations:', error);
        return [];
      }
    }
  });

  // Get existing invitations
  const { data: invitations = [], isLoading: isLoadingInvitations } = useQuery({
    queryKey: ['/api/admin/campaigns', campaignId, 'invitations'],
    queryFn: async () => {
      try {
        const response = await apiRequest('GET', `/api/admin/campaigns/${campaignId}/invitations`);
        const data = await response.json();
        return data || [];
      } catch (error) {
        console.error('Failed to get invitations:', error);
        return [];
      }
    }
  });

  // Send invitations mutation
  const sendInvitationsMutation = useMutation({
    mutationFn: async (data: { userIds: string[], customMessage?: string }) => {
      const response = await apiRequest('POST', `/api/admin/campaigns/${campaignId}/invitations`, data);
      return await response.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Invitations Sent",
        description: data.message,
      });
      setSelectedUserIds([]);
      setCustomMessage('');
      queryClient.invalidateQueries({ queryKey: ['/api/admin/campaigns', campaignId, 'invitations'] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send invitations. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleUserSelection = (userId: string, isSelected: boolean) => {
    if (isSelected) {
      setSelectedUserIds(prev => [...prev, userId]);
    } else {
      setSelectedUserIds(prev => prev.filter(id => id !== userId));
    }
  };

  const handleSelectAll = () => {
    const recommendationsArray = Array.isArray(recommendations) ? recommendations : [];
    if (selectedUserIds.length === recommendationsArray.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(recommendationsArray.map((r: any) => r.userId));
    }
  };

  const handleSendInvitations = () => {
    if (selectedUserIds.length === 0) {
      toast({
        title: "No Users Selected",
        description: "Please select at least one user to send invitations.",
        variant: "destructive",
      });
      return;
    }

    sendInvitationsMutation.mutate({
      userIds: selectedUserIds,
      customMessage: customMessage.trim() || undefined
    });
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-50';
    if (score >= 60) return 'text-blue-600 bg-blue-50';
    if (score >= 40) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getInvitationStatusIcon = (status: string) => {
    switch (status) {
      case 'sent': return <ClockIcon className="h-4 w-4 text-yellow-500" />;
      case 'accepted': return <CheckCircle2Icon className="h-4 w-4 text-green-500" />;
      case 'completed': return <TrophyIcon className="h-4 w-4 text-blue-500" />;
      case 'expired': return <XCircleIcon className="h-4 w-4 text-red-500" />;
      default: return <ClockIcon className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Campaign Invitations</h2>
          <p className="text-gray-600">{campaignName}</p>
        </div>
      </div>

      <Tabs defaultValue="recommendations" className="w-full">
        <TabsList>
          <TabsTrigger value="recommendations" data-testid="tab-recommendations">
            <SparklesIcon className="h-4 w-4 mr-2" />
            AI Recommendations
          </TabsTrigger>
          <TabsTrigger value="invitations" data-testid="tab-invitations">
            <UserIcon className="h-4 w-4 mr-2" />
            Sent Invitations ({invitations.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="recommendations" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle>Recommendation Filters</CardTitle>
              <CardDescription>Adjust settings to find the best crew members for this campaign</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <Label htmlFor="minScore">Minimum Score</Label>
                  <Input
                    id="minScore"
                    type="number"
                    value={filters.minScore}
                    onChange={(e) => setFilters(prev => ({ ...prev, minScore: Number(e.target.value) }))}
                    min="0"
                    max="100"
                    data-testid="input-min-score"
                  />
                </div>
                <div>
                  <Label htmlFor="limit">Limit Results</Label>
                  <Input
                    id="limit"
                    type="number"
                    value={filters.limit}
                    onChange={(e) => setFilters(prev => ({ ...prev, limit: Number(e.target.value) }))}
                    min="1"
                    max="50"
                    data-testid="input-limit"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="requireProfileMatch"
                    checked={filters.requireProfileMatch}
                    onCheckedChange={(checked) => 
                      setFilters(prev => ({ ...prev, requireProfileMatch: !!checked }))
                    }
                    data-testid="checkbox-profile-match"
                  />
                  <Label htmlFor="requireProfileMatch">Require Profile Match</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="excludeRecentParticipants"
                    checked={filters.excludeRecentParticipants}
                    onCheckedChange={(checked) => 
                      setFilters(prev => ({ ...prev, excludeRecentParticipants: !!checked }))
                    }
                    data-testid="checkbox-exclude-recent"
                  />
                  <Label htmlFor="excludeRecentParticipants">Exclude Recent Participants</Label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recommended Crew Members */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recommended Crew Members</CardTitle>
                  <CardDescription>
                    AI-powered recommendations based on profile match, trust factors, and loyalty
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSelectAll}
                    data-testid="button-select-all"
                  >
                    {selectedUserIds.length === recommendations.length ? 'Deselect All' : 'Select All'}
                  </Button>
                  <Badge variant="secondary" data-testid="text-selected-count">
                    {selectedUserIds.length} selected
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingRecommendations ? (
                <div className="text-center py-8" data-testid="loading-recommendations">Loading recommendations...</div>
              ) : !Array.isArray(recommendations) || recommendations.length === 0 ? (
                <div className="text-center py-8 text-gray-500" data-testid="text-no-recommendations">
                  No recommended crew members found with current filters
                </div>
              ) : (
                <div className="space-y-4">
                  {(recommendations as CrewRecommendationScore[]).map((rec: CrewRecommendationScore) => (
                    <div
                      key={rec.userId}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                      data-testid={`recommendation-${rec.userId}`}
                    >
                      <div className="flex items-center space-x-4">
                        <Checkbox
                          checked={selectedUserIds.includes(rec.userId)}
                          onCheckedChange={(checked) => handleUserSelection(rec.userId, !!checked)}
                          data-testid={`checkbox-user-${rec.userId}`}
                        />
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <h3 className="font-medium" data-testid={`text-user-id-${rec.userId}`}>
                              User {rec.userId.slice(0, 8)}...
                            </h3>
                            <Badge className={`${getScoreColor(rec.totalScore)} border-0`} data-testid={`badge-total-score-${rec.userId}`}>
                              {rec.totalScore.toFixed(0)} pts
                            </Badge>
                            {!rec.scoreBreakdown.profileMatch && (
                              <Badge variant="destructive" data-testid={`badge-no-profile-match-${rec.userId}`}>
                                No Profile Match
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                            <span data-testid={`text-profile-score-${rec.userId}`}>
                              Profile: {rec.profileScore.toFixed(0)}
                            </span>
                            <span data-testid={`text-trust-score-${rec.userId}`}>
                              Trust: {rec.trustScore.toFixed(0)}
                            </span>
                            <span data-testid={`text-loyalty-score-${rec.userId}`}>
                              Loyalty: {rec.loyaltyScore.toFixed(0)}
                            </span>
                            {rec.scoreBreakdown.crewTier && (
                              <Badge variant="outline" data-testid={`badge-tier-${rec.userId}`}>
                                {rec.scoreBreakdown.crewTier}
                              </Badge>
                            )}
                          </div>
                          <div className="mt-2">
                            <div className="text-xs text-gray-500">
                              Key reasons: {rec.reasons.slice(0, 2).map(r => r.reason).join(', ')}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Custom Message */}
          <Card>
            <CardHeader>
              <CardTitle>Custom Invitation Message</CardTitle>
              <CardDescription>Optional personalized message to include with invitations</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Enter a custom message for your invitations (optional)"
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                rows={3}
                data-testid="textarea-custom-message"
              />
            </CardContent>
          </Card>

          {/* Send Invitations */}
          <div className="flex justify-end">
            <Button
              onClick={handleSendInvitations}
              disabled={selectedUserIds.length === 0 || sendInvitationsMutation.isPending}
              data-testid="button-send-invitations"
            >
              {sendInvitationsMutation.isPending ? 'Sending...' : `Send Invitations (${selectedUserIds.length})`}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="invitations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Sent Invitations</CardTitle>
              <CardDescription>Track the status of campaign invitations</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingInvitations ? (
                <div className="text-center py-8" data-testid="loading-invitations">Loading invitations...</div>
              ) : !Array.isArray(invitations) || invitations.length === 0 ? (
                <div className="text-center py-8 text-gray-500" data-testid="text-no-invitations">
                  No invitations sent yet
                </div>
              ) : (
                <div className="space-y-4">
                  {(invitations as CampaignInvitation[]).map((invitation: CampaignInvitation) => (
                    <div
                      key={invitation.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                      data-testid={`invitation-${invitation.id}`}
                    >
                      <div className="flex items-center space-x-4">
                        {getInvitationStatusIcon(invitation.status)}
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-medium" data-testid={`text-invitation-user-${invitation.id}`}>
                              User {invitation.userId.slice(0, 8)}...
                            </span>
                            <Badge
                              variant={invitation.status === 'completed' ? 'default' : 'secondary'}
                              data-testid={`badge-invitation-status-${invitation.id}`}
                            >
                              {invitation.status}
                            </Badge>
                          </div>
                          <div className="text-sm text-gray-600" data-testid={`text-invitation-dates-${invitation.id}`}>
                            Sent: {new Date(invitation.sentAt || '').toLocaleDateString()}
                            {invitation.expiresAt && ` • Expires: ${new Date(invitation.expiresAt).toLocaleDateString()}`}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-gray-500" data-testid={`text-invitation-link-${invitation.id}`}>
                          Link: {invitation.uniqueLink}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}