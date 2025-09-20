import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";

export function AuthDebugger() {
  const { user, isLoading, isAuthenticated } = useAuth();
  
  // 직접 API 호출해서 세션 상태 확인
  const { data: sessionData, isLoading: sessionLoading } = useQuery({
    queryKey: ["/api/auth/session-debug"],
    queryFn: async () => {
      const response = await fetch("/api/auth/user", {
        credentials: 'include',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      return {
        status: response.status,
        data: data,
        headers: Object.fromEntries(response.headers.entries())
      };
    }
  });

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-center">🔍 VeriCrew 인증 상태 격리 테스트</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* useAuth 훅 상태 */}
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4 text-blue-600">📱 useAuth 훅 상태</h2>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="font-medium">로딩 상태:</span>
                <span className={`px-2 py-1 rounded ${isLoading ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
                  {isLoading ? '⏳ 로딩 중...' : '✅ 완료'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-medium">인증 상태:</span>
                <span className={`px-2 py-1 rounded ${isAuthenticated ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                  {isAuthenticated ? '✅ 인증됨' : '❌ 비인증'}
                </span>
              </div>
              <div className="mt-4">
                <span className="font-medium">사용자 정보:</span>
                <pre className="bg-gray-100 p-3 rounded text-sm mt-2 overflow-auto">
                  {user ? JSON.stringify(user, null, 2) : 'null'}
                </pre>
              </div>
            </div>
          </div>

          {/* 직접 API 호출 결과 */}
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4 text-purple-600">🌐 직접 API 호출 결과</h2>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="font-medium">API 로딩:</span>
                <span className={`px-2 py-1 rounded ${sessionLoading ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
                  {sessionLoading ? '⏳ 로딩 중...' : '✅ 완료'}
                </span>
              </div>
              {sessionData && (
                <>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">HTTP 상태:</span>
                    <span className={`px-2 py-1 rounded ${sessionData.status === 200 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {sessionData.status}
                    </span>
                  </div>
                  <div className="mt-4">
                    <span className="font-medium">응답 데이터:</span>
                    <pre className="bg-gray-100 p-3 rounded text-sm mt-2 overflow-auto">
                      {JSON.stringify(sessionData.data, null, 2)}
                    </pre>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* 인증 플로우 테스트 버튼들 */}
          <div className="bg-white p-6 rounded-lg shadow md:col-span-2">
            <h2 className="text-xl font-semibold mb-4 text-green-600">🧪 인증 플로우 테스트</h2>
            <div className="flex flex-wrap gap-4">
              <button 
                onClick={() => window.location.href = '/api/login'}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                data-testid="button-login"
              >
                🔑 로그인 테스트
              </button>
              <button 
                onClick={() => window.location.href = '/api/logout'}
                className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
                data-testid="button-logout"
              >
                🚪 로그아웃 테스트
              </button>
              <button 
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
                data-testid="button-refresh"
              >
                🔄 페이지 새로고침
              </button>
            </div>
          </div>

          {/* 브라우저 정보 */}
          <div className="bg-white p-6 rounded-lg shadow md:col-span-2">
            <h2 className="text-xl font-semibold mb-4 text-orange-600">🌍 브라우저 환경 정보</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="font-medium">현재 URL:</span>
                <div className="bg-gray-100 p-2 rounded mt-1 break-all">
                  {window.location.href}
                </div>
              </div>
              <div>
                <span className="font-medium">User Agent:</span>
                <div className="bg-gray-100 p-2 rounded mt-1 break-all">
                  {navigator.userAgent}
                </div>
              </div>
              <div>
                <span className="font-medium">쿠키 존재:</span>
                <div className="bg-gray-100 p-2 rounded mt-1">
                  {document.cookie ? '✅ 있음' : '❌ 없음'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 실시간 상태 업데이트 */}
        <div className="mt-8 bg-yellow-50 border-l-4 border-yellow-400 p-4">
          <h3 className="text-lg font-semibold text-yellow-800 mb-2">⚡ 실시간 모니터링</h3>
          <p className="text-yellow-700">
            이 페이지는 라우팅 로직 없이 순수한 인증 상태만 표시합니다. 
            페이지 이동이나 리디렉트가 발생하지 않으므로 인증 상태 변화를 안전하게 관찰할 수 있습니다.
          </p>
        </div>
      </div>
    </div>
  );
}