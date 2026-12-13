"""입출고 이력 조회 API (필터 + 서버 페이지네이션)."""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..models import StockMove
from ..schemas import MoveType, Page, StockMoveOut
from ..security import get_current_user

router = APIRouter(prefix="/api/stock-moves", tags=["입출고 이력"], dependencies=[Depends(get_current_user)])


def _to_naive_utc(dt: datetime) -> datetime:
    """브라우저가 보낸 시각(시간대 포함)을 DB와 같은 기준(시간대 없는 UTC)으로 맞춘다."""
    return dt.astimezone(timezone.utc).replace(tzinfo=None) if dt.tzinfo else dt


@router.get("", response_model=Page[StockMoveOut])
def list_stock_moves(
    item_id: int | None = None,
    move_type: MoveType | None = Query(default=None, alias="type"),
    date_from: datetime | None = None,  # 이 시각 이후 (포함)
    date_to: datetime | None = None,    # 이 시각 이전 (미포함)
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(StockMove)
    if item_id is not None:
        query = query.filter(StockMove.item_id == item_id)
    if move_type is not None:
        query = query.filter(StockMove.type == move_type)
    if date_from is not None:
        query = query.filter(StockMove.created_at >= _to_naive_utc(date_from))
    if date_to is not None:
        query = query.filter(StockMove.created_at < _to_naive_utc(date_to))

    total = query.count()  # 페이지를 자르기 전 전체 건수
    rows = (
        query.options(joinedload(StockMove.item), joinedload(StockMove.user))  # 품목/사용자를 한 번의 쿼리로 함께 가져온다 (N+1 문제 방지)
        .order_by(StockMove.created_at.desc(), StockMove.id.desc())
        .offset((page - 1) * size)
        .limit(size)
        .all()
    )

    items = [
        StockMoveOut(
            id=m.id,
            item_id=m.item_id,
            item_code=m.item.code,
            item_name=m.item.name,
            type=m.type,
            qty=m.qty,
            stock_after=m.stock_after,
            note=m.note,
            user_name=m.user.name,
            created_at=m.created_at,
        )
        for m in rows
    ]
    return Page[StockMoveOut](items=items, total=total, page=page, size=size)
