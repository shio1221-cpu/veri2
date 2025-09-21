import { WebSocketServer, type WebSocket } from 'ws';
import { IncomingMessage } from 'http';
import { parse as parseUrl } from 'url';
import { storage } from './storage';
import crypto from 'crypto';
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
  
  // Server health monitoring
  private serverStartTime: number = Date.now();
  private totalConnectionsCreated: number = 0;
  private totalConnectionErrors: number = 0;

  constructor(server: any) {
    this.wss = new WebSocketServer({ 
      server,
      path: '/ws/admin/metrics',
      verifyClient: this.verifyClient.bind(this)
    });

    this.wss.on('connection', this.handleConnection.bind(this));
    this.setupPingInterval();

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
    const clientIP = req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];
    
    
    const connection: WebSocketConnection = {
      id: connectionId,
      ws,
      isAuthenticated: false,
      isSubscribedToMetrics: false,
      state: ConnectionState.CONNECTED,
      lastPing: Date.now(),
    };

    this.connections.set(connectionId, connection);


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
        this.sendErrorMessage(connection, 'Invalid message format', WSErrorCode.INVALID_MESSAGE);
      }
    });

    ws.on('close', (code: number, reason: Buffer) => {
      const reasonString = reason.toString();
      
      // Log close code meanings for debugging
      const closeCodeMeaning = this.getCloseCodeMeaning(code);
      
      try {
        this.connections.delete(connectionId);
        clearTimeout(connectionTimer);
      } catch (error) {
      }
    });

    ws.on('error', (error) => {
      // Handle WebSocket errors
      try {
        this.connections.delete(connectionId);
        clearTimeout(connectionTimer);
      } catch (cleanupError) {
        // Ignore cleanup errors
      }
    });

    // Update connection state
    connection.state = ConnectionState.CONNECTED;

    // Send initial connection message
    try {
      this.sendMessage(connection, {
        type: 'SUBSCRIPTION_CONFIRMED',
        message: 'Connected - please authenticate to subscribe to metrics updates'
      });
    } catch (error) {
    }
  }

  /**
   * Handle incoming messages from clients
   */
  private async handleMessage(connection: WebSocketConnection, data: Buffer) {
    try {
      const messageText = data.toString();
      
      let message: any;
      try {
        message = JSON.parse(messageText) as ClientMessage;
      } catch (parseError) {
        this.sendErrorMessage(connection, 'Invalid JSON format', WSErrorCode.INVALID_MESSAGE);
        return;
      }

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
    } catch (error) {
      this.sendErrorMessage(connection, 'Internal server error', WSErrorCode.INVALID_MESSAGE);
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
      try {
        await this.sendInitialDashboardData(connection);
      } catch (dataError) {
        // Don't fail subscription if initial data fails
      }

    } catch (error) {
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

  }

  /**
   * Handle ping message from client
   */
  private handlePing(connection: WebSocketConnection) {
    try {
      connection.lastPing = Date.now();
      
      this.sendMessage(connection, { type: 'PONG' });
      
      // Log connection health status
      const healthStatus = {
        connectionId: connection.id,
        isAuthenticated: connection.isAuthenticated,
        isSubscribed: connection.isSubscribedToMetrics,
        readyState: connection.ws.readyState,
        lastPing: connection.lastPing
      };
    } catch (error) {
    }
  }

  /**
   * Verify admin token and return user info with session-based authentication
   */
  private async verifyAdminToken(token: string): Promise<{ valid: boolean; userId?: string; isAdmin?: boolean }> {
    try {
      
      // Decode the base64 token
      let decodedToken: string;
      try {
        decodedToken = Buffer.from(token, 'base64').toString('utf-8');
      } catch (decodeError) {
        return { valid: false };
      }

      // Parse token format: userId:timestamp:signature
      const tokenParts = decodedToken.split(':');
      if (tokenParts.length !== 3) {
        return { valid: false };
      }

      const [userId, timestampStr, receivedSignature] = tokenParts;
      const timestamp = parseInt(timestampStr, 10);

      if (!userId || isNaN(timestamp)) {
        return { valid: false };
      }

      // Check token expiration (1 hour)
      const now = Date.now();
      const tokenAge = now - timestamp;
      const maxAge = 60 * 60 * 1000; // 1 hour

      if (tokenAge > maxAge) {
        return { valid: false };
      }

      // Verify signature
      const sessionSecret = process.env.SESSION_SECRET || 'fallback-secret';
      const tokenData = `${userId}:${timestamp}`;
      
      const expectedSignature = crypto
        .createHmac('sha256', sessionSecret)
        .update(tokenData)
        .digest('hex')
        .substring(0, 16);

      if (receivedSignature !== expectedSignature) {
        return { valid: false };
      }

      // Check if user exists in database
      const user = await storage.getUser(userId);
      if (!user) {
        return { valid: false };
      }

      // Check if user is banned
      if (user.isBanned) {
        return { valid: false };
      }

      // Load user roles and check admin permissions
      const userRoles = await getUserRoles(userId);
      const isAdmin = hasPermission(userRoles, PERMISSIONS.ALL);
      
      if (!isAdmin) {
        return { valid: false };
      }

      return {
        valid: true,
        userId,
        isAdmin: true
      };
    } catch (error) {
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
          // Remove failed connection
          this.connections.delete(connection.id);
        }
      });

    } catch (error) {
    }
  }

  /**
   * Send message to specific connection
   */
  private sendMessage(connection: WebSocketConnection, message: ServerMessage) {
    try {
      if (connection.ws.readyState === 1) { // WebSocket.OPEN = 1
        const messageStr = JSON.stringify(message);
        connection.ws.send(messageStr);
      } else {
      }
    } catch (error) {
      // Remove connection if sending fails consistently
      this.connections.delete(connection.id);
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
   * Setup enhanced ping interval to keep connections alive and clean up dead ones
   */
  private setupPingInterval() {
    this.pingInterval = setInterval(() => {
      const now = Date.now();
      const deadConnectionThreshold = 120000; // 2 minutes
      
      
      this.connections.forEach((connection, connectionId) => {
        try {
          // Check for dead connections (no ping response in 2 minutes)
          const timeSinceLastPing = now - (connection.lastPing || 0);
          
          if (timeSinceLastPing > deadConnectionThreshold) {
            this.closeConnection(connectionId);
            return;
          }

          // Send ping to active connections
          if (connection.ws.readyState === 1) { // WebSocket.OPEN = 1
            try {
              connection.ws.ping();
            } catch (error) {
              this.closeConnection(connectionId);
            }
          } else {
            this.closeConnection(connectionId);
          }
        } catch (error) {
          this.closeConnection(connectionId);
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
   * Get human-readable meaning of WebSocket close codes
   */
  private getCloseCodeMeaning(code: number): string {
    switch (code) {
      // Standard close codes (1000-2999)
      case 1000: return 'Normal Closure - Connection completed successfully';
      case 1001: return 'Going Away - Server/client is going away';
      case 1002: return 'Protocol Error - WebSocket protocol error';
      case 1003: return 'Unsupported Data - Received unsupported data type';
      case 1004: return 'Reserved - Should not be used';
      case 1005: return 'No Status - No status code provided';
      case 1006: return 'Abnormal Closure - Connection lost unexpectedly (no close frame)';
      case 1007: return 'Invalid Data - Received invalid UTF-8 data';
      case 1008: return 'Policy Violation - Message violates policy';
      case 1009: return 'Message Too Big - Message is too large';
      case 1010: return 'Missing Extension - Expected extension not negotiated';
      case 1011: return 'Internal Error - Server encountered unexpected condition';
      case 1012: return 'Service Restart - Service is restarting';
      case 1013: return 'Try Again Later - Service is temporarily overloaded';
      case 1014: return 'Bad Gateway - Server acting as gateway received invalid response';
      case 1015: return 'TLS Handshake - TLS handshake failed';
      
      // Application-defined codes (4000-4999)
      case 4001: return 'Ping Timeout - No pong response received for too long';
      case 4002: return 'Pong Timeout - No response to ping within timeout period';
      
      // Unknown codes
      default:
        if (code >= 3000 && code <= 3999) {
          return `Library/Framework Code ${code} - Reserved for extensions`;
        } else if (code >= 4000 && code <= 4999) {
          return `Application Code ${code} - Defined by application`;
        } else {
          return `Unknown Code ${code} - Check WebSocket specification`;
        }
    }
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
          this.connections.delete(connection.id);
        }
      });

    } catch (error) {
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
          this.connections.delete(connection.id);
        }
      });

    } catch (error) {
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

    } catch (error) {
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
  }
}

// Singleton instance
let metricsWSServer: MetricsWebSocketServer | null = null;

/**
 * Initialize WebSocket server with HTTP server
 */
export function initializeWebSocketServer(server: any): MetricsWebSocketServer {
  if (metricsWSServer) {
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
  }
}

/**
 * Broadcast real-time event (utility function for external use)
 */
export async function broadcastEvent(event: RealtimeMetricEvent): Promise<void> {
  if (metricsWSServer) {
    await metricsWSServer.broadcastEvent(event);
  } else {
  }
}

/**
 * Broadcast dashboard summary update (utility function for external use)
 */
export async function broadcastDashboardSummaryUpdate(): Promise<void> {
  if (metricsWSServer) {
    await metricsWSServer.broadcastDashboardSummaryUpdate();
  } else {
  }
}