import { QueryClient, QueryFunction } from "@tanstack/react-query";

// Enhanced error class to handle server messageKey responses
export class ServerError extends Error {
  messageKey?: string;
  params?: Record<string, any>;
  status: number;
  
  constructor(status: number, messageKey?: string, params?: Record<string, any>, fallbackMessage?: string) {
    super(fallbackMessage || `Server error: ${status}`);
    this.status = status;
    this.messageKey = messageKey;
    this.params = params;
    this.name = 'ServerError';
  }
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    try {
      const responseData = await res.json();
      
      // Check if server sent messageKey structure
      if (responseData.messageKey) {
        throw new ServerError(
          res.status,
          responseData.messageKey,
          responseData.params || {},
          responseData.message // fallback for compatibility
        );
      }
      
      // Fallback to old message structure
      const message = responseData.message || responseData.error || res.statusText;
      throw new ServerError(res.status, undefined, {}, message);
    } catch (jsonError) {
      // If response is not JSON, fall back to text
      const text = await res.text() || res.statusText;
      throw new ServerError(res.status, undefined, {}, text);
    }
  }
}

// Helper function to get translated error message
export function getErrorMessage(error: any, t: (key: string, params?: Record<string, any>, fallback?: string) => string): string {
  if (error instanceof ServerError && error.messageKey) {
    return t(error.messageKey, error.params, error.message);
  }
  
  // Extract message from various error formats
  if (error?.message) {
    // Handle old format "status: message"
    const match = error.message.match(/^\d+:\s*(.+)$/);
    if (match) {
      return match[1];
    }
    return error.message;
  }
  
  return t('common.error', undefined, 'An error occurred');
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
  customHeaders?: Record<string, string>
): Promise<Response> {
  // 기본 헤더 구성
  const headers: Record<string, string> = {
    ...(data ? { "Content-Type": "application/json" } : {}),
    ...(customHeaders || {})
  };

  console.log('🌐 [API] 요청 시작:', {
    method,
    url,
    hasData: !!data,
    headers: headers,
    timestamp: new Date().toISOString()
  });

  const res = await fetch(url, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  console.log('📡 [API] 응답 수신:', {
    url,
    status: res.status,
    statusText: res.statusText,
    ok: res.ok,
    timestamp: new Date().toISOString()
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const [base, params] = queryKey as [string, Record<string, unknown>?];
    let url = base;
    
    if (params && typeof params === 'object') {
      const sp = new URLSearchParams();
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null) {
          sp.set(k, String(v));
        }
      }
      const qs = sp.toString();
      if (qs) url += `?${qs}`;
    }

    const res = await fetch(url, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "returnNull" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
