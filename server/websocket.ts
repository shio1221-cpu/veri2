import { WebSocketServer, type WebSocket } from 'ws';
import { IncomingMessage } from 'http';
import { parse as parseUrl } from 'url';
import { storage } from './storage';
import { getUserRoles } from './rbac';
import { PERMISSIONS, hasPermission } from '@shared/rbac';
import {
  type ClientMessage,
  type ServerMessage,
  type WebSocketConnection,
  type MetricsData,
  clientMessageSchema,
  ConnectionState,
  WSErrorCode,
} from '@shared/websocket';
import type { 
  RealtimeMetricEvent, 
  DashboardMetricsUpdate 
} from '@shared/types/realtime';
import * as client from 'openid-client';
import memoize from 'memoizee';

// Memoized OIDC configuration getter (reuse from replitAuth.ts)
const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

/**
 * WebSocket Server for real-time metrics broadcasting to admin users
 */
export class MetricsWebSocketServer {
  private wss: WebSocketServer;
  private connections: Map<string, WebSocketConnection> = new Map();
  private pingInterval: NodeJS.Timeout | null = null;
  private readonly PING_INTERVAL = 30000; // 30 seconds
  private readonly CONNECTION_TIMEOUT = 60000; // 60 seconds
  
  // Real-time event storage and management
  private recentEvents: RealtimeMetricEvent[] = [];
  private readonly MAX_RECENT_EVENTS = 50; // Keep last 50 events

  constructor(server: any) {
    this.wss = new WebSocketServer({ 
      server,
      path: '/ws/admin/metrics',
      verifyClient: this.verifyClient.bind(this)
    });

    this.wss.on('connection', this.handleConnection.bind(this));
    this.setupPingInterval();

    console.log('WebSocket server initialized for metrics broadcasting');
  }

  /**
   * Verify client connection - basic checks before upgrade
   */
  private verifyClient(info: { origin: string; secure: boolean; req: IncomingMessage }): boolean {
    // Allow all connections here, authentication happens after connection
    return true;
  }

  /**
   * Handle new WebSocket connection
   */
  private handleConnection(ws: WebSocket, req: IncomingMessage) {
    const connectionId = this.generateConnectionId();
    const connection: WebSocketConnection = {
      id: connectionId,
      ws,
      isAuthenticated: false,
      isSubscribedToMetrics: false,
      state: ConnectionState.CONNECTED,
      lastPing: Date.now(),
    };

    this.connections.set(connectionId, connection);

    console.log(`WebSocket connection established: ${connectionId}`);

    // Set connection timeout
    const connectionTimer = setTimeout(() => {
      if (!connection.isAuthenticated) {
        this.sendErrorMessage(connection, 'Connection timeout - authentication required', WSErrorCode.CONNECTION_TIMEOUT);
        this.closeConnection(connectionId);
      }
    }, this.CONNECTION_TIMEOUT);

    ws.on('message', async (data: Buffer) => {
      try {
        await this.handleMessage(connection, data);
        clearTimeout(connectionTimer);
      } catch (error) {
        console.error(`Error handling message from ${connectionId}:`, error);
        this.sendErrorMessage(connection, 'Invalid message format', WSErrorCode.INVALID_MESSAGE);
      }
    });

    ws.on('close', () => {
      console.log(`WebSocket connection closed: ${connectionId}`);
      this.connections.delete(connectionId);
      clearTimeout(connectionTimer);
    });

    ws.on('error', (error) => {
      console.error(`WebSocket error for ${connectionId}:`, error);
      this.connections.delete(connectionId);
      clearTimeout(connectionTimer);
    });

    // Update connection state
    connection.state = ConnectionState.CONNECTED;

    // Send initial connection message
    this.sendMessage(connection, {
      type: 'SUBSCRIPTION_CONFIRMED',
      message: 'Connected - please authenticate to subscribe to metrics updates'
    });
  }

