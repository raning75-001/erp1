// 공통 표 컴포넌트. 모든 목록 화면이 이걸 쓰면 모양과 동작(정렬, 페이지 이동)이 통일된다.
//
// 페이지네이션 두 가지 방식
//   1) 클라이언트: rows에 전체 데이터를 넘기고 pageSize만 지정 → 화면에서 잘라서 보여줌 (데이터가 적을 때)
//   2) 서버:      pagination에 { page, pageSize, total, onPageChange }를 넘김 → 서버가 잘라준 rows를 그대로 보여줌 (데이터가 많을 때)
//
// 제네릭 <T>: 행 데이터의 타입. DataTable<Item>이면 render(row)의 row가 Item 타입이 된다.
import { useMemo, useState, type ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  width?: number | string;
  /** 지정하면 헤더를 눌러 정렬할 수 있다 (클라이언트 정렬). 정렬에 쓸 값을 돌려준다. */
  sortValue?: (row: T) => string | number;
  /** 셀에 붙일 추가 class (예: 재고 부족이면 빨간색) */
  cellClassName?: (row: T) => string | undefined;
}

export interface ServerPagination {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  emptyText?: string;
  /** 클라이언트 페이지네이션: 한 페이지에 보여줄 행 수 */
  pageSize?: number;
  /** 서버 페이지네이션 */
  pagination?: ServerPagination;
}

type SortState = { key: string; dir: "asc" | "desc" } | null;

export default function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  emptyText = "데이터가 없습니다.",
  pageSize,
  pagination,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState>(null);
  const [clientPage, setClientPage] = useState(1);

  // 정렬: rows나 정렬 조건이 바뀔 때만 다시 계산한다 (useMemo)
  const sortedRows = useMemo(() => {
    const getValue = sort && columns.find((c) => c.key === sort.key)?.sortValue;
    if (!sort || !getValue) return rows;
    const factor = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const va = getValue(a);
      const vb = getValue(b);
      const result =
        typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb), "ko");
      return result * factor;
    });
  }, [rows, columns, sort]);

  // 헤더 클릭: 오름차순 → 내림차순 → 정렬 해제
  function toggleSort(key: string) {
    setSort((prev) => {
      if (prev?.key !== key) return { key, dir: "asc" };
      if (prev.dir === "asc") return { key, dir: "desc" };
      return null;
    });
  }

  // 페이지 계산 (서버 방식이면 서버가 준 값, 아니면 화면에서 계산)
  const size = pagination?.pageSize ?? pageSize;
  const total = pagination?.total ?? sortedRows.length;
  const totalPages = size ? Math.max(1, Math.ceil(total / size)) : 1;
  // 검색으로 행이 줄어 현재 페이지가 범위를 넘으면 마지막 페이지로 맞춘다.
  const page = Math.min(pagination?.page ?? clientPage, totalPages);
  const visibleRows =
    !pagination && pageSize ? sortedRows.slice((page - 1) * pageSize, page * pageSize) : sortedRows;

  function goTo(p: number) {
    if (pagination) pagination.onPageChange(p);
    else setClientPage(p);
  }

  return (
    <div>
      <table className="grid">
        <thead>
          <tr>
            {columns.map((col) => {
              const sortable = Boolean(col.sortValue);
              const mark = sort?.key === col.key ? (sort.dir === "asc" ? " ▲" : " ▼") : "";
              return (
                <th
                  key={col.key}
                  style={{ width: col.width, textAlign: col.align }}
                  className={sortable ? "sortable" : undefined}
                  onClick={sortable ? () => toggleSort(col.key) : undefined}
                  aria-sort={sort?.key === col.key ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}
                >
                  {col.header}
                  {mark}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {loading && rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="center muted">불러오는 중...</td>
            </tr>
          )}
          {!loading && rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="center muted">{emptyText}</td>
            </tr>
          )}
          {visibleRows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((col) => (
                <td key={col.key} style={{ textAlign: col.align }} className={col.cellClassName?.(row)}>
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {size !== undefined && total > 0 && (
        <Pager page={page} totalPages={totalPages} total={total} onChange={goTo} />
      )}
    </div>
  );
}

/** 페이지 이동 버튼: 현재 페이지 주변으로 최대 5개 번호를 보여준다. */
function Pager({
  page,
  totalPages,
  total,
  onChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => start + i);

  return (
    <div className="pager">
      <span className="muted">총 {total.toLocaleString()}건</span>
      <div>
        <button className="btn small" disabled={page === 1} onClick={() => onChange(page - 1)}>
          이전
        </button>
        {pages.map((p) => (
          <button
            key={p}
            className={`btn small ${p === page ? "primary" : ""}`}
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
          >
            {p}
          </button>
        ))}
        <button className="btn small" disabled={page === totalPages} onClick={() => onChange(page + 1)}>
          다음
        </button>
      </div>
    </div>
  );
}
