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
}

// Configuration for WebSocket connection
const WS_CONFIG = {
  reconnectInterval: 5000, // 5 seconds
  maxReconnectAttempts: 10,
  pingInterval: 30000, // 30 seconds
  connectionTimeout: 10000, // 10 seconds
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
  
  // Refs for WebSocket management
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const connectionTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptRef = useRef(0);
  const accessTokenRef = useRef<string | null>(null);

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

  // Get WebSocket URL based on environment
  const getWebSocketUrl = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const hostname = window.location.hostname;
    const port = window.location.port || (protocol === 'wss:' ? '443' : '80');
    
    // For development, ensure we use the correct port
    const wsPort = import.meta.env.DEV ? '5000' : port;
    
    return `${protocol}//${hostname}:${wsPort}/ws/admin/metrics`;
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
  }, []);

  // Send WebSocket message
  const sendMessage = useCallback((message: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify(message));
        return true;
      } catch (error) {
        console.error('Failed to send WebSocket message:', error);
        return false;
      }
    }
    return false;
  }, []);

  // Setup ping interval
  const setupPingInterval = useCallback(() => {
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
    }
    
    pingIntervalRef.current = setInterval(() => {
      if (!sendMessage({ type: 'PING' })) {
        // Failed to send ping, connection might be dead
        console.warn('Failed to send ping, connection might be dead');
      }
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
          
          console.log('Metrics updated via WebSocket:', message.data);
          break;

        case 'SUBSCRIPTION_CONFIRMED':
          console.log('WebSocket subscription confirmed:', message.message);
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
          
          reconnectAttemptRef.current = 0;
          setupPingInterval();
          break;

        case 'ERROR':
          console.error('WebSocket error:', message.message, message.code);
          setError(message.message);
          
          if (message.code === WSErrorCode.UNAUTHORIZED) {
            // Token might be expired, try to get new token
            console.log('WebSocket unauthorized, refreshing token...');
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
          break;

        default:
          console.warn('Unknown WebSocket message type:', message);
      }
    } catch (error) {
      console.error('Failed to parse WebSocket message:', event.data, error);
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
      console.log('No access token available, attempting to fetch...');
      try {
        const { data: newTokenData } = await refetchToken();
        if (!newTokenData?.token) {
          console.error('Failed to obtain authentication token after refetch');
          setError('Failed to obtain authentication token');
          setConnectionStatus('error');
          return;
        }
        // Update the token ref immediately
        accessTokenRef.current = newTokenData.token;
      } catch (error) {
        console.error('Failed to fetch WebSocket token:', error);
        setError('Authentication failed');
        setConnectionStatus('error');
        return;
      }
    }

    try {
      const wsUrl = getWebSocketUrl();
      console.log('Connecting to WebSocket:', wsUrl);
      
      setConnectionStatus('connecting');
      setError(null);
      
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      // Connection timeout
      connectionTimeoutRef.current = setTimeout(() => {
        if (ws.readyState === WebSocket.CONNECTING) {
          console.error('WebSocket connection timeout');
          ws.close();
          setConnectionStatus('error');
          setError('Connection timeout');
        }
      }, WS_CONFIG.connectionTimeout);

      ws.onopen = () => {
        console.log('WebSocket connected');
        clearTimeout(connectionTimeoutRef.current!);
        
        // Subscribe to metrics updates with authentication token
        const subscribeMessage: ClientMessage = {
          type: 'SUBSCRIBE_METRICS',
          token: accessTokenRef.current!
        };
        
        if (!sendMessage(subscribeMessage)) {
          console.error('Failed to send subscription message');
          ws.close();
          setConnectionStatus('error');
          setError('Failed to subscribe to metrics');
        }
      };

      ws.onmessage = handleMessage;

      ws.onclose = (event) => {
        console.log('WebSocket closed:', event.code, event.reason);
        clearTimeouts();
        
        if (wsRef.current === ws) {
          wsRef.current = null;
        }
        
        if (!isManualDisconnect) {
          setConnectionStatus('disconnected');
          
          // Attempt to reconnect if not manually disconnected and under retry limit
          if (reconnectAttemptRef.current < WS_CONFIG.maxReconnectAttempts) {
            reconnectAttemptRef.current++;
            console.log(`Attempting reconnect ${reconnectAttemptRef.current}/${WS_CONFIG.maxReconnectAttempts}...`);
            
            reconnectTimeoutRef.current = setTimeout(() => {
              connect();
            }, WS_CONFIG.reconnectInterval);
            
            // Show reconnecting toast
            toast({
              title: t('websocket.reconnecting.title', {}, 'Reconnecting...'),
              description: t('websocket.reconnecting.desc', {}, `Attempt ${reconnectAttemptRef.current}/${WS_CONFIG.maxReconnectAttempts}`),
            });
          } else {
            console.error('Max reconnect attempts reached');
            setConnectionStatus('error');
            setError('Connection lost - max retry attempts reached');
            
            toast({
              title: t('websocket.maxReconnectReached.title', {}, 'Connection Lost'),
              description: t('websocket.maxReconnectReached.desc', {}, 'Unable to restore real-time updates'),
              variant: 'destructive',
            });
          }
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setConnectionStatus('error');
        setError('WebSocket connection error');
        clearTimeouts();
      };

    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
      setConnectionStatus('error');
      setError('Failed to create WebSocket connection');
    }
  }, [getWebSocketUrl, handleMessage, sendMessage, isManualDisconnect, toast, t]);

  // Disconnect from WebSocket
  const disconnect = useCallback(() => {
    console.log('Manually disconnecting WebSocket');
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
    console.log('Manual reconnect requested');
    setIsManualDisconnect(false);
    reconnectAttemptRef.current = 0;
    
    if (wsRef.current) {
      wsRef.current.close();
    }
    
    // Refetch token and connect
    refetchToken().then(() => {
      setTimeout(connect, 100); // Small delay to ensure token is available
    });
  }, [connect, refetchToken]);

  // Start connection when user is authenticated admin - Korean requirement
  useEffect(() => {
    if (isAuthenticated && isAdmin && !isManualDisconnect) {
      console.log('User is authenticated admin, attempting WebSocket connection...');
      connect();
    } else if (isAuthenticated && !isAdmin) {
      console.log('User is authenticated but not admin, WebSocket connection not available');
      setError('Admin privileges required for real-time metrics');
      setConnectionStatus('error');
    } else if (!isAuthenticated) {
      console.log('User not authenticated, WebSocket connection not available');
      setConnectionStatus('disconnected');
    }
  }, [isAuthenticated, isAdmin, connect, isManualDisconnect]);

  // Handle token errors with better user feedback
  useEffect(() => {
    if (tokenError) {
      console.error('Failed to get WebSocket token:', tokenError);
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
        console.error('WebSocket token error details:', {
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

  // Auto-connect on mount when token is available
  useEffect(() => {
    setIsManualDisconnect(false);
    
    // Only set connecting status if we have a token or token loading failed but can retry
    if (tokenData?.token) {
      setConnectionStatus('connecting');
    } else if (tokenError) {
      // Let token error handler manage the error state
      console.log('Waiting for token resolution before connecting');
    } else {
      // Token is loading, wait for it
      console.log('Waiting for WebSocket authentication token...');
    }
    
    return () => {
      // Cleanup on unmount
      setIsManualDisconnect(true);
      clearTimeouts();
      if (wsRef.current) {
        wsRef.current.close();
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
  };
}