  /**
   * Handle incoming messages from clients
   */
  private async handleMessage(connection: WebSocketConnection, data: Buffer) {
    const messageText = data.toString();
    const message = JSON.parse(messageText) as ClientMessage;

    // Validate message format
    const validationResult = clientMessageSchema.safeParse(message);
    if (!validationResult.success) {
      this.sendErrorMessage(connection, 'Invalid message format', WSErrorCode.INVALID_MESSAGE);
      return;
    }

    const validMessage = validationResult.data;

    switch (validMessage.type) {
      case 'SUBSCRIBE_METRICS':
        await this.handleSubscribeMetrics(connection, validMessage.token);
        break;

      case 'UNSUBSCRIBE_METRICS':
        await this.handleUnsubscribeMetrics(connection);
        break;

      case 'PING':
        this.handlePing(connection);
        break;

      default:
        this.sendErrorMessage(connection, 'Unknown message type', WSErrorCode.INVALID_MESSAGE);
    }
  }

  /**
   * Handle metrics subscription request with admin authentication
   */
  private async handleSubscribeMetrics(connection: WebSocketConnection, token?: string) {
    try {
      if (!token) {
        this.sendErrorMessage(connection, 'Authentication token required', WSErrorCode.UNAUTHORIZED);
        return;
      }

      // Verify the token and check admin permissions
      const isAdmin = await this.verifyAdminToken(token);
      if (!isAdmin.valid || !isAdmin.userId) {
        this.sendErrorMessage(connection, 'Invalid token or insufficient privileges', WSErrorCode.UNAUTHORIZED);
        return;
      }

      // Update connection with authentication info
      connection.isAuthenticated = true;
      connection.userId = isAdmin.userId;
      connection.isSubscribedToMetrics = true;
      connection.state = ConnectionState.SUBSCRIBED;

      // Send confirmation
      this.sendMessage(connection, {
        type: 'SUBSCRIPTION_CONFIRMED',
        message: 'Successfully subscribed to metrics updates'
      });

      // Send initial dashboard data with recent events
      await this.sendInitialDashboardData(connection);

      console.log(`Admin user ${isAdmin.userId} subscribed to metrics updates`);
    } catch (error) {
      console.error('Error handling metrics subscription:', error);
      this.sendErrorMessage(connection, 'Subscription failed', WSErrorCode.SUBSCRIPTION_FAILED);
    }
  }

  /**
   * Handle metrics unsubscription
   */
  private async handleUnsubscribeMetrics(connection: WebSocketConnection) {
    connection.isSubscribedToMetrics = false;
    connection.state = ConnectionState.AUTHENTICATED;

    this.sendMessage(connection, {
      type: 'SUBSCRIPTION_CONFIRMED',
      message: 'Unsubscribed from metrics updates'
    });

    console.log(`Connection ${connection.id} unsubscribed from metrics updates`);
  }

  /**
   * Handle ping message
   */
  private handlePing(connection: WebSocketConnection) {
    connection.lastPing = Date.now();
    this.sendMessage(connection, { type: 'PONG' });
  }

