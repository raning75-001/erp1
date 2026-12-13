# 학습용 ERP (React + FastAPI)

로그인과 **재고 관리**(품목 등록·조회·수정·삭제, 입고·출고)를 구현한 학습용 프로젝트입니다.

## 실행 방법 (터미널 2개)

**1) 서버** — http://127.0.0.1:8000/docs 에서 API를 직접 테스트할 수 있습니다.
```powershell
cd backend
.\.venv\Scripts\activate
uvicorn app.main:app --reload
```
처음 설치할 때는 먼저 `python -m venv .venv` 와 `pip install -r requirements.txt` 를 실행하세요.

**2) 프론트** — http://localhost:5173
```powershell
cd frontend
npm install   # 처음 한 번만
npm run dev
```
테스트 계정: `admin` / `admin1234`
(DB를 초기화하려면 서버를 끄고 `backend/erp.db` 를 지운 뒤 다시 실행하세요.)

## 구조
```
backend/app/
  main.py          서버 시작, 라우터 등록, 초기 데이터 입력
  database.py      DB 연결 (SQLite)
  models.py        테이블 정의 (User, Item)
  schemas.py       요청/응답 형식과 입력값 검증
  security.py      비밀번호 해시, JWT 발급과 검증, get_current_user
  routers/auth.py  POST /api/auth/login, GET /api/auth/me
  routers/items.py /api/items 품목 CRUD와 입출고 (POST /api/items/{id}/stock)

frontend/src/              (TypeScript + TanStack Query)
  types.ts                서버와 주고받는 데이터 타입
  api.ts                  fetch 래퍼 (토큰 자동 첨부, ApiError)
  queries/items.ts        품목 조회/변경 훅 (useQuery, useMutation, 캐시 무효화)
  main.tsx                QueryClient 설정 (staleTime, 재시도 규칙)
  auth/AuthContext.tsx    로그인 상태 공유 (로그아웃 시 캐시 비움)
  App.tsx                 라우팅과 로그인 확인 (RequireAuth)
  components/Layout.tsx   상단바, 메뉴
  pages/LoginPage.tsx     로그인 화면
  pages/ItemsPage.tsx     재고 관리 화면
```

**상태 관리 원칙**: 서버 데이터(품목 목록 등)는 TanStack Query로, 화면 상태(폼, 입력값)와 로그인 사용자는 useState와 Context로 관리합니다.
개발 모드에서는 화면 오른쪽 아래 아이콘을 누르면 React Query Devtools로 캐시 상태를 볼 수 있습니다.

## 로그인 흐름
1. 로그인 화면에서 `POST /api/auth/login` 으로 아이디와 비밀번호를 보냅니다.
2. 서버가 비밀번호 해시를 비교하고, 맞으면 JWT 토큰을 발급합니다.
3. 프론트는 토큰을 localStorage에 저장하고, 이후 모든 요청의 `Authorization: Bearer <토큰>` 헤더에 담아 보냅니다.
4. 서버는 `get_current_user` 에서 토큰을 검증합니다. 실패하면 401을 돌려주고, 프론트는 자동으로 로그아웃합니다.
5. 새로고침하면 `GET /api/auth/me` 로 저장된 토큰이 아직 유효한지 확인합니다.

## 다음 단계 아이디어
- 입출고 이력 테이블(StockMove)을 추가해 누가, 언제, 얼마나 입출고했는지 기록하기
- 거래처 관리 → 발주와 수주 → 입출고와 연결하기
- 목록 페이지네이션, 정렬
- 사용자 권한 (관리자와 일반 사용자 구분)
- TypeScript, TanStack Query, Alembic(DB 마이그레이션) 도입
