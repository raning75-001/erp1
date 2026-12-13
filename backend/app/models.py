"""DB 테이블 정의 (ORM 모델)."""
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utcnow() -> datetime:
    """DB에는 UTC 기준 시각을 저장한다 (SQLite는 시간대 정보를 저장하지 못해 tzinfo는 뗀다)."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(200))
    name: Mapped[str] = mapped_column(String(50))


class Item(Base):
    """품목: 재고 관리의 기본 단위."""
    __tablename__ = "items"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(30), unique=True, index=True)  # 품목코드
    name: Mapped[str] = mapped_column(String(100))                          # 품목명
    category: Mapped[str] = mapped_column(String(50), default="")           # 분류
    unit: Mapped[str] = mapped_column(String(10), default="EA")             # 단위
    price: Mapped[int] = mapped_column(Integer, default=0)                  # 단가
    stock: Mapped[int] = mapped_column(Integer, default=0)                  # 현재고
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )


class StockMove(Base):
    """입출고 이력. 한 번 기록되면 고치거나 지우지 않는다 (ERP의 기본 원칙).
    잘못 입력했다면 반대 방향의 거래(입고↔출고)를 새로 기록해서 바로잡는다."""
    __tablename__ = "stock_moves"

    id: Mapped[int] = mapped_column(primary_key=True)
    item_id: Mapped[int] = mapped_column(ForeignKey("items.id"), index=True)
    type: Mapped[str] = mapped_column(String(3))               # IN=입고, OUT=출고
    qty: Mapped[int] = mapped_column(Integer)                  # 수량 (항상 양수)
    stock_after: Mapped[int] = mapped_column(Integer)          # 처리 후 재고
    note: Mapped[str] = mapped_column(String(200), default="")  # 비고
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, index=True)

    # 관계: move.item.name, move.user.name 처럼 연결된 데이터를 바로 꺼낼 수 있다.
    item: Mapped[Item] = relationship()
    user: Mapped[User] = relationship()
