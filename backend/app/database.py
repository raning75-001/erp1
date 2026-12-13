"""DB 연결 설정. 학습용이라 파일 하나로 동작하는 SQLite를 사용한다."""
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

DATABASE_URL = "sqlite:///./erp.db"

# SQLite는 기본적으로 한 스레드에서만 연결을 쓰게 막혀 있어서, FastAPI에서 쓰려면 이 옵션이 필요하다.
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False)


class Base(DeclarativeBase):
    pass


def get_db():
    """요청마다 DB 세션을 하나 열고, 응답이 끝나면 닫는다 (FastAPI Depends 용)."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
