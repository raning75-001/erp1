"""서버 진입점. 실행: uvicorn app.main:app --reload"""
from contextlib import asynccontextmanager

from fastapi import FastAPI

from .database import Base, SessionLocal, engine
from .models import Item, User
from .routers import auth, items
from .security import hash_password


def init_db():
    """테이블을 만들고, 비어 있으면 테스트용 계정과 품목을 넣는다."""
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        if not db.query(User).first():
            db.add(User(username="admin", password_hash=hash_password("admin1234"), name="관리자"))
        if not db.query(Item).first():
            db.add_all([
                Item(code="A-001", name="볼펜(검정)", category="사무용품", unit="EA", price=500, stock=120),
                Item(code="A-002", name="A4 용지", category="사무용품", unit="BOX", price=25000, stock=8),
                Item(code="B-001", name="노트북 거치대", category="전산비품", unit="EA", price=32000, stock=3),
            ])
        db.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()  # 서버가 시작될 때 한 번 실행
    yield


app = FastAPI(title="학습용 ERP API", lifespan=lifespan)
app.include_router(auth.router)
app.include_router(items.router)
