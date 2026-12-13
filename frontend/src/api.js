// 서버 호출을 한곳에 모은 함수. 모든 화면은 이 api()만 사용한다.
// - 저장된 토큰을 Authorization 헤더에 자동으로 붙인다.
// - 401(로그인 만료 등)이 오면 토큰을 지우고 로그아웃 이벤트를 보낸다.
// - 서버가 보낸 에러 메시지(detail)를 Error로 바꿔 던진다.

const TOKEN_KEY = "erp_token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export async function api(path, { method = "GET", body } = {}) {
  const headers = {};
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
      const data = await res.json();
      if (typeof data.detail === "string") message = data.detail;
      // 입력값 검증 실패(422)는 detail이 배열로 온다.
      else if (Array.isArray(data.detail)) message = data.detail.map((e) => e.msg).join(", ");
    } catch {
      /* JSON이 아닌 응답은 기본 메시지 사용 */
    }
    throw new Error(message);
  }

  return res.status === 204 ? null : res.json();
}
