"""요청/응답 데이터 형식 (Pydantic). 여기서 입력값 검증이 자동으로 이뤄진다."""
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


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


class StockAdjust(BaseModel):
    type: Literal["IN", "OUT"]  # IN=입고, OUT=출고
    qty: int = Field(gt=0)
