// 품목 관련 서버 데이터는 모두 여기서 TanStack Query 훅으로 다룬다.
// 화면(ItemsPage)은 "어떻게 불러오고 갱신하는지"를 몰라도 되고, 훅만 쓰면 된다.
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import type { Item, ItemCreate, ItemUpdate, StockAdjust } from "../types";
import { stockMoveKeys } from "./stockMoves";

/**
 * queryKey(캐시 이름표)를 한곳에서 관리한다.
 *   ["items"]                → 품목 데이터 전체
 *   ["items", "list", "볼펜"] → "볼펜" 검색 결과
 * invalidateQueries({ queryKey: ["items"] })를 하면 ["items"]로 시작하는 캐시가 모두 무효화된다.
 */
export const itemKeys = {
  all: ["items"] as const,
  list: (q: string) => [...itemKeys.all, "list", q] as const,
};

/** 품목 목록 조회 */
export function useItems(q: string) {
  return useQuery({
    queryKey: itemKeys.list(q),
    queryFn: () => api<Item[]>(`/items?q=${encodeURIComponent(q)}`),
    // 검색어가 바뀌어 새로 불러오는 동안 이전 목록을 계속 보여준다 (화면 깜빡임 방지)
    placeholderData: keepPreviousData,
  });
}

/**
 * 변경(등록/수정/삭제/입출고)이 성공하면 관련 캐시를 무효화 → 화면에 보이는 목록이 자동으로 다시 불러와진다.
 * 품목이 바뀌면 입출고 이력(품목명, 이력 건수)도 달라지므로 둘 다 무효화한다.
 */
function useInvalidateItems() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: itemKeys.all }),
      queryClient.invalidateQueries({ queryKey: stockMoveKeys.all }),
    ]);
}

export function useCreateItem() {
  const invalidate = useInvalidateItems();
  return useMutation({
    mutationFn: (body: ItemCreate) => api<Item>("/items", { method: "POST", body }),
    onSuccess: invalidate,
  });
}

export function useUpdateItem() {
  const invalidate = useInvalidateItems();
  return useMutation({
    mutationFn: ({ id, ...body }: ItemUpdate & { id: number }) =>
      api<Item>(`/items/${id}`, { method: "PUT", body }),
    onSuccess: invalidate,
  });
}

export function useDeleteItem() {
  const invalidate = useInvalidateItems();
  return useMutation({
    mutationFn: (id: number) => api<void>(`/items/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

export function useAdjustStock() {
  const invalidate = useInvalidateItems();
  return useMutation({
    mutationFn: ({ id, ...body }: StockAdjust & { id: number }) =>
      api<Item>(`/items/${id}/stock`, { method: "POST", body }),
    onSuccess: invalidate,
  });
}
