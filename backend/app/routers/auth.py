from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User
from ..schemas import LoginRequest, TokenResponse, UserOut
from ..security import create_access_token, get_current_user, verify_password

router = APIRouter(prefix="/api/auth", tags=["인증"])


@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == body.username).first()
    # 아이디가 틀렸는지 비밀번호가 틀렸는지 구분해서 알려주지 않는 것이 보안상 좋다.
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "아이디 또는 비밀번호가 올바르지 않습니다.")
    return TokenResponse(access_token=create_access_token(user.username), user=user)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    """새로고침 후 저장된 토큰이 아직 유효한지 확인할 때 쓴다."""
    return user
