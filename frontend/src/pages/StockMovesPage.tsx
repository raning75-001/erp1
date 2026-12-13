// 입출고 이력 화면: 품목/구분/기간으로 검색, 서버 페이지네이션
//
// 검색 조건을 useState가 아니라 URL(?item_id=1&type=IN&page=2)에 둔다. 그러면
//  - 새로고침해도 조건이 유지되고
//  - 주소를 복사해서 다른 사람에게 같은 화면을 보여줄 수 있고
//  - 재고 관리 화면의 "이력" 버튼처럼 다른 화면에서 조건을 걸어 바로 이동할 수 있다.
import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import DataTable, { type Column } from "../components/DataTable";
import { useItems } from "../queries/items";
import { useStockMoves } from "../queries/stockMoves";
import type { Item, StockMove, StockMoveFilter, StockType } from "../types";
import { formatDateTime, formatNumber } from "../utils/format";

const PAGE_SIZE = 20;

const columns: Column<StockMove>[] = [
  { key: "created_at", header: "일시", width: 150, render: (r) => formatDateTime(r.created_at) },
  { key: "item_code", header: "품목코드", render: (r) => r.item_code },
  { key: "item_name", header: "품목명", render: (r) => r.item_name },
  {
    key: "type",
    header: "구분",
    align: "center",
    render: (r) => <span className={`badge ${r.type === "IN" ? "in" : "out"}`}>{r.type === "IN" ? "입고" : "출고"}</span>,
  },
  {
    key: "qty",
    header: "수량",
    align: "right",
    render: (r) => (r.type === "IN" ? "+" : "-") + formatNumber(r.qty),
    cellClassName: (r) => (r.type === "IN" ? "qty-in" : "qty-out"),
  },
  { key: "stock_after", header: "처리 후 재고", align: "right", render: (r) => formatNumber(r.stock_after) },
  { key: "user_name", header: "처리자", render: (r) => r.user_name },
  { key: "note", header: "비고", render: (r) => r.note },
];

/** URL의 ?... 값을 검색 조건 객체로 바꾼다. 잘못된 값은 무시한다. */
function parseFilter(params: URLSearchParams): StockMoveFilter {
  const itemId = Number(params.get("item_id"));
  const type = params.get("type");
  const page = Number(params.get("page"));
  return {
    itemId: itemId > 0 ? itemId : undefined,
    type: type === "IN" || type === "OUT" ? type : undefined,
    dateFrom: params.get("from") ?? undefined,
    dateTo: params.get("to") ?? undefined,
    page: page > 0 ? page : 1,
    size: PAGE_SIZE,
  };
}

export default function StockMovesPage() {
  const [params, setParams] = useSearchParams();
  const filter = parseFilter(params);
  const { data, isLoading, isFetching, error } = useStockMoves(filter);
  const { data: items = [] } = useItems(""); // 품목 선택 목록. 재고 관리 화면과 같은 캐시를 함께 쓴다.

  function search(draft: FilterDraft) {
    const next = new URLSearchParams();
    if (draft.itemId) next.set("item_id", draft.itemId);
    if (draft.type) next.set("type", draft.type);
    if (draft.from) next.set("from", draft.from);
    if (draft.to) next.set("to", draft.to);
    setParams(next); // 조건이 바뀌면 page는 빠지므로 1페이지부터
  }

  function changePage(page: number) {
    const next = new URLSearchParams(params);
    next.set("page", String(page));
    setParams(next);
  }

  return (
    <div>
      <div className="page-head">
        <h2>입출고 이력</h2>
        {isFetching && !isLoading && <span className="muted fetching">갱신 중...</span>}
      </div>

      {/* key: URL이 바뀌면(예: 다른 품목의 "이력" 버튼) 입력칸도 URL 값으로 다시 채운다 */}
      <FilterForm key={params.toString()} filter={filter} items={items} onSearch={search} onReset={() => setParams({})} />

      {error && <p className="error">{error.message}</p>}

      <DataTable
        columns={columns}
        rows={data?.items ?? []}
        rowKey={(r) => r.id}
        loading={isLoading}
        emptyText="조건에 맞는 이력이 없습니다."
        pagination={{ page: filter.page, pageSize: PAGE_SIZE, total: data?.total ?? 0, onPageChange: changePage }}
      />
    </div>
  );
}

/** 입력 중인 검색 조건 (select/input 값은 모두 문자열) */
interface FilterDraft {
  itemId: string;
  type: StockType | "";
  from: string;
  to: string;
}

function FilterForm({
  filter,
  items,
  onSearch,
  onReset,
}: {
  filter: StockMoveFilter;
  items: Item[];
  onSearch: (draft: FilterDraft) => void;
  onReset: () => void;
}) {
  const [draft, setDraft] = useState<FilterDraft>({
    itemId: filter.itemId ? String(filter.itemId) : "",
    type: filter.type ?? "",
    from: filter.dateFrom ?? "",
    to: filter.dateTo ?? "",
  });

  // 필드 이름으로 draft의 해당 값만 바꾸는 함수. keyof로 오타를 컴파일 단계에서 잡는다.
  const set = (field: keyof FilterDraft) => (e: { target: { value: string } }) =>
    setDraft((prev) => ({ ...prev, [field]: e.target.value }));

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSearch(draft);
  }

  return (
    <form className="filters card" onSubmit={submit}>
      <label>
        품목
        <select value={draft.itemId} onChange={set("itemId")}>
          <option value="">전체</option>
          {items.map((it) => (
            <option key={it.id} value={it.id}>
              [{it.code}] {it.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        구분
        <select value={draft.type} onChange={set("type")}>
          <option value="">전체</option>
          <option value="IN">입고</option>
          <option value="OUT">출고</option>
        </select>
      </label>
      <label>
        시작일
        <input type="date" value={draft.from} onChange={set("from")} />
      </label>
      <label>
        종료일
        <input type="date" value={draft.to} min={draft.from || undefined} onChange={set("to")} />
      </label>
      <div className="filter-actions">
        <button type="button" className="btn" onClick={onReset}>
          초기화
        </button>
        <button className="btn primary">검색</button>
      </div>
    </form>
  );
}
