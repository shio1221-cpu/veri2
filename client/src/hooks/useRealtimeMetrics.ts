import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/lib/i18n';
import { isUnauthorizedError } from '@/lib/authUtils';
import { useAuth } from '@/hooks/useAuth';
import { useIsAdmin } from '@/lib/rbac';
import {
  type MetricsData,
  type ServerMessage,
  type ClientMessage,
  ConnectionState,
  WSErrorCode
} from '@shared/websocket';
import type { 
  RealtimeMetricEvent, 
  DashboardMetricsUpdate 
} from '@shared/types/realtime';

// Connection status type for UI
export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

// Hook return interface
interface UseRealtimeMetricsReturn {
  metricsData: MetricsData | null;
  connectionStatus: ConnectionStatus;
  isRealtime: boolean;
  isConnecting: boolean;
  lastUpdated: number | null;
  reconnect: () => void;
  disconnect: () => void;
  error: string | null;
  // New real-time features
  recentEvents: RealtimeMetricEvent[];
  dashboardSummary: DashboardMetricsUpdate['data'] | null;
  totalEvents: number;
}

// Configuration for WebSocket connection with exponential backoff
const WS_CONFIG = {
  initialReconnectInterval: 1000, // Start with 1 second
  maxReconnectInterval: 30000, // Cap at 30 seconds
  reconnectBackoffMultiplier: 1.5, // Increase by 50% each time
  maxReconnectAttempts: 15, // Increased attempts
  pingInterval: 30000, // 30 seconds
  connectionTimeout: 10000, // 10 seconds
  pongTimeout: 5000, // 5 seconds to wait for pong response
  networkRetryDelay: 2000, // Wait 2 seconds after network comes back online
} as const;

