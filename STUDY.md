# 학습 가이드

이 프로젝트를 **처음부터 끝까지 다 읽으려고 하지 마세요.**
기능 하나의 흐름을 따라가고, 나머지는 필요해질 때 봅니다.

- 각 단계의 **질문**에 스스로 답할 수 있으면 다음 단계로 넘어갑니다.
- **연습 문제**는 직접 코드를 고쳐보는 과제입니다. 읽기만 하는 것보다 훨씬 빨리 익숙해집니다.
- 막히면 질문하세요. "어디까지 이해했고 어디서 막혔는지"를 같이 말하면 좋습니다.

---

## 0단계: 준비

### 실행하기
README의 "실행 방법"대로 서버와 프론트를 켜고 http://localhost:5173 에 로그인합니다.

### 꼭 익혀둘 도구 3가지
| 도구 | 여는 방법 | 무엇을 보나 |
|---|---|---|
| **개발자 도구 → Network 탭** | 브라우저에서 F12 | 화면이 서버에 보내는 요청과 받은 응답. **가장 중요한 도구입니다.** |
| **Swagger 문서** | http://127.0.0.1:8000/docs | 서버 API 목록. 화면 없이 API만 직접 호출해 볼 수 있습니다. |
| **console.log / print** | 코드에 직접 추가 | 값이 실제로 무엇인지 찍어보기. 프론트는 F12의 Console 탭에, 서버는 터미널에 나옵니다. |

> 팁: 처음엔 `git switch -c study`로 연습용 브랜치를 만들어서 마음껏 고치세요. 망가져도 `git switch develop`으로 돌아오면 됩니다.

### 일단 무시해도 되는 파일
`tsconfig.json`, `vite.config.ts`, `vite-env.d.ts`, `package.json`, `index.css`, `utils/format.ts`, `main.tsx`, `database.py`
설정이나 연결 코드라서 처음에는 몰라도 됩니다.

### (선택) 더 쉬운 첫 버전부터 보기
첫 커밋은 JavaScript였고 파일도 적었습니다. 흐름을 이해한 뒤 지금 코드와 비교하면 TypeScript와 TanStack Query가 무엇을 바꿨는지 잘 보입니다.
https://github.com/raning75-001/erp1/tree/8479338

---

## 1단계: 로그인 흐름

### 따라갈 순서
```
[화면] pages/LoginPage.tsx      handleSubmit
   ↓
[화면] auth/AuthContext.tsx     login
   ↓
[화면] api.ts                   api() 함수: 실제로 fetch를 보내는 곳
   ↓  POST /api/auth/login
[서버] routers/auth.py          login
   ↓
[서버] security.py              verify_password, create_access_token
   ↓  토큰을 응답으로 돌려줌
[화면] AuthContext.tsx          tokenStore.set(토큰), setUser(사용자)
   ↓
[화면] App.tsx                  RequireAuth: user가 생겼으니 통과
```

### 해볼 것
1. F12 → Network 탭을 연 상태로 로그인합니다. `login` 요청을 클릭해서 **Payload**(보낸 값)와 **Response**(받은 값)를 확인합니다.
2. 로그인 후 F12 → Application 탭 → Local Storage에서 `erp_token`이 저장된 것을 확인합니다.
3. 토큰 값을 복사해서 https://jwt.io 에 붙여넣고 안에 무엇이 들어 있는지 봅니다 (`sub`, `exp`).
   *(학습용 토큰이라 괜찮지만, 실제 서비스의 토큰은 외부 사이트에 붙여넣지 마세요.)*

### 스스로 답해보기
- [ ] 비밀번호는 DB에 어떤 형태로 저장되나요? 왜 그대로 저장하지 않나요?
- [ ] 로그인 후 다른 API를 부를 때, 서버는 "이 사람이 로그인했다"는 것을 어떻게 아나요?
- [ ] 새로고침해도 로그인이 유지되는 이유는? (`AuthContext.tsx`의 첫 번째 `useEffect`)
- [ ] 로그인하지 않고 `/items`에 들어가면 어떤 코드가 로그인 화면으로 보내나요?

### 연습 문제
1. **(쉬움)** 로그인 화면의 제목 "학습용 ERP"를 다른 이름으로 바꾸세요.
2. **(쉬움)** 비밀번호를 틀렸을 때 나오는 메시지를 바꾸세요. *힌트: 메시지는 서버가 만듭니다.*
3. **(보통)** 토큰 유효시간을 1분으로 바꾸고, 1분 뒤 아무 버튼이나 눌러서 어떻게 되는지 관찰하세요. *힌트: `security.py`*

---

## 2단계: 품목 목록 보기

### 따라갈 순서
```
[화면] pages/ItemsPage.tsx      useItems(keyword)
   ↓
[화면] queries/items.ts         useItems: useQuery로 서버 데이터 관리
   ↓
[화면] api.ts                   GET /api/items?q=...
   ↓
[서버] routers/items.py         list_items: DB에서 조회
   ↓  품목 배열을 응답
[화면] ItemsPage.tsx            items 배열을 columns 정의대로 표에 그림
```

