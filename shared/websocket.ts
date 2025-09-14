import { z } from "zod";
import type { RealtimeMetricEvent, DashboardMetricsUpdate } from './types/realtime';

// WebSocket message types for real-time communication

// Metrics data structure based on existing /api/admin/reports/metrics endpoint
export interface MetricsData {
  totalCampaigns: number;
  activeCampaigns: number;
  draftCampaigns: number;
  completedCampaigns: number;
  totalApplicants: number;
  totalReviews: number;
  avgCompletionRate: number;
  totalCrewMembers: number;
  activeCrewMembers: number;
  avgRating: number;
  pendingShipments: number;
}

// Client-to-Server WebSocket messages
export interface SubscribeMetricsMessage {
  type: 'SUBSCRIBE_METRICS';
  token?: string; // Authentication token for admin verification
}

export interface UnsubscribeMetricsMessage {
  type: 'UNSUBSCRIBE_METRICS';
}

export interface PingMessage {
  type: 'PING';
}

export type ClientMessage = 
  | SubscribeMetricsMessage
  | UnsubscribeMetricsMessage
  | PingMessage;

// Server-to-Client WebSocket messages
export interface MetricsUpdateMessage {
  type: 'METRICS_UPDATE';
  data: MetricsData;
  timestamp: number;
}

export interface SubscriptionConfirmedMessage {
  type: 'SUBSCRIPTION_CONFIRMED';
  message: string;
}

export interface ErrorMessage {
  type: 'ERROR';
  message: string;
  code?: string;
}

export interface PongMessage {
  type: 'PONG';
}

export interface RealtimeEventMessage {
  type: 'REALTIME_EVENT';
  event: RealtimeMetricEvent;
}

export interface DashboardSummaryMessage {
  type: 'DASHBOARD_SUMMARY_UPDATE';
  data: DashboardMetricsUpdate['data'];
}

export interface InitialDashboardDataMessage {
  type: 'INITIAL_DASHBOARD_DATA';
  data: DashboardMetricsUpdate['data'];
}

export type ServerMessage = 
  | MetricsUpdateMessage
  | SubscriptionConfirmedMessage
  | ErrorMessage
  | PongMessage
  | RealtimeEventMessage
  | DashboardSummaryMessage
  | InitialDashboardDataMessage;

// WebSocket connection states
export enum ConnectionState {
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  AUTHENTICATED = 'authenticated',
  SUBSCRIBED = 'subscribed',
  DISCONNECTED = 'disconnected',
  ERROR = 'error'
}

// Client connection interface for server-side management
export interface WebSocketConnection {
  id: string;
  ws: any; // WebSocket instance
  isAuthenticated: boolean;
  isSubscribedToMetrics: boolean;
  userId?: string;
  lastPing?: number;
  state: ConnectionState;
}

// Validation schemas for message parsing
export const subscribeMetricsMessageSchema = z.object({
  type: z.literal('SUBSCRIBE_METRICS'),
  token: z.string().optional(),
});

export const unsubscribeMetricsMessageSchema = z.object({
  type: z.literal('UNSUBSCRIBE_METRICS'),
});

export const pingMessageSchema = z.object({
  type: z.literal('PING'),
});

export const clientMessageSchema = z.union([
  subscribeMetricsMessageSchema,
  unsubscribeMetricsMessageSchema,
  pingMessageSchema,
]);

// WebSocket error codes
export enum WSErrorCode {
  UNAUTHORIZED = 'UNAUTHORIZED',
  INVALID_MESSAGE = 'INVALID_MESSAGE',
  SUBSCRIPTION_FAILED = 'SUBSCRIPTION_FAILED',
  CONNECTION_TIMEOUT = 'CONNECTION_TIMEOUT',
  RATE_LIMITED = 'RATE_LIMITED'
}