export function useRealtimeMetrics(): UseRealtimeMetricsReturn {
  const { toast } = useToast();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  
  // Authentication hooks - as specified in Korean requirements
  const { user, isAuthenticated } = useAuth();
  const isAdmin = useIsAdmin();
  
  // WebSocket connection states
  const [metricsData, setMetricsData] = useState<MetricsData | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isManualDisconnect, setIsManualDisconnect] = useState(false);
  
  // Real-time event management
  const [recentEvents, setRecentEvents] = useState<RealtimeMetricEvent[]>([]);
  const [dashboardSummary, setDashboardSummary] = useState<DashboardMetricsUpdate['data'] | null>(null);
  const [totalEvents, setTotalEvents] = useState(0);
  const maxEvents = 50; // Keep last 50 events
  
  // Refs for WebSocket management
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const connectionTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pongTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptRef = useRef(0);
  const accessTokenRef = useRef<string | null>(null);
  const currentReconnectIntervalRef = useRef<number>(WS_CONFIG.initialReconnectInterval);
  const lastPongRef = useRef<number>(Date.now());
  const networkStateRef = useRef<boolean>(navigator.onLine);

  // Get auth token for WebSocket authentication - enabled for authenticated admins
  const { data: tokenData, error: tokenError, refetch: refetchToken } = useQuery<{token: string; expiresAt: number}>({
    queryKey: ['/api/auth/ws-token'],
    retry: false,
    enabled: !!user && isAdmin, // Fixed deadlock: enabled immediately when user is admin
    refetchOnWindowFocus: false,
    staleTime: 0, // Always fetch fresh token
  });

  // Update token ref when token data changes
  useEffect(() => {
    if (tokenData?.token) {
      accessTokenRef.current = tokenData.token;
    }
  }, [tokenData]);

  // Get WebSocket URL based on environment - fixed same-origin policy
  const getWebSocketUrl = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    // Use window.location.host instead of manually constructing hostname:port
    // This handles undefined port properly and follows same-origin policy
    const host = window.location.host;
    
    const wsUrl = `${protocol}//${host}/ws/admin/metrics`;
    
    return wsUrl;
  }, []);

  // Clear all timeouts
  const clearTimeouts = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
    if (connectionTimeoutRef.current) {
      clearTimeout(connectionTimeoutRef.current);
      connectionTimeoutRef.current = null;
    }
    if (pongTimeoutRef.current) {
      clearTimeout(pongTimeoutRef.current);
      pongTimeoutRef.current = null;
    }
  }, []);

  // Calculate exponential backoff interval
  const getReconnectInterval = useCallback(() => {
    const interval = Math.min(
      WS_CONFIG.initialReconnectInterval * Math.pow(WS_CONFIG.reconnectBackoffMultiplier, reconnectAttemptRef.current),
      WS_CONFIG.maxReconnectInterval
    );
    // Add jitter to prevent thundering herd
    const jitter = interval * 0.1 * Math.random();
    return Math.floor(interval + jitter);
  }, []);

  // Reset reconnection state on successful connection
  const resetReconnectionState = useCallback(() => {
    reconnectAttemptRef.current = 0;
    currentReconnectIntervalRef.current = WS_CONFIG.initialReconnectInterval;
  }, []);

  // Send WebSocket message
  const sendMessage = useCallback((message: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify(message));
        return true;
      } catch (error) {
        return false;
      }
    }
    return false;
  }, []);

  // Enhanced ping mechanism with pong timeout tracking
  const setupPingInterval = useCallback(() => {
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
    }
    
    lastPongRef.current = Date.now();
    
    pingIntervalRef.current = setInterval(() => {
      const now = Date.now();
      const timeSinceLastPong = now - lastPongRef.current;
      
      // Check if we missed too many pongs
      if (timeSinceLastPong > WS_CONFIG.pingInterval * 2) {
        if (wsRef.current) {
          wsRef.current.close(4001, 'Ping timeout');
        }
        return;
      }
      
      if (!sendMessage({ type: 'PING' })) {
        return;
      }
      
      
      // Set timeout for pong response
      if (pongTimeoutRef.current) {
        clearTimeout(pongTimeoutRef.current);
      }
      
      pongTimeoutRef.current = setTimeout(() => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.close(4002, 'Pong timeout');
        }
      }, WS_CONFIG.pongTimeout);
    }, WS_CONFIG.pingInterval);
  }, [sendMessage]);

  // Handle WebSocket messages
  const handleMessage = useCallback((event: MessageEvent) => {
    try {
      const message: ServerMessage = JSON.parse(event.data);

      switch (message.type) {
        case 'METRICS_UPDATE':
          setMetricsData(message.data);
          setLastUpdated(message.timestamp);
          setError(null);
          
          // Update TanStack Query cache
          queryClient.setQueryData(["/api/admin/reports/metrics"], message.data);
          
          break;

        case 'SUBSCRIPTION_CONFIRMED':
          setConnectionStatus('connected');
          setError(null);
          
          // Clear error flags on successful connection
          sessionStorage.removeItem('ws-auth-error-shown');
          sessionStorage.removeItem('ws-unauthorized-shown');
          
          // Show success toast only on reconnect, not initial connection
          if (reconnectAttemptRef.current > 0) {
            toast({
              title: t('websocket.reconnected.title', {}, 'Reconnected'),
              description: t('websocket.reconnected.desc', {}, 'Real-time updates restored'),
            });
          }
          
          // Reset reconnection state on successful connection
          resetReconnectionState();
          setupPingInterval();
          break;

        case 'ERROR':
          setError(message.message);
          
          if (message.code === WSErrorCode.UNAUTHORIZED) {
            // Token might be expired, try to get new token
            refetchToken();
            
            // Only show unauthorized toast once
            if (!sessionStorage.getItem('ws-unauthorized-shown')) {
              toast({
                title: t('websocket.error.title', {}, 'Connection Error'),
                description: 'Session expired - attempting to reconnect...',
                variant: 'destructive',
              });
              sessionStorage.setItem('ws-unauthorized-shown', 'true');
            }
          } else {
            toast({
              title: t('websocket.error.title', {}, 'Connection Error'),
              description: message.message,
              variant: 'destructive',
            });
          }
          break;

        case 'PONG':
          // Keep connection alive
          lastPongRef.current = Date.now();
          
          // Clear pong timeout
          if (pongTimeoutRef.current) {
            clearTimeout(pongTimeoutRef.current);
            pongTimeoutRef.current = null;
          }
          break;

        case 'REALTIME_EVENT':
          // Add new event to the beginning of the list
          setRecentEvents(prev => {
            const newEvents = [message.event, ...prev.slice(0, maxEvents - 1)];
            return newEvents;
          });
          setTotalEvents(prev => prev + 1);
          setLastUpdated(Date.now());

          // Invalidate related query cache based on event type
          if (message.event.type === 'user_joined') {
            queryClient.invalidateQueries({ queryKey: ['/api/admin/crew-members'] });
            queryClient.invalidateQueries({ queryKey: ['/api/admin/reports/metrics'] });
          } else if (message.event.type === 'review_created') {
            queryClient.invalidateQueries({ queryKey: ['/api/reviews'] });
            queryClient.invalidateQueries({ queryKey: ['/api/admin/reports/metrics'] });
          } else if (message.event.type === 'helpful_vote') {
            queryClient.invalidateQueries({ queryKey: ['/api/reviews'] });
          } else if (message.event.type === 'campaign_applied') {
            queryClient.invalidateQueries({ queryKey: ['/api/admin/campaigns'] });
            queryClient.invalidateQueries({ queryKey: ['/api/admin/reports/metrics'] });
          }

          // Show toast notification for new events
          if (message.event.type !== 'metrics_update') {
            toast({
              title: '🔔 Live Activity',
              description: message.event.description,
              duration: 3000,
            });
          }
          break;

        case 'DASHBOARD_SUMMARY_UPDATE':
          setDashboardSummary(message.data);
          setRecentEvents(message.data.recentActivity || []);
          setLastUpdated(Date.now());

          // Update TanStack Query cache for dashboard metrics
          queryClient.setQueryData(["/api/admin/reports/dashboard-summary"], message.data);
          break;

        case 'INITIAL_DASHBOARD_DATA':
          setDashboardSummary(message.data);
          setRecentEvents(message.data.recentActivity || []);
          setTotalEvents(message.data.recentActivity?.length || 0);
          setLastUpdated(Date.now());

          // Set initial data in cache
          queryClient.setQueryData(["/api/admin/reports/dashboard-summary"], message.data);
          break;

        default:
      }
    } catch (error) {
    }
  }, [queryClient, setupPingInterval, toast, t, refetchToken]);

  // Connect to WebSocket - Korean requirement: separate token fetching and connection logic
  const connect = useCallback(async () => {
    if (wsRef.current?.readyState === WebSocket.CONNECTING || 
        wsRef.current?.readyState === WebSocket.OPEN) {
      return; // Already connecting or connected
    }

    // Korean requirement: Set connecting status immediately, even without token
    setConnectionStatus('connecting');
    setError(null);

    // Korean requirement: If no token available, try to fetch it
    if (!accessTokenRef.current) {
      try {
        const { data: newTokenData } = await refetchToken();
        if (!newTokenData?.token) {
          setError('Failed to obtain authentication token');
          setConnectionStatus('error');
          return;
        }
        // Update the token ref immediately
        accessTokenRef.current = newTokenData.token;
      } catch (error) {
        setError('Authentication failed');
        setConnectionStatus('error');
        return;
      }
    }

    try {
      const wsUrl = getWebSocketUrl();
      
      setConnectionStatus('connecting');
      setError(null);
      
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      // Connection timeout
      connectionTimeoutRef.current = setTimeout(() => {
        if (ws.readyState === WebSocket.CONNECTING) {
          ws.close();
          setConnectionStatus('error');
          setError('Connection timeout');
        }
      }, WS_CONFIG.connectionTimeout);

      ws.onopen = () => {
        clearTimeout(connectionTimeoutRef.current!);
        
        // Subscribe to metrics updates with authentication token
        const subscribeMessage: ClientMessage = {
          type: 'SUBSCRIBE_METRICS',
          token: accessTokenRef.current!
        };
        
        if (!sendMessage(subscribeMessage)) {
          ws.close();
          setConnectionStatus('error');
          setError('Failed to subscribe to metrics');
        }
      };

      ws.onmessage = handleMessage;

      ws.onclose = (event) => {
        clearTimeouts();
        
        if (wsRef.current === ws) {
          wsRef.current = null;
        }
        
        if (!isManualDisconnect) {
          setConnectionStatus('disconnected');
          
          // Check network connectivity before attempting reconnect
          if (!networkStateRef.current) {
            setError('Network is offline');
            return;
          }
          
          // Attempt to reconnect if not manually disconnected and under retry limit
          if (reconnectAttemptRef.current < WS_CONFIG.maxReconnectAttempts) {
            reconnectAttemptRef.current++;
            const reconnectInterval = getReconnectInterval();
            currentReconnectIntervalRef.current = reconnectInterval;
            
            
            reconnectTimeoutRef.current = setTimeout(() => {
              connect();
            }, reconnectInterval);
            
            // Show reconnecting toast with countdown
            toast({
              title: t('websocket.reconnecting.title', {}, 'Reconnecting...'),
              description: t('websocket.reconnecting.desc', {}, `Attempt ${reconnectAttemptRef.current}/${WS_CONFIG.maxReconnectAttempts} in ${Math.ceil(reconnectInterval/1000)}s`),
            });
          } else {
            setConnectionStatus('error');
            setError('Connection lost - max retry attempts reached');
            
            toast({
              title: t('websocket.maxReconnectReached.title', {}, 'Connection Lost'),
              description: t('websocket.maxReconnectReached.desc', {}, 'Unable to restore real-time updates. Please refresh the page.'),
              variant: 'destructive',
            });
          }
        }
      };

      ws.onerror = (error) => {
        setConnectionStatus('error');
        setError('WebSocket connection error');
        clearTimeouts();
      };

    } catch (error) {
      setConnectionStatus('error');
      setError('Failed to create WebSocket connection');
    }
  }, [getWebSocketUrl, handleMessage, sendMessage, isManualDisconnect, toast, t]);

  // Disconnect from WebSocket
  const disconnect = useCallback(() => {
    setIsManualDisconnect(true);
    clearTimeouts();
    
    if (wsRef.current) {
      // Send unsubscribe message before closing
      sendMessage({ type: 'UNSUBSCRIBE_METRICS' });
      
      wsRef.current.close();
      wsRef.current = null;
    }
    
    setConnectionStatus('disconnected');
    setError(null);
  }, [sendMessage, clearTimeouts]);

  // Manual reconnect function
  const reconnect = useCallback(() => {
    setIsManualDisconnect(false);
    
    // Reset reconnection state for fresh start
    resetReconnectionState();
    clearTimeouts();
    
    if (wsRef.current) {
      wsRef.current.close(1000, 'Manual reconnect');
    }
    
    // Clear any existing error states
    setError(null);
    setConnectionStatus('connecting');
    
    // Refetch token and connect
    refetchToken().then(() => {
      setTimeout(connect, 100); // Small delay to ensure token is available
    }).catch((error) => {
      setError('Failed to authenticate for reconnection');
      setConnectionStatus('error');
    });
  }, [connect, refetchToken, resetReconnectionState, clearTimeouts]);

  // Start connection when user is authenticated admin - Korean requirement
  useEffect(() => {
    if (isAuthenticated && isAdmin && !isManualDisconnect) {
      connect();
    } else if (isAuthenticated && !isAdmin) {
      setError('Admin privileges required for real-time metrics');
      setConnectionStatus('error');
    } else if (!isAuthenticated) {
      setConnectionStatus('disconnected');
    }
  }, [isAuthenticated, isAdmin, connect, isManualDisconnect]);

  // Handle token errors with better user feedback
  useEffect(() => {
    if (tokenError) {
      setConnectionStatus('error');
      
      if (isUnauthorizedError(tokenError as Error)) {
        setError('Authentication required for real-time updates');
        // Only show toast once to avoid spam
        if (!sessionStorage.getItem('ws-auth-error-shown')) {
          toast({
            title: t('websocket.authRequired.title', {}, 'Authentication Required'),
            description: t('websocket.authRequired.desc', {}, 'Please refresh the page to restore real-time updates'),
            variant: 'destructive',
          });
          sessionStorage.setItem('ws-auth-error-shown', 'true');
        }
      } else {
        setError('Failed to authenticate WebSocket connection');
          message: (tokenError as Error)?.message,
          status: (tokenError as any)?.status,
          statusText: (tokenError as any)?.statusText,
        });
      }
    } else {
      // Clear error flag when token is successfully obtained
      sessionStorage.removeItem('ws-auth-error-shown');
    }
  }, [tokenError, toast, t]);

  // Network connectivity monitoring
  useEffect(() => {
    const handleOnline = () => {
      networkStateRef.current = true;
      
      if (connectionStatus === 'disconnected' && !isManualDisconnect) {
        // Wait a bit for network to stabilize
        setTimeout(() => {
          if (networkStateRef.current && !isManualDisconnect) {
            connect();
          }
        }, WS_CONFIG.networkRetryDelay);
      }
    };
    
    const handleOffline = () => {
      networkStateRef.current = false;
      setError('Network is offline');
      
      // Cancel any pending reconnection attempts
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };
    
    // Set initial network state
    networkStateRef.current = navigator.onLine;
    
    // Add event listeners
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [connectionStatus, isManualDisconnect, connect]);

  // Auto-connect on mount when token is available
  useEffect(() => {
    setIsManualDisconnect(false);
    
    // Only set connecting status if we have a token or token loading failed but can retry
    if (tokenData?.token) {
      setConnectionStatus('connecting');
    } else if (tokenError) {
      // Let token error handler manage the error state
    } else {
      // Token is loading, wait for it
    }
    
    return () => {
      // Cleanup on unmount
      setIsManualDisconnect(true);
      clearTimeouts();
      
      if (wsRef.current) {
        // Send unsubscribe before closing
        try {
          if (wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'UNSUBSCRIBE_METRICS' }));
          }
        } catch (error) {
        }
        
        wsRef.current.close(1000, 'Component unmount');
        wsRef.current = null;
      }
    };
  }, [clearTimeouts, tokenData, tokenError]);

  return {
    metricsData,
    connectionStatus,
    isRealtime: connectionStatus === 'connected',
    isConnecting: connectionStatus === 'connecting',
    lastUpdated,
    reconnect,
    disconnect,
    error,
    // New real-time features
    recentEvents,
    dashboardSummary,
    totalEvents,
  };
}