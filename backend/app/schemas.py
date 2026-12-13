"""요청/응답 데이터 형식 (Pydantic). 여기서 입력값 검증이 자동으로 이뤄진다."""
from datetime import datetime, timezone
from typing import Generic, Literal, TypeVar

from pydantic import BaseModel, ConfigDict, Field, field_validator

T = TypeVar("T")


class Page(BaseModel, Generic[T]):
    """페이지 단위 목록 응답. Page[StockMoveOut]처럼 어떤 목록에든 쓸 수 있다."""
    items: list[T]
    total: int  # 조건에 맞는 전체 건수 (페이지 수 계산용)
    page: int
    size: int


# ---------- 인증 ----------
class LoginRequest(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)  # ORM 객체를 그대로 응답으로 변환 가능

    id: int
    username: str
    name: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- 품목 ----------
class ItemCreate(BaseModel):
    code: str = Field(min_length=1, max_length=30)
    name: str = Field(min_length=1, max_length=100)
    category: str = ""
    unit: str = "EA"
    price: int = Field(default=0, ge=0)


class ItemUpdate(BaseModel):
    """수정 시에는 보낸 필드만 바꾼다. 재고(stock)는 입출고로만 바뀌게 일부러 뺐다."""
    name: str | None = Field(default=None, min_length=1, max_length=100)
    category: str | None = None
    unit: str | None = None
    price: int | None = Field(default=None, ge=0)


class ItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    category: str
    unit: str
    price: int
    stock: int
    updated_at: datetime


# ---------- 입출고 ----------
MoveType = Literal["IN", "OUT"]  # IN=입고, OUT=출고


class StockAdjust(BaseModel):
    type: MoveType
    qty: int = Field(gt=0)
    note: str = Field(default="", max_length=200)


class StockMoveOut(BaseModel):
    id: int
    item_id: int
    item_code: str
    item_name: str
    type: MoveType
    qty: int
    stock_after: int
    note: str
    user_name: str
    created_at: datetime

    @field_validator("created_at")
    @classmethod
    def assume_utc(cls, v: datetime) -> datetime:
        # DB에서 꺼낸 시각은 시간대 정보가 없는 UTC다. "+00:00"을 붙여 보내야
        # 브라우저가 한국 시간으로 올바르게 바꿔서 보여준다.
        return v if v.tzinfo else v.replace(tzinfo=timezone.utc)
