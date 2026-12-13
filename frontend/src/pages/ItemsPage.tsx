// 재고 관리 화면: 품목 목록/검색, 등록/수정/삭제, 입고/출고
// 서버 데이터는 queries/items.ts의 훅이 관리하고, 이 화면은 "화면 상태"(폼, 입력값, 에러)만 가진다.
import { useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { errorMessage } from "../api";
import DataTable, { type Column } from "../components/DataTable";
import { useAdjustStock, useCreateItem, useDeleteItem, useItems, useUpdateItem } from "../queries/items";
import type { Item, ItemCreate, StockType } from "../types";
import { formatNumber } from "../utils/format";

/** 폼에서 쓰는 값: id가 null이면 신규 등록, 숫자면 수정 */
type ItemFormValues = ItemCreate & { id: number | null };

const EMPTY_FORM: ItemFormValues = { id: null, code: "", name: "", category: "", unit: "EA", price: 0 };
const LOW_STOCK = 5; // 이 수량 미만이면 재고 부족 표시

function toFormValues(item: Item): ItemFormValues {
  const { id, code, name, category, unit, price } = item;
  return { id, code, name, category, unit, price };
}

export default function ItemsPage() {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState(""); // 입력칸에 타이핑 중인 값
  const [keyword, setKeyword] = useState(""); // 검색 버튼을 눌러 확정된 값 → 이게 바뀌면 다시 조회
  const [editing, setEditing] = useState<ItemFormValues | null>(null);
  const [qty, setQty] = useState<Record<number, string>>({}); // 행별 입출고 수량
  const [actionError, setActionError] = useState("");

  const { data: items = [], isLoading, isFetching, error: loadError } = useItems(keyword);
  const createItem = useCreateItem();
  const updateItem = useUpdateItem();
  const deleteItem = useDeleteItem();
  const adjustStock = useAdjustStock();

  const errorText = actionError || (loadError ? loadError.message : "");

  async function handleSave(form: ItemFormValues) {
    const { id, code, name, category, unit, price } = form;
    if (id !== null) {
      await updateItem.mutateAsync({ id, name, category, unit, price });
    } else {
      await createItem.mutateAsync({ code, name, category, unit, price });
    }
    setEditing(null);
    setActionError("");
  }

  function handleDelete(item: Item) {
    if (!window.confirm(`[${item.code}] ${item.name} 품목을 삭제할까요?`)) return;
    deleteItem.mutate(item.id, {
      onSuccess: () => setActionError(""),
      onError: (err) => setActionError(err.message),
    });
  }

  function handleStock(item: Item, type: StockType) {
    const n = Number(qty[item.id]);
    if (!Number.isInteger(n) || n <= 0) {
      setActionError("수량은 1 이상의 정수로 입력하세요.");
      return;
    }
    adjustStock.mutate(
      { id: item.id, type, qty: n },
      {
        onSuccess: () => {
          setQty((prev) => ({ ...prev, [item.id]: "" }));
          setActionError("");
        },
        onError: (err) => setActionError(err.message),
      }
    );
  }

  // 지금 이 행에서 입출고 요청이 진행 중인지 (버튼 중복 클릭 방지)
  const isAdjusting = (id: number) => adjustStock.isPending && adjustStock.variables?.id === id;

  // 표의 열 정의: 어떤 값을 어떻게 보여줄지, 정렬할 수 있는지를 여기서 정한다.
  const columns: Column<Item>[] = [
    { key: "code", header: "품목코드", render: (r) => r.code, sortValue: (r) => r.code },
    { key: "name", header: "품목명", render: (r) => r.name, sortValue: (r) => r.name },
    { key: "category", header: "분류", render: (r) => r.category, sortValue: (r) => r.category },
    { key: "unit", header: "단위", render: (r) => r.unit },
    { key: "price", header: "단가", align: "right", render: (r) => formatNumber(r.price), sortValue: (r) => r.price },
    {
      key: "stock",
      header: "현재고",
      align: "right",
      render: (r) => formatNumber(r.stock),
      sortValue: (r) => r.stock,
      cellClassName: (r) => (r.stock < LOW_STOCK ? "low" : undefined),
    },
    {
      key: "move",
      header: "입출고",
      render: (r) => (
        <span className="nowrap">
          <input
            className="qty"
            type="number"
            min="1"
            aria-label={`${r.code} 수량`}
            value={qty[r.id] ?? ""}
            onChange={(e) => setQty((prev) => ({ ...prev, [r.id]: e.target.value }))}
          />
          <button className="btn small" disabled={isAdjusting(r.id)} onClick={() => handleStock(r, "IN")}>
            입고
          </button>
          <button className="btn small" disabled={isAdjusting(r.id)} onClick={() => handleStock(r, "OUT")}>
            출고
          </button>
        </span>
      ),
    },
    {
      key: "actions",
      header: "관리",
      render: (r) => (
        <span className="nowrap">
          <button className="btn small" onClick={() => navigate(`/stock-moves?item_id=${r.id}`)}>
            이력
          </button>
          <button className="btn small" onClick={() => setEditing(toFormValues(r))}>
            수정
          </button>
          <button className="btn small danger" onClick={() => handleDelete(r)}>
            삭제
          </button>
        </span>
      ),
    },
  ];

  return (
    <div>
      <div className="page-head">
        <h2>재고 관리</h2>
        <button className="btn primary" onClick={() => setEditing(EMPTY_FORM)}>
          + 품목 등록
        </button>
      </div>

      <form
        className="toolbar"
        onSubmit={(e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          setKeyword(searchInput.trim());
          setActionError("");
        }}
      >
        <input
          placeholder="코드 / 품목명 / 분류 검색"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <button className="btn">검색</button>
        {isFetching && !isLoading && <span className="muted fetching">갱신 중...</span>}
      </form>

      {errorText && <p className="error">{errorText}</p>}

      {editing && (
        // key: 다른 품목을 수정하러 가면 폼을 새로 만들어 입력값을 초기화한다.
        <ItemForm key={editing.id ?? "new"} initial={editing} onSave={handleSave} onCancel={() => setEditing(null)} />
      )}

      <DataTable columns={columns} rows={items} rowKey={(r) => r.id} loading={isLoading} pageSize={10} />
    </div>
  );
}

interface ItemFormProps {
  initial: ItemFormValues;
  onSave: (form: ItemFormValues) => Promise<void>;
  onCancel: () => void;
}

// 등록/수정 겸용 입력 폼
function ItemForm({ initial, onSave, onCancel }: ItemFormProps) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const isEdit = initial.id !== null;

  // 입력칸 하나를 바꾸는 공통 함수: name 속성으로 어느 필드인지 구분
  function change(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: name === "price" ? Number(value) : value }));
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card item-form" onSubmit={submit}>
      <h3>{isEdit ? "품목 수정" : "품목 등록"}</h3>
      <div className="form-grid">
        <label>
          품목코드
          <input name="code" value={form.code} onChange={change} disabled={isEdit} required />
        </label>
        <label>
          품목명
          <input name="name" value={form.name} onChange={change} required />
        </label>
        <label>
          분류
          <input name="category" value={form.category} onChange={change} />
        </label>
        <label>
          단위
          <input name="unit" value={form.unit} onChange={change} />
        </label>
        <label>
          단가
          <input name="price" type="number" min="0" value={form.price} onChange={change} />
        </label>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="actions">
        <button type="button" className="btn" onClick={onCancel}>
          취소
        </button>
        <button className="btn primary" disabled={saving}>
          {saving ? "저장 중..." : "저장"}
        </button>
      </div>
    </form>
  );
}
