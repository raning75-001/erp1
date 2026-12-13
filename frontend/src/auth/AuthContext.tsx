// 로그인 상태를 앱 전체에서 공유하는 Context.
// 어느 컴포넌트에서든 const { user, login, logout } = useAuth(); 로 쓸 수 있다.
// 로그인 사용자는 "클라이언트 상태"라서 TanStack Query가 아니라 Context로 관리한다.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, tokenStore } from "../api";
import type { TokenResponse, User } from "../types";

interface AuthContextValue {
  user: User | null;
  checking: boolean; // 새로고침 직후 저장된 토큰을 확인하는 중인지
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!tokenStore.get()) {
      setChecking(false);
      return;
    }
    api<User>("/auth/me")
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setChecking(false));
  }, []);

  // 로그아웃할 때는 캐시도 비운다. 안 그러면 다음에 로그인한 사람이 이전 사람의 데이터를 잠깐 볼 수 있다.
  const clearSession = useCallback(() => {
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  // api.ts가 401을 받으면 보내는 이벤트 → 화면도 로그아웃 상태로
  useEffect(() => {
    window.addEventListener("auth:logout", clearSession);
    return () => window.removeEventListener("auth:logout", clearSession);
  }, [clearSession]);

  const login = useCallback(async (username: string, password: string) => {
    const data = await api<TokenResponse>("/auth/login", {
      method: "POST",
      body: { username, password },
    });
    tokenStore.set(data.access_token);
    setUser(data.user);
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    clearSession();
  }, [clearSession]);

  return (
    <AuthContext.Provider value={{ user, checking, login, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth는 AuthProvider 안에서만 사용할 수 있습니다.");
  return ctx;
}
