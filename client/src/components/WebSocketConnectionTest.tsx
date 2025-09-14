import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { Wifi, WifiOff, AlertCircle, RefreshCw, Zap, Activity, TestTube } from 'lucide-react';

interface ConnectionMessage {
  timestamp: string;
  type: 'info' | 'success' | 'error' | 'event';
  message: string;
}

export function WebSocketConnectionTest() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ConnectionMessage[]>([]);
  const [receivedEvents, setReceivedEvents] = useState<any[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  // Get WebSocket auth token
  const { data: tokenData } = useQuery<{token: string; expiresAt: number}>({
    queryKey: ['/api/auth/ws-token'],
    retry: false,
    enabled: !!user,
    refetchOnWindowFocus: false,
    staleTime: 0,
  });

  const addMessage = (type: ConnectionMessage['type'], message: string) => {
    setMessages(prev => [...prev, {
      timestamp: new Date().toLocaleTimeString(),
      type,
      message
    }]);
  };

  const getWebSocketUrl = () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    return `${protocol}//${host}/ws/admin/metrics`;
  };

  const testConnection = async () => {
    if (wsRef.current) {
      wsRef.current.close();
    }

    setConnectionStatus('connecting');
    setConnectionError(null);
    setMessages([]);
    setReceivedEvents([]);
    
    const wsUrl = getWebSocketUrl();
    addMessage('info', `🔗 Attempting connection to: ${wsUrl}`);
    
    if (!tokenData?.token) {
      addMessage('error', '❌ No authentication token available');
      setConnectionStatus('error');
      setConnectionError('Authentication token required');
      return;
    }

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;
      
      // Connection timeout
      const connectionTimeout = setTimeout(() => {
        if (ws.readyState === WebSocket.CONNECTING) {
          addMessage('error', '⏰ Connection timeout after 10 seconds');
          ws.close();
          setConnectionStatus('error');
          setConnectionError('Connection timeout');
        }
      }, 10000);
      
      ws.onopen = () => {
        clearTimeout(connectionTimeout);
        setConnectionStatus('connected');
        addMessage('success', '✅ WebSocket connection established');
        
        // Send authentication and subscription
        const subscribeMessage = {
          type: 'SUBSCRIBE_METRICS',
          token: tokenData.token
        };
        
        ws.send(JSON.stringify(subscribeMessage));
        addMessage('info', '🔑 Sent authentication and subscription request');
      };
      
      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          addMessage('event', `📨 Received: ${message.type}`);
          
          // Store received events for debugging
          setReceivedEvents(prev => [
            ...prev.slice(-9), // Keep last 10 events
            {
              timestamp: new Date().toISOString(),
              ...message
            }
          ]);

          // Handle different message types
          switch (message.type) {
            case 'SUBSCRIPTION_CONFIRMED':
              addMessage('success', '🎯 Subscription confirmed - ready for real-time updates');
              toast({
                title: '🎉 WebSocket Connected',
                description: 'Real-time metrics are now active',
              });
              break;
              
            case 'METRICS_UPDATE':
              addMessage('event', `📊 Metrics update received (${Object.keys(message.data || {}).length} fields)`);
              break;
              
            case 'REALTIME_EVENT':
              addMessage('event', `🔔 Live event: ${message.event?.type} - ${message.event?.description}`);
              break;
              
            case 'ERROR':
              addMessage('error', `🚨 Server error: ${message.message}`);
              setConnectionError(message.message);
              break;
              
            case 'PONG':
              addMessage('info', '🏓 Pong received');
              break;
              
            default:
              addMessage('info', `❓ Unknown message type: ${message.type}`);
          }
          
        } catch (error) {
          addMessage('error', `💥 Failed to parse message: ${error}`);
        }
      };
      
      ws.onclose = (event) => {
        clearTimeout(connectionTimeout);
        setConnectionStatus('disconnected');
        addMessage('info', `🔌 WebSocket connection closed (Code: ${event.code}, Reason: ${event.reason || 'None'})`);
        
        if (event.code !== 1000) { // Not a normal closure
          setConnectionError(`Connection closed with code ${event.code}: ${event.reason}`);
        }
      };
      
      ws.onerror = (error) => {
        clearTimeout(connectionTimeout);
        setConnectionStatus('error');
        const errorMessage = `WebSocket connection failed: ${error}`;
        addMessage('error', `💥 ${errorMessage}`);
        setConnectionError(errorMessage);
      };
      
    } catch (error) {
      setConnectionStatus('error');
      const errorMessage = `Failed to create WebSocket: ${error}`;
      addMessage('error', `💥 ${errorMessage}`);
      setConnectionError(errorMessage);
    }
  };

  const disconnect = () => {
    if (wsRef.current) {
      wsRef.current.close(1000, 'Manual disconnect');
      wsRef.current = null;
      addMessage('info', '👋 Manually disconnected');
    }
  };

  const sendPing = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'PING' }));
      addMessage('info', '🏓 Ping sent');
    }
  };

  const triggerTestEvent = async () => {
    try {
      const response = await fetch('/api/admin/test/trigger-event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType: 'user_joined' })
      });
      
      if (response.ok) {
        addMessage('success', '🧪 Test event triggered successfully');
        toast({
          title: '🧪 Test Event Sent',
          description: 'Check for real-time update in the feed',
        });
      } else {
        const error = await response.text();
        addMessage('error', `❌ Failed to trigger test event: ${error}`);
      }
    } catch (error) {
      addMessage('error', `💥 Test event error: ${error}`);
    }
  };

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const getStatusIcon = () => {
    switch (connectionStatus) {
      case 'connected': return <Wifi className="h-4 w-4" />;
      case 'connecting': return <RefreshCw className="h-4 w-4 animate-spin" />;
      case 'error': return <AlertCircle className="h-4 w-4" />;
      default: return <WifiOff className="h-4 w-4" />;
    }
  };

  const getStatusColor = () => {
    switch (connectionStatus) {
      case 'connected': return 'default';
      case 'connecting': return 'secondary';
      case 'error': return 'destructive';
      default: return 'secondary';
    }
  };

  return (
    <div className="space-y-6" data-testid="websocket-connection-test">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TestTube className="h-5 w-5" />
            WebSocket Connection Test
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Connection Status */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              {getStatusIcon()}
              <Badge variant={getStatusColor() as any}>
                {connectionStatus.charAt(0).toUpperCase() + connectionStatus.slice(1)}
              </Badge>
            </div>
            
            <div className="flex gap-2">
              <Button 
                onClick={testConnection} 
                disabled={connectionStatus === 'connecting'} 
                size="sm"
                data-testid="button-test-connection"
              >
                {connectionStatus === 'connecting' ? 'Connecting...' : 'Test Connection'}
              </Button>
              
              <Button 
                onClick={disconnect} 
                disabled={connectionStatus !== 'connected'} 
                variant="outline" 
                size="sm"
                data-testid="button-disconnect"
              >
                Disconnect
              </Button>
              
              {connectionStatus === 'connected' && (
                <>
                  <Button onClick={sendPing} variant="outline" size="sm" data-testid="button-ping">
                    Send Ping
                  </Button>
                  <Button onClick={triggerTestEvent} variant="outline" size="sm" data-testid="button-trigger-event">
                    <Zap className="h-4 w-4 mr-1" />
                    Test Event
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Connection Info */}
          <div className="text-sm text-muted-foreground">
            <p><strong>WebSocket URL:</strong> {getWebSocketUrl()}</p>
            <p><strong>Auth Token:</strong> {tokenData?.token ? '✅ Available' : '❌ Not available'}</p>
            <p><strong>User:</strong> {user ? `${user.firstName || 'Unknown'} ${user.lastName || ''} (${user.id})` : 'Not authenticated'}</p>
          </div>

          {/* Connection Error */}
          {connectionError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md" data-testid="connection-error">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <p className="text-red-800 text-sm font-medium">Connection Error:</p>
              </div>
              <p className="text-red-700 text-sm mt-1">{connectionError}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Connection Messages */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Connection Log
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-64">
            <div className="space-y-1" data-testid="connection-log">
              {messages.length === 0 ? (
                <p className="text-muted-foreground text-sm">No messages yet. Click "Test Connection" to start.</p>
              ) : (
                messages.map((msg, index) => (
                  <div key={index} className={`text-sm font-mono p-2 rounded ${
                    msg.type === 'success' ? 'bg-green-50 text-green-800' :
                    msg.type === 'error' ? 'bg-red-50 text-red-800' :
                    msg.type === 'event' ? 'bg-blue-50 text-blue-800' :
                    'bg-gray-50 text-gray-700'
                  }`}>
                    <span className="text-xs text-muted-foreground">{msg.timestamp}</span>
                    {' • '}
                    {msg.message}
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Received Events */}
      {receivedEvents.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent WebSocket Events</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-48">
              <div className="space-y-2" data-testid="received-events">
                {receivedEvents.map((event, index) => (
                  <div key={index} className="p-3 bg-gray-50 rounded text-sm">
                    <div className="font-medium text-xs text-muted-foreground mb-1">
                      {new Date(event.timestamp).toLocaleTimeString()}
                    </div>
                    <pre className="text-xs overflow-auto">
                      {JSON.stringify(event, null, 2)}
                    </pre>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
}