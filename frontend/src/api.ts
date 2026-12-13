// 서버 호출을 한곳에 모은 함수. 모든 화면은 이 api()만 사용한다.
// - 저장된 토큰을 Authorization 헤더에 자동으로 붙인다.
// - 401(로그인 만료 등)이 오면 토큰을 지우고 로그아웃 이벤트를 보낸다.
// - 서버가 보낸 에러 메시지(detail)를 ApiError로 바꿔 던진다.

const TOKEN_KEY = "erp_token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** HTTP 상태 코드를 함께 가진 에러. TanStack Query 재시도 여부를 판단할 때 쓴다. */
export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type Method = "GET" | "POST" | "PUT" | "DELETE";

interface RequestOptions {
  method?: Method;
  body?: unknown;
}

/**
 * 제네릭 <T>: 호출하는 쪽에서 응답 타입을 정한다.
 * 예) api<Item[]>("/items") → Promise<Item[]>
 */
export async function api<T>(path: string, { method = "GET", body }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && token) {
    tokenStore.clear();
    window.dispatchEvent(new Event("auth:logout"));
  }

  if (!res.ok) {
    let message = `요청 실패 (${res.status})`;
    try {
      message = parseErrorDetail(await res.json()) ?? message;
    } catch {
      /* JSON이 아닌 응답은 기본 메시지 사용 */
    }
    throw new ApiError(res.status, message);
  }

  // 204 No Content(삭제 등)는 본문이 없다.
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** FastAPI 에러 응답의 detail을 사람이 읽을 메시지로 바꾼다. */
function parseErrorDetail(data: unknown): string | null {
  if (typeof data !== "object" || data === null || !("detail" in data)) return null;
  const { detail } = data;
  if (typeof detail === "string") return detail;
  // 입력값 검증 실패(422)는 detail이 [{ msg: "..." }, ...] 배열로 온다.
  if (Array.isArray(detail)) {
    return detail.map((e: { msg?: string }) => e.msg ?? "").join(", ");
  }
  return null;
}

/** catch(err)의 err는 unknown 타입이라, 메시지를 꺼낼 때 이 함수를 쓴다. */
export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