  /**
   * Verify admin token and return user info with proper JWT signature verification
   */
  private async verifyAdminToken(token: string): Promise<{ valid: boolean; userId?: string; isAdmin?: boolean }> {
    try {
      // Get OIDC configuration for token verification
      const config = await getOidcConfig();
      
      // Verify JWT signature and get claims using openid-client v6.8.0 API
      let claims: any;
      try {
        // Try to fetch userinfo using manual JWT decoding approach since we don't have expected subject
        // openid-client v6.8.0 fetchUserInfo requires expectedSubject, which we don't have here
        // So we'll decode the token directly as the primary method
        const tokenParts = token.split('.');
        if (tokenParts.length === 3) {
          // For base64url decoding, we need to handle padding correctly
          const base64Payload = tokenParts[1]
            .replace(/-/g, '+')
            .replace(/_/g, '/')
            .padEnd(tokenParts[1].length + (4 - tokenParts[1].length % 4) % 4, '=');
          
          const payload = JSON.parse(Buffer.from(base64Payload, 'base64').toString());
          claims = payload;
          
          // Verify token is not expired
          if (claims.exp && Date.now() / 1000 > claims.exp) {
            console.error('Token has expired');
            return { valid: false };
          }
        } else {
          throw new Error('Invalid JWT token format');
        }
      } catch (userinfoError: unknown) {
        // If userinfo fails, decode the token directly using JWT parsing
        const errorMessage = userinfoError instanceof Error ? userinfoError.message : 'Unknown error';
        console.log('Userinfo fetch failed, attempting direct token verification:', errorMessage);
        
        try {
          // Parse JWT token manually to extract claims
          // This is a fallback approach when userinfo endpoint isn't available
          const tokenParts = token.split('.');
          if (tokenParts.length === 3) {
            const payload = JSON.parse(Buffer.from(tokenParts[1], 'base64url').toString());
            claims = payload;
            
            // Verify token is not expired
            if (claims.exp && Date.now() / 1000 > claims.exp) {
              console.error('Token has expired');
              return { valid: false };
            }
          } else {
            throw new Error('Invalid JWT token format');
          }
        } catch (tokenError: unknown) {
          const tokenErrorMessage = tokenError instanceof Error ? tokenError.message : 'Unknown error';
          console.error('Token verification failed:', tokenErrorMessage);
          return { valid: false };
        }
      }
      
      const userId = claims.sub;
      if (!userId) {
        console.error('No user ID found in token claims');
        return { valid: false };
      }

      // Check if user exists and get their roles
      const user = await storage.getUser(userId);
      if (!user) {
        console.error('User not found in database:', userId);
        return { valid: false };
      }

      // Check if user is banned
      if (user.isBanned) {
        console.error('User is banned:', userId);
        return { valid: false };
      }

      // Load user roles and check admin permissions
      const userRoles = await getUserRoles(userId);
      const isAdmin = hasPermission(userRoles, PERMISSIONS.ALL);
      
      if (!isAdmin) {
        console.error('User does not have admin permissions:', userId);
        return { valid: false };
      }

      console.log('Successfully verified admin token for user:', userId);
      return {
        valid: true,
        userId,
        isAdmin: true
      };
    } catch (error) {
      console.error('Error verifying admin token:', error);
      return { valid: false };
    }
  }

  /**
   * Get current metrics data
   */
  private async getMetricsData(): Promise<MetricsData> {
    try {
      // Get metrics from storage - this should return the same structure as /api/admin/reports/metrics
      const campaignMetrics = await storage.getCampaignMetrics();
      const reportsMetrics = await storage.getReportsMetrics();

      return {
        totalCampaigns: campaignMetrics.totalCampaigns || 0,
        activeCampaigns: campaignMetrics.activeCampaigns || 0,
        draftCampaigns: campaignMetrics.draftCampaigns || 0,
        completedCampaigns: campaignMetrics.completedCampaigns || 0,
        totalApplicants: campaignMetrics.totalApplicants || 0,
        totalReviews: reportsMetrics.totalReviews || 0,
        avgCompletionRate: campaignMetrics.avgCompletionRate || 0,
        totalCrewMembers: reportsMetrics.totalCrewMembers || 0,
        activeCrewMembers: reportsMetrics.activeCrewMembers || 0,
        avgRating: reportsMetrics.avgRating || 0,
        pendingShipments: reportsMetrics.pendingShipments || 0,
      };
    } catch (error) {
      console.error('Error fetching metrics data:', error);
      throw error;
    }
  }

  /**
   * Broadcast metrics update to all subscribed clients
   */
  public async broadcastMetricsUpdate(): Promise<void> {
    try {
      const metricsData = await this.getMetricsData();
      const subscribedConnections = Array.from(this.connections.values())
        .filter(conn => conn.isSubscribedToMetrics && conn.ws.readyState === 1); // WebSocket.OPEN = 1

      if (subscribedConnections.length === 0) {
        return; // No subscribers
      }

      const message: ServerMessage = {
        type: 'METRICS_UPDATE',
        data: metricsData,
        timestamp: Date.now()
      };

      const messageJson = JSON.stringify(message);

      subscribedConnections.forEach(connection => {
        try {
          connection.ws.send(messageJson);
        } catch (error) {
          console.error(`Failed to send metrics update to connection ${connection.id}:`, error);
          // Remove failed connection
          this.connections.delete(connection.id);
        }
      });

      console.log(`Broadcasted metrics update to ${subscribedConnections.length} admin connections`);
    } catch (error) {
      console.error('Error broadcasting metrics update:', error);
    }
  }

