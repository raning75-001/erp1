"""품목(재고) 관리 API: 목록/등록/수정/삭제 + 입출고."""
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Item
from ..schemas import ItemCreate, ItemOut, ItemUpdate, StockAdjust
from ..security import get_current_user

# dependencies에 넣으면 이 라우터의 모든 API가 로그인을 요구한다.
router = APIRouter(prefix="/api/items", tags=["품목"], dependencies=[Depends(get_current_user)])


def _get_or_404(db: Session, item_id: int) -> Item:
    item = db.get(Item, item_id)
    if item is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "품목을 찾을 수 없습니다.")
    return item


@router.get("", response_model=list[ItemOut])
def list_items(q: str = "", db: Session = Depends(get_db)):
    query = db.query(Item)
    if q:
        like = f"%{q}%"
        query = query.filter(or_(Item.code.like(like), Item.name.like(like), Item.category.like(like)))
    return query.order_by(Item.code).all()


@router.post("", response_model=ItemOut, status_code=status.HTTP_201_CREATED)
def create_item(body: ItemCreate, db: Session = Depends(get_db)):
    if db.query(Item).filter(Item.code == body.code).first():
        raise HTTPException(status.HTTP_409_CONFLICT, f"이미 있는 품목코드입니다: {body.code}")
    item = Item(**body.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.put("/{item_id}", response_model=ItemOut)
def update_item(item_id: int, body: ItemUpdate, db: Session = Depends(get_db)):
    item = _get_or_404(db, item_id)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(item, field, value)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(item_id: int, db: Session = Depends(get_db)):
    item = _get_or_404(db, item_id)
    if item.stock > 0:
        # ERP다운 업무 규칙 예시: 재고가 남은 품목은 지우지 못하게 한다.
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "재고가 남아 있는 품목은 삭제할 수 없습니다.")
    db.delete(item)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{item_id}/stock", response_model=ItemOut)
def adjust_stock(item_id: int, body: StockAdjust, db: Session = Depends(get_db)):
    item = _get_or_404(db, item_id)
    if body.type == "IN":
        item.stock += body.qty
    else:
        if item.stock < body.qty:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, f"재고가 부족합니다. (현재고 {item.stock}, 출고요청 {body.qty})"
            )
        item.stock -= body.qty
    db.commit()
    db.refresh(item)
    return item
