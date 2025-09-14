import { useRealtimeMetrics } from '@/hooks/useRealtimeMetrics';
import { Wifi, WifiOff, AlertCircle, RefreshCw, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useTranslation } from '@/lib/i18n';
import { formatDistanceToNow } from 'date-fns';

interface WebSocketStatusProps {
  className?: string;
  showDetails?: boolean;
}

export function WebSocketStatus({ className = "", showDetails = false }: WebSocketStatusProps) {
  const { t } = useTranslation();
  const {
    connectionStatus,
    isRealtime,
    isConnecting,
    lastUpdated,
    reconnect,
    disconnect,
    error
  } = useRealtimeMetrics();

  const getStatusIcon = () => {
    switch (connectionStatus) {
      case 'connected':
        return <Wifi className="h-4 w-4 text-green-600" data-testid="icon-connected" />;
      case 'connecting':
        return <RefreshCw className="h-4 w-4 text-blue-600 animate-spin" data-testid="icon-connecting" />;
      case 'disconnected':
        return <WifiOff className="h-4 w-4 text-gray-600" data-testid="icon-disconnected" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-600" data-testid="icon-error" />;
      default:
        return <WifiOff className="h-4 w-4 text-gray-600" data-testid="icon-unknown" />;
    }
  };

  const getStatusText = () => {
    switch (connectionStatus) {
      case 'connected':
        return t('websocket.status.connected', {}, 'Live Updates');
      case 'connecting':
        return t('websocket.status.connecting', {}, 'Connecting...');
      case 'disconnected':
        return t('websocket.status.disconnected', {}, 'Offline');
      case 'error':
        return t('websocket.status.error', {}, 'Connection Error');
      default:
        return t('websocket.status.unknown', {}, 'Unknown');
    }
  };

  const getStatusColor = () => {
    switch (connectionStatus) {
      case 'connected':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'connecting':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'disconnected':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'error':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getTooltipContent = () => {
    let content = getStatusText();
    
    if (error) {
      content += `\n${t('websocket.tooltip.error', {}, 'Error')}: ${error}`;
    }
    
    if (lastUpdated) {
      const timeAgo = formatDistanceToNow(new Date(lastUpdated), { addSuffix: true });
      content += `\n${t('websocket.tooltip.lastUpdate', {}, 'Last update')}: ${timeAgo}`;
    }
    
    return content;
  };

  if (!showDetails) {
    // Compact version for header/navbar
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className={`flex items-center gap-2 ${className}`} data-testid="websocket-status-compact">
              {getStatusIcon()}
              <span className="text-sm font-medium" data-testid="status-text">
                {getStatusText()}
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <div className="text-sm whitespace-pre-line">
              {getTooltipContent()}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  // Detailed version for dashboard/admin panels
  return (
    <div className={`space-y-3 ${className}`} data-testid="websocket-status-detailed">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {getStatusIcon()}
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground" data-testid="status-text">
                {t('websocket.label.realtimeUpdates', {}, 'Real-time Updates')}
              </span>
              <Badge 
                variant="outline" 
                className={`text-xs ${getStatusColor()}`}
                data-testid="status-badge"
              >
                {getStatusText()}
              </Badge>
            </div>
            {lastUpdated && (
              <div className="flex items-center gap-1 mt-1">
                <Clock className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground" data-testid="last-updated">
                  {t('websocket.lastUpdate', {}, 'Last update')}: {formatDistanceToNow(new Date(lastUpdated), { addSuffix: true })}
                </span>
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {connectionStatus === 'connected' && (
            <Button
              variant="outline"
              size="sm"
              onClick={disconnect}
              className="text-xs"
              data-testid="button-disconnect"
            >
              {t('websocket.actions.disconnect', {}, 'Disconnect')}
            </Button>
          )}
          
          {(connectionStatus === 'disconnected' || connectionStatus === 'error') && (
            <Button
              variant="outline"
              size="sm"
              onClick={reconnect}
              disabled={isConnecting}
              className="text-xs"
              data-testid="button-reconnect"
            >
              <RefreshCw className={`h-3 w-3 mr-1 ${isConnecting ? 'animate-spin' : ''}`} />
              {isConnecting 
                ? t('websocket.actions.connecting', {}, 'Connecting...') 
                : t('websocket.actions.reconnect', {}, 'Reconnect')
              }
            </Button>
          )}
        </div>
      </div>
      
      {error && (
        <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-md">
          <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
          <div>
            <div className="text-sm font-medium text-red-800" data-testid="error-title">
              {t('websocket.error.title', {}, 'Connection Error')}
            </div>
            <div className="text-sm text-red-700 mt-1" data-testid="error-message">
              {error}
            </div>
          </div>
        </div>
      )}
      
      {connectionStatus === 'connected' && (
        <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-md">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-sm text-green-800" data-testid="realtime-indicator">
            {t('websocket.status.realtimeActive', {}, 'Real-time updates are active')}
          </span>
        </div>
      )}
    </div>
  );
}

export default WebSocketStatus;