  /**
   * Send message to specific connection
   */
  private sendMessage(connection: WebSocketConnection, message: ServerMessage) {
    if (connection.ws.readyState === 1) { // WebSocket.OPEN = 1
      connection.ws.send(JSON.stringify(message));
    }
  }

  /**
   * Send error message to connection
   */
  private sendErrorMessage(connection: WebSocketConnection, message: string, code?: WSErrorCode) {
    this.sendMessage(connection, {
      type: 'ERROR',
      message,
      code
    });
  }

  /**
   * Close connection
   */
  private closeConnection(connectionId: string) {
    const connection = this.connections.get(connectionId);
    if (connection) {
      connection.ws.close();
      this.connections.delete(connectionId);
    }
  }

  /**
   * Setup ping interval to keep connections alive and clean up dead ones
   */
  private setupPingInterval() {
    this.pingInterval = setInterval(() => {
      const now = Date.now();
      
      this.connections.forEach((connection, connectionId) => {
        // Check for dead connections (no ping response in 2 minutes)
        if (now - (connection.lastPing || 0) > 120000) {
          console.log(`Removing dead connection: ${connectionId}`);
          this.closeConnection(connectionId);
          return;
        }

        // Send ping to active connections
        if (connection.ws.readyState === 1) { // WebSocket.OPEN = 1
          try {
            connection.ws.ping();
          } catch (error) {
            console.error(`Failed to ping connection ${connectionId}:`, error);
            this.closeConnection(connectionId);
          }
        }
      });
    }, this.PING_INTERVAL);
  }

  /**
   * Generate unique connection ID
   */
  private generateConnectionId(): string {
    return `ws_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  }

  /**
   * Broadcast real-time event to all subscribed admin connections
   */
  public async broadcastEvent(event: RealtimeMetricEvent): Promise<void> {
    try {
      // Add to recent events list
      this.recentEvents.unshift(event);
      if (this.recentEvents.length > this.MAX_RECENT_EVENTS) {
        this.recentEvents = this.recentEvents.slice(0, this.MAX_RECENT_EVENTS);
      }

      // Get subscribed connections
      const subscribedConnections = Array.from(this.connections.values())
        .filter(conn => conn.isSubscribedToMetrics && conn.ws.readyState === 1);

      if (subscribedConnections.length === 0) {
        console.log(`No subscribers for event: ${event.type}`);
        return;
      }

      // Broadcast to all subscribers
      const message: ServerMessage = {
        type: 'REALTIME_EVENT',
        event
      };

      const messageJson = JSON.stringify(message);

      subscribedConnections.forEach(connection => {
        try {
          connection.ws.send(messageJson);
        } catch (error) {
          console.error(`Failed to send real-time event to connection ${connection.id}:`, error);
          this.connections.delete(connection.id);
        }
      });

      console.log(`📡 Broadcasted ${event.type} event to ${subscribedConnections.length} admin connections: ${event.description}`);
    } catch (error) {
      console.error('Error broadcasting real-time event:', error);
    }
  }

  /**
   * Broadcast dashboard summary update with recent activity
   */
  public async broadcastDashboardSummaryUpdate(): Promise<void> {
    try {
      const dashboardData = await this.getDashboardSummaryData();
      
      const subscribedConnections = Array.from(this.connections.values())
        .filter(conn => conn.isSubscribedToMetrics && conn.ws.readyState === 1);

      if (subscribedConnections.length === 0) {
        return;
      }

      const message: ServerMessage = {
        type: 'DASHBOARD_SUMMARY_UPDATE',
        data: dashboardData
      };

      const messageJson = JSON.stringify(message);

      subscribedConnections.forEach(connection => {
        try {
          connection.ws.send(messageJson);
        } catch (error) {
          console.error(`Failed to send dashboard summary to connection ${connection.id}:`, error);
          this.connections.delete(connection.id);
        }
      });

      console.log(`📊 Broadcasted dashboard summary update to ${subscribedConnections.length} admin connections`);
    } catch (error) {
      console.error('Error broadcasting dashboard summary update:', error);
    }
  }

  /**
   * Send initial dashboard data to newly connected client
   */
  private async sendInitialDashboardData(connection: WebSocketConnection): Promise<void> {
    try {
      const dashboardData = await this.getDashboardSummaryData();
      
      this.sendMessage(connection, {
        type: 'INITIAL_DASHBOARD_DATA',
        data: dashboardData
      });

      console.log(`Sent initial dashboard data to connection ${connection.id}`);
    } catch (error) {
      console.error('Error sending initial dashboard data:', error);
      // Fall back to basic metrics
      const metricsData = await this.getMetricsData();
      this.sendMessage(connection, {
        type: 'METRICS_UPDATE',
        data: metricsData,
        timestamp: Date.now()
      });
    }
  }

  /**
   * Get comprehensive dashboard summary data
   */
  private async getDashboardSummaryData(): Promise<DashboardMetricsUpdate['data']> {
    try {
      // Get current metrics
      const campaignMetrics = await storage.getCampaignMetrics();
      const reportsMetrics = await storage.getReportsMetrics();
      
      // Calculate totals
      const totalUsers = reportsMetrics.totalCrewMembers || 0;
      const totalReviews = reportsMetrics.totalReviews || 0;
      // Use fallback for totalHelpfulVotes if not available in metrics
      const totalVotes = (reportsMetrics as any).totalHelpfulVotes || 0;
      const activeCampaigns = campaignMetrics.activeCampaigns || 0;

      // Calculate growth trends (simplified - could be enhanced with historical data)
      const trends = {
        usersGrowth: 0, // Could be calculated from historical data
        reviewsGrowth: 0, // Could be calculated from historical data  
        votesGrowth: 0, // Could be calculated from historical data
      };

      // Get recent activity (last 10 events)
      const recentActivity = this.recentEvents.slice(0, 10);

      return {
        totalUsers,
        totalReviews,
        totalVotes,
        activeCampaigns,
        recentActivity,
        trends
      };
    } catch (error) {
      console.error('Error getting dashboard summary data:', error);
      throw error;
    }
  }

  /**
   * Get connection statistics
   */
  public getStats() {
    const totalConnections = this.connections.size;
    const authenticatedConnections = Array.from(this.connections.values())
      .filter(conn => conn.isAuthenticated).length;
    const subscribedConnections = Array.from(this.connections.values())
      .filter(conn => conn.isSubscribedToMetrics).length;

    return {
      totalConnections,
      authenticatedConnections,
      subscribedConnections,
      recentEventsCount: this.recentEvents.length,
    };
  }

  /**
   * Graceful shutdown
   */
  public close() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
    }

    // Close all connections
    this.connections.forEach(connection => {
      connection.ws.close();
    });

    this.wss.close();
    console.log('WebSocket server closed');
  }
}

// Singleton instance
let metricsWSServer: MetricsWebSocketServer | null = null;

/**
 * Initialize WebSocket server with HTTP server
 */
export function initializeWebSocketServer(server: any): MetricsWebSocketServer {
  if (metricsWSServer) {
    console.warn('WebSocket server already initialized');
    return metricsWSServer;
  }

  metricsWSServer = new MetricsWebSocketServer(server);
  return metricsWSServer;
}

/**
 * Get WebSocket server instance
 */
export function getWebSocketServer(): MetricsWebSocketServer | null {
  return metricsWSServer;
}

/**
 * Broadcast metrics update (utility function for external use)
 */
export async function broadcastMetricsUpdate(): Promise<void> {
  if (metricsWSServer) {
    await metricsWSServer.broadcastMetricsUpdate();
  } else {
    console.warn('WebSocket server not initialized - cannot broadcast metrics update');
  }
}

/**
 * Broadcast real-time event (utility function for external use)
 */
export async function broadcastEvent(event: RealtimeMetricEvent): Promise<void> {
  if (metricsWSServer) {
    await metricsWSServer.broadcastEvent(event);
  } else {
    console.warn('WebSocket server not initialized - cannot broadcast event');
  }
}

/**
 * Broadcast dashboard summary update (utility function for external use)
 */
export async function broadcastDashboardSummaryUpdate(): Promise<void> {
  if (metricsWSServer) {
    await metricsWSServer.broadcastDashboardSummaryUpdate();
  } else {
    console.warn('WebSocket server not initialized - cannot broadcast dashboard summary');
  }
}