### 해볼 것
1. 검색어를 입력하고 검색 버튼을 누를 때 Network 탭에 어떤 요청이 가는지 봅니다.
2. Swagger(/docs)에서 `GET /api/items`를 직접 실행해 봅니다. 오른쪽 위 Authorize 버튼에 토큰을 넣어야 합니다.
3. 화면 오른쪽 아래 꽃 아이콘(React Query Devtools)을 열고, 검색어마다 캐시가 따로 생기는 것을 봅니다.

### 스스로 답해보기
- [ ] `searchInput`과 `keyword`는 왜 따로 있나요? 하나로 합치면 어떻게 되나요?
- [ ] 다른 메뉴에 갔다가 돌아왔을 때 Network 탭에 요청이 안 갈 때가 있습니다. 왜일까요? (`main.tsx`의 `staleTime`)
- [ ] 서버에서 검색어로 거르는 코드는 어디인가요?

### 연습 문제
1. **(쉬움)** 재고 부족 기준(`LOW_STOCK = 5`)을 10으로 바꾸고 화면을 확인하세요.
2. **(보통)** 목록에 "수정일" 열을 추가하세요. *힌트: 데이터는 이미 `updated_at`으로 오고 있고, `utils/format.ts`에 날짜 형식 함수가 있습니다.*
3. **(보통)** 한 페이지에 10개가 아니라 5개씩 보이게 바꾸세요.

---

## 3단계: 입고/출고 버튼 누르기

### 따라갈 순서
```
[화면] ItemsPage.tsx            handleStock: 수량 검사 후 mutate
   ↓
[화면] queries/items.ts         useAdjustStock: useMutation
   ↓  POST /api/items/{id}/stock
[서버] routers/items.py         adjust_stock: 재고 계산, 이력 기록, commit
   ↓  성공 응답
[화면] queries/items.ts         onSuccess → invalidateQueries
   ↓  "품목 데이터가 낡았다"고 표시
[화면] 목록이 자동으로 다시 조회되어 숫자가 바뀜
```

### 해볼 것
1. 입고 버튼을 누를 때 Network 탭에 요청이 **2개** 가는 것을 확인하세요. 하나는 입고, 하나는 목록을 다시 불러오는 요청입니다. 두 번째 요청이 왜 생기는지 설명할 수 있으면 TanStack Query의 핵심을 이해한 것입니다.
2. 재고보다 많이 출고해 보고, 에러 메시지가 **서버의 어느 줄에서 만들어져** 화면의 어디까지 전달되는지 따라가 보세요.

### 스스로 답해보기
- [ ] 재고가 음수가 되는 것을 막는 코드는 화면에 있나요, 서버에 있나요? 왜 그쪽에 둬야 할까요?
- [ ] 재고 변경과 이력 기록을 한 번의 `commit`으로 묶는 이유는?
- [ ] `invalidateQueries`를 지우면 화면이 어떻게 동작할까요? (직접 지워보세요)

### 연습 문제
1. **(보통)** 한 번에 100개를 넘게 출고하면 거부하는 규칙을 서버에 추가하세요.
2. **(보통)** 위 규칙을 만든 뒤, 화면에서도 100을 넘으면 서버에 보내기 전에 막아보세요. 화면과 서버 양쪽에 다 두는 이유도 생각해 보세요.
3. **(어려움)** 입출고할 때 비고를 입력할 수 있게 하세요. *힌트: 서버 API는 이미 `note`를 받습니다. 화면에 입력칸만 추가하면 됩니다.*

---

## 4단계: 응용 (여유가 생기면)

| 주제 | 볼 파일 | 핵심 개념 |
|---|---|---|
| 공통 표 컴포넌트 | `components/DataTable.tsx` | 제네릭 컴포넌트 `<T>`, `useMemo`, 재사용 설계 |
| 입출고 이력 | `pages/StockMovesPage.tsx`, `routers/stock_moves.py` | 검색 조건을 URL에 저장, 서버 페이지네이션, 시간대(UTC) 처리 |
| TypeScript 타입 | `types.ts` | `interface`, `Pick` / `Omit` / `Partial` |

### 연습 문제
1. **(보통)** 이력 화면에 "처리자" 열로 정렬하는 기능을 넣어보세요. 그런데 이 화면은 서버 페이지네이션이라 화면에서 정렬하면 이상해집니다. 왜 그런지 설명해 보세요.
2. **(어려움)** 거래처(Partner) 관리 기능을 처음부터 만들어 보세요. 품목 관리를 그대로 따라 하면 됩니다: 모델 → 스키마 → 라우터 → 타입 → 쿼리 훅 → 화면. **이걸 혼자 끝까지 할 수 있으면 이 프로젝트를 이해한 것입니다.**

---

## 진도 체크

- [ ] 0단계: 실행하고, Network 탭과 Swagger 사용해 보기
- [ ] 1단계: 로그인 흐름 (질문 4개, 연습 3개)
- [ ] 2단계: 품목 목록 (질문 3개, 연습 3개)
- [ ] 3단계: 입출고 (질문 3개, 연습 3개)
- [ ] 4단계: 응용, 거래처 관리 직접 만들기
