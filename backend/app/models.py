"""DB 테이블 정의 (ORM 모델)."""
from datetime import datetime

from sqlalchemy import DateTime, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from .database import Base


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
