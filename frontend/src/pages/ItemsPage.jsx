// 재고 관리 화면: 품목 목록/검색, 등록/수정/삭제, 입고/출고
import { useCallback, useEffect, useState } from "react";
import { api } from "../api";

const EMPTY_FORM = { code: "", name: "", category: "", unit: "EA", price: 0 };

export default function ItemsPage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // null=폼 닫힘, {id: null}=신규, {id: 3, ...}=수정
  const [qty, setQty] = useState({}); // 행별 입출고 수량 { [itemId]: 숫자 }

  const load = useCallback(async (q = "") => {
    try {
      setItems(await api(`/items?q=${encodeURIComponent(q)}`));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // 서버에서 바뀐 품목 하나만 목록에 반영
  function replaceItem(updated) {
    setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
  }

  async function handleSave(form) {
    if (form.id) {
      const { name, category, unit, price } = form;
      replaceItem(await api(`/items/${form.id}`, { method: "PUT", body: { name, category, unit, price } }));
    } else {
      await api("/items", { method: "POST", body: form });
      await load(search);
    }
    setEditing(null);
  }

  async function handleDelete(item) {
    if (!window.confirm(`[${item.code}] ${item.name} 품목을 삭제할까요?`)) return;
    try {
      await api(`/items/${item.id}`, { method: "DELETE" });
      setItems((prev) => prev.filter((it) => it.id !== item.id));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleStock(item, type) {
    const n = Number(qty[item.id]);
    if (!Number.isInteger(n) || n <= 0) {
      setError("수량은 1 이상의 정수로 입력하세요.");
      return;
    }
    try {
      replaceItem(await api(`/items/${item.id}/stock`, { method: "POST", body: { type, qty: n } }));
      setQty((prev) => ({ ...prev, [item.id]: "" }));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-head">
        <h2>재고 관리</h2>
        <button className="btn primary" onClick={() => setEditing({ id: null, ...EMPTY_FORM })}>
          + 품목 등록
        </button>
      </div>

      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          load(search);
        }}
      >
        <input placeholder="코드 / 품목명 / 분류 검색" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button className="btn">검색</button>
      </form>

      {error && <p className="error">{error}</p>}

      {editing && <ItemForm initial={editing} onSave={handleSave} onCancel={() => setEditing(null)} />}

      <table className="grid">
        <thead>
          <tr>
            <th>품목코드</th>
            <th>품목명</th>
            <th>분류</th>
            <th>단위</th>
            <th className="num">단가</th>
            <th className="num">현재고</th>
            <th>입출고</th>
            <th>관리</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && (
            <tr>
              <td colSpan={8} className="center muted">데이터가 없습니다.</td>
            </tr>
          )}
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.code}</td>
              <td>{item.name}</td>
              <td>{item.category}</td>
              <td>{item.unit}</td>
              <td className="num">{item.price.toLocaleString()}</td>
              <td className={`num ${item.stock < 5 ? "low" : ""}`}>{item.stock.toLocaleString()}</td>
              <td className="nowrap">
                <input
                  className="qty"
                  type="number"
                  min="1"
                  value={qty[item.id] ?? ""}
                  onChange={(e) => setQty((prev) => ({ ...prev, [item.id]: e.target.value }))}
                />
                <button className="btn small" onClick={() => handleStock(item, "IN")}>입고</button>
                <button className="btn small" onClick={() => handleStock(item, "OUT")}>출고</button>
              </td>
              <td className="nowrap">
                <button className="btn small" onClick={() => setEditing(item)}>수정</button>
                <button className="btn small danger" onClick={() => handleDelete(item)}>삭제</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// 등록/수정 겸용 입력 폼
function ItemForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const isEdit = Boolean(initial.id);

  // 입력칸 하나를 바꾸는 공통 함수: name 속성으로 어느 필드인지 구분
  function change(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: name === "price" ? Number(value) : value }));
  }

  async function submit(e) {
    e.preventDefault();
    try {
      await onSave(form);
    } catch (err) {
      setError(err.message);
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
        <button type="button" className="btn" onClick={onCancel}>취소</button>
        <button className="btn primary">저장</button>
      </div>
    </form>
  );
}
