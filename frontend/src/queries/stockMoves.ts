import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "../api";
import type { Page, StockMove, StockMoveFilter } from "../types";

export const stockMoveKeys = {
  all: ["stockMoves"] as const,
  // 검색 조건 객체를 키에 넣으면, 조건이 바뀔 때마다 별도의 캐시로 관리된다.
  list: (filter: StockMoveFilter) => [...stockMoveKeys.all, "list", filter] as const,
};

/** "YYYY-MM-DD"(내 컴퓨터의 시간대 기준 날짜)를 그날 0시의 ISO 시각으로 바꾼다. */
function startOfLocalDay(date: string, addDays = 0): string {
  const d = new Date(`${date}T00:00:00`); // 시간대 표시 없이 만들면 로컬 시각으로 해석된다
  d.setDate(d.getDate() + addDays);
  return d.toISOString(); // UTC로 바꿔서 서버에 보낸다 (예: 한국 12/13 00:00 → 12/12T15:00Z)
}

function toQueryString(f: StockMoveFilter): string {
  const p = new URLSearchParams();
  if (f.itemId) p.set("item_id", String(f.itemId));
  if (f.type) p.set("type", f.type);
  if (f.dateFrom) p.set("date_from", startOfLocalDay(f.dateFrom));
  // 종료일은 "그날 하루 전체"를 포함해야 하므로, 다음 날 0시 "이전"으로 조회한다.
  if (f.dateTo) p.set("date_to", startOfLocalDay(f.dateTo, 1));
  p.set("page", String(f.page));
  p.set("size", String(f.size));
  return p.toString();
}

export function useStockMoves(filter: StockMoveFilter) {
  return useQuery({
    queryKey: stockMoveKeys.list(filter),
    queryFn: () => api<Page<StockMove>>(`/stock-moves?${toQueryString(filter)}`),
    placeholderData: keepPreviousData, // 페이지를 넘기는 동안 이전 페이지를 계속 보여준다
  });
}
