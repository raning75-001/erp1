"""서버 진입점. 실행: uvicorn app.main:app --reload"""
from contextlib import asynccontextmanager

from fastapi import FastAPI

from .database import Base, SessionLocal, engine
from .models import Item, StockMove, User
from .routers import auth, items, stock_moves
from .security import hash_password

# (품목코드, 품목명, 분류, 단위, 단가, 기초재고)
SEED_ITEMS = [
    ("A-001", "볼펜(검정)", "사무용품", "EA", 500, 120),
    ("A-002", "A4 용지", "사무용품", "BOX", 25000, 8),
    ("B-001", "노트북 거치대", "전산비품", "EA", 32000, 3),
]


def init_db():
    """테이블을 만들고, 비어 있으면 테스트용 계정과 품목을 넣는다.
    create_all은 "없는 테이블만" 만든다. 이미 있는 테이블의 컬럼 변경은 반영하지 못한다 (그건 Alembic 같은 마이그레이션 도구의 일)."""
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        admin = db.query(User).filter(User.username == "admin").first()
        if admin is None:
            admin = User(username="admin", password_hash=hash_password("admin1234"), name="관리자")
            db.add(admin)
            db.flush()  # commit 전에 INSERT를 실행해서 admin.id를 얻는다

        if not db.query(Item).first():
            for code, name, category, unit, price, qty in SEED_ITEMS:
                item = Item(code=code, name=name, category=category, unit=unit, price=price, stock=qty)
                db.add(item)
                db.flush()
                # 처음 재고도 이력으로 남겨서 "현재고 = 이력의 합계"가 맞도록 한다.
                db.add(StockMove(item_id=item.id, type="IN", qty=qty, stock_after=qty, note="기초재고", user_id=admin.id))
        db.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()  # 서버가 시작될 때 한 번 실행
    yield


app = FastAPI(title="학습용 ERP API", lifespan=lifespan)
app.include_router(auth.router)
app.include_router(items.router)
app.include_router(stock_moves.router)
