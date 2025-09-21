import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { auth } from "./firebase";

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
    // Response를 클론해서 여러 번 읽을 수 있도록 함
    const clonedRes = res.clone();
    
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
      // JSON 파싱 실패 시 클론된 Response에서 텍스트 읽기
      try {
        const text = await clonedRes.text() || res.statusText;
        throw new ServerError(res.status, undefined, {}, text);
      } catch (textError) {
        // 텍스트 읽기도 실패하면 statusText 사용
        throw new ServerError(res.status, undefined, {}, res.statusText);
      }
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
  // Firebase 토큰 가져오기
  let authToken = null;
  try {
    if (auth.currentUser) {
      authToken = await auth.currentUser.getIdToken();
    } else {
    }
  } catch (tokenError) {
  }

  // 기본 헤더 구성 + Firebase Authorization 토큰
  const headers: Record<string, string> = {
    ...(data ? { "Content-Type": "application/json" } : {}),
    ...(authToken ? { "Authorization": `Bearer ${authToken}` } : {}),
    ...(customHeaders || {})
  };

  const res = await fetch(url, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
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

    // Firebase 토큰 가져오기
    let authToken = null;
    try {
      if (auth.currentUser) {
        authToken = await auth.currentUser.getIdToken();
      }
    } catch (tokenError) {
    }

    const headers: Record<string, string> = {
      ...(authToken ? { "Authorization": `Bearer ${authToken}` } : {})
    };

    const res = await fetch(url, {
      credentials: "include",
      headers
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
