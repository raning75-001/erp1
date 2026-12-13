// 서버(backend/app/schemas.py)와 주고받는 데이터의 모양.
// 서버 스키마가 바뀌면 여기도 같이 바꿔야 한다.

export interface User {
  id: number;
  username: string;
  name: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Item {
  id: number;
  code: string;
  name: string;
  category: string;
  unit: string;
  price: number;
  stock: number;
  updated_at: string; // ISO 날짜 문자열
}

// 등록할 때 보내는 값: Item에서 필요한 필드만 골라낸다.
export type ItemCreate = Pick<Item, "code" | "name" | "category" | "unit" | "price">;

// 수정할 때 보내는 값: 품목코드는 못 바꾸고, 나머지는 모두 선택.
export type ItemUpdate = Partial<Omit<ItemCreate, "code">>;

export type StockType = "IN" | "OUT";

export interface StockAdjust {
  type: StockType;
  qty: number;
}
