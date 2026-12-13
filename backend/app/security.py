"""비밀번호 해시 + JWT 토큰 + '현재 로그인 사용자' 확인."""
import hashlib
import hmac
import os
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .database import get_db
from .models import User

# 실제 서비스에서는 반드시 환경변수로 긴 랜덤 문자열을 넣어야 한다.
# HS256은 32바이트 이상의 키를 권장한다 (짧으면 PyJWT가 경고를 띄운다).
SECRET_KEY = os.getenv("ERP_SECRET_KEY", "dev-only-secret-key-change-me-in-production-0123456789")
ALGORITHM = "HS256"
TOKEN_EXPIRE_MINUTES = 60

_ITERATIONS = 200_000


# ---------- 비밀번호 ----------
# 비밀번호는 절대 그대로 저장하지 않는다. salt + PBKDF2 해시로 저장한다 (파이썬 표준 라이브러리).
def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, _ITERATIONS)
    return f"{salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    salt_hex, digest_hex = stored.split("$")
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt_hex), _ITERATIONS)
    return hmac.compare_digest(digest.hex(), digest_hex)


# ---------- JWT ----------
def create_access_token(username: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=TOKEN_EXPIRE_MINUTES)
    return jwt.encode({"sub": username, "exp": expire}, SECRET_KEY, algorithm=ALGORITHM)


bearer = HTTPBearer(auto_error=False)


def get_current_user(
    cred: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> User:
    """Authorization: Bearer <토큰> 헤더를 확인해서 로그인한 사용자를 돌려준다.
    로그인이 필요한 API에 Depends(get_current_user)를 붙이면 된다."""
    unauthorized = HTTPException(status.HTTP_401_UNAUTHORIZED, "로그인이 필요합니다.")
    if cred is None:
        raise unauthorized
    try:
        payload = jwt.decode(cred.credentials, SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "로그인이 만료되었습니다.")
    except jwt.InvalidTokenError:
        raise unauthorized

    user = db.query(User).filter(User.username == payload.get("sub")).first()
    if user is None:
        raise unauthorized
    return user
