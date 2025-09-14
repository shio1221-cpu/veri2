import { Clock, Users, MessageSquare, ThumbsUp, Calendar, Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useRealtimeMetrics } from '@/hooks/useRealtimeMetrics';
import type { RealtimeMetricEvent } from '@shared/types/realtime';

const eventIcons = {
  user_joined: Users,
  review_created: MessageSquare,
  helpful_vote: ThumbsUp,
  campaign_applied: Calendar,
  metrics_update: Activity
} as const;

const eventColors = {
  user_joined: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  review_created: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  helpful_vote: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
  campaign_applied: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
  metrics_update: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
} as const;

const eventLabels = {
  user_joined: 'User Joined',
  review_created: 'Review Created',
  helpful_vote: 'Helpful Vote',
  campaign_applied: 'Campaign Applied',
  metrics_update: 'Metrics Update'
} as const;

function formatTimeAgo(timestamp: string): string {
  const now = new Date();
  const eventTime = new Date(timestamp);
  const diffInSeconds = Math.floor((now.getTime() - eventTime.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return `${diffInSeconds}s ago`;
  } else if (diffInSeconds < 3600) {
    return `${Math.floor(diffInSeconds / 60)}m ago`;
  } else if (diffInSeconds < 86400) {
    return `${Math.floor(diffInSeconds / 3600)}h ago`;
  } else {
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  }
}

interface EventItemProps {
  event: RealtimeMetricEvent;
  index: number;
}

function EventItem({ event, index }: EventItemProps) {
  const Icon = eventIcons[event.type] || Activity;
  const colorClass = eventColors[event.type] || eventColors.metrics_update;
  const label = eventLabels[event.type] || 'Event';

  return (
    <div 
      className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
      data-testid={`event-${event.type}-${index}`}
    >
      <div className={`p-2 rounded-full ${colorClass} flex-shrink-0`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground leading-relaxed">
          {event.description}
        </p>
        <div className="flex items-center gap-2 mt-2">
          <Badge variant="outline" className="text-xs">
            {label}
          </Badge>
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatTimeAgo(event.timestamp)}
          </span>
        </div>
        {/* Additional event data display */}
        {event.data && Object.keys(event.data).length > 0 && (
          <div className="mt-2 text-xs text-muted-foreground">
            {event.type === 'review_created' && event.data.rating && (
              <span>Rating: {event.data.rating}⭐</span>
            )}
            {event.type === 'user_joined' && event.data.totalUsers && (
              <span>Total Users: {event.data.totalUsers}</span>
            )}
            {event.type === 'campaign_applied' && event.data.campaignName && (
              <span>Campaign: {event.data.campaignName}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function RealtimeEventFeed() {
  const { recentEvents, connectionStatus, lastUpdated, totalEvents } = useRealtimeMetrics();
  const isConnected = connectionStatus === 'connected';

  return (
    <Card data-testid="realtime-event-feed" className="h-full">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">Live Activity Feed</CardTitle>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${
              isConnected ? 'bg-green-500' : 'bg-red-500'
            }`} />
            <span className="text-sm text-muted-foreground">
              {isConnected ? 'Live' : 'Disconnected'}
            </span>
          </div>
        </div>
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          {lastUpdated && (
            <span>
              Last update: {new Date(lastUpdated).toLocaleTimeString()}
            </span>
          )}
          <span>
            {totalEvents} events tracked
          </span>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <ScrollArea className="h-[400px] w-full">
          <div className="space-y-3">
            {recentEvents.length === 0 ? (
              <div className="text-center py-8" data-testid="empty-events">
                <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  No recent activity
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Activity will appear here when users interact with the platform
                </p>
              </div>
            ) : (
              recentEvents.slice(0, 50).map((event, index) => (
                <EventItem 
                  key={`${event.timestamp}-${index}`}
                  event={event}
                  index={index}
                />
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}