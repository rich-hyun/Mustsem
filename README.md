# MUSTSEM 5.5

엔터프라이즈 Web3 인프라 & 토큰화 API 플랫폼 **머스트셈 네트워크** 웹사이트.
기존 정적 HTML 사이트(`../mustsem`)와 같은 기능을 Next.js + TypeScript로 새로 만든 버전입니다.

## 실행

```bash
npm install
npm run dev        # 개발 서버 http://localhost:3000
npm run build      # 프로덕션 빌드 (.next/)
npm run preview    # 빌드 결과 실행 http://localhost:4173 (npm start는 3000번)
npm run typecheck  # 타입 검사
```

Node.js 20.9 이상이 필요합니다.

## 기술 스택

- Next.js 16 (App Router, Turbopack). 페이지는 모두 빌드 때 정적으로 만들어지고, 서버 함수는 `/api/*` Route Handler(시세·에이전트·회원)
- React 19, TypeScript (strict)
- ethers v6: 지갑 도구 페이지에서만 로드
- Amazon Cognito(인증) + DynamoDB(회원 프로필·작업 기록): 서버 Route Handler가 AWS SDK v3로 호출, 토큰은 httpOnly 쿠키 (`docs/aws-members.md`)
- Motion (`motion/react`): 스크롤 위치·포인터 좌표를 모션 값으로만 다루는 효과(헤더, 머리 빛, 자석 버튼, 절차 선)
- three.js 0.160.0: 대시보드 배경 3D 코인에서만 로드 (WebGL을 못 쓰면 CSS 코인으로 대신 표시)
- Phosphor Icons (`@phosphor-icons/react/ssr`)
- CSS Modules + 디자인 토큰(`src/app/globals.css`), 서체 Pretendard Variable

## 페이지

| 경로 | 내용 |
| --- | --- |
| `/` | 홈 (영상 히어로, 시작점 선택, 서비스 목록과 함께 움직이는 네트워크 구성도, 사양, 스크롤로 채워지는 도입 절차, FAQ) |
| `/network` | 전용 네트워크 생성 신청 · 지원 네트워크 목록(지갑에 추가) |
| `/bridge` | TMZ → wTMZ 래핑 → 승인 → wMST 브릿지 요청 |
| `/staking` | MST ↔ wMST 래핑, wMST 스테이킹·보상 |
| `/nft` · `/sbt` · `/rwa` | 네트워크 선택 → 코드 생성 · MetaMask 발행 (RWA는 IPFS 업로드 포함) |
| `/ipfs` | AI 모델 IPFS 보안 등록 API 소개 |
| `/developers` · `/developers/guide` | API 카탈로그 · API 가이드 |
| `/security` | 보안 아키텍처 |
| `/dashboard` | 파운데이션 달란트(FT) 모의 시세 · 1분 예측 게임 · 과거 차트 6문제 연습 (`src/app/dashboard/_ft/`) · 운영 지갑 잔액 모니터링 (`BalanceBoard.tsx`) |
| `/api/market-data` | QQQ·BTC 일별 시세 (서버 함수, 30분 CDN 캐시). 지금은 이 API를 부르는 화면이 없음 |
| `/agent` · `/api/agent` | Biz-Ops AI 에이전트 (회원 전용, 시범 운영 중이라 검색 비노출). 허용 계정은 내부용(고객 관리 포함), 그 밖의 회원은 공개용(고객사 정보 없음, 하루 횟수 제한). 서버 함수가 로그인·허용 목록을 확인하고 에이전트 게이트웨이로 넘긴다 |
| `/login` · `/signup` · `/confirm` · `/forgot-password` | 로그인 · 회원가입 · 이메일 인증 코드 · 비밀번호 재설정 (Cognito) |
| `/account` | 내 정보 조회·수정, 비밀번호 변경 (로그인 필요) |
| `/admin/members` | 관리자 회원 관리: 현황, 검색·필터·정렬, 상세, 활성/비활성, 권한 변경, 삭제, 작업 기록 (관리자만) |
| `/api/auth/*` · `/api/me` · `/api/admin/users` | 회원 API (서버가 요청마다 토큰 검증 + DynamoDB에서 상태·권한 확인) |
| `/privacy` · `/terms` | 개인정보처리방침 · 이용약관 |

기존 주소(`/network.html`, `/api.html`, `/api-guide.html` 등)는 `next.config.ts`의 `redirects()`에서 새 주소로 영구 이동합니다.

## 설정 바꾸기

| 바꿀 것 | 파일 |
| --- | --- |
| 체인 RPC · 체인 ID · 심볼 | `src/config/networks.ts` |
| 컨트랙트 주소 · ABI | `src/config/contracts.ts` (미배포 네트워크는 `null`) |
| API 서버 · IPFS 게이트웨이 · (기존 회원 이전용) Supabase URL/키 | `src/config/site.ts` |
| Cognito 사용자 풀·앱 클라이언트 ID, 회원 테이블 이름 | `src/config/aws.ts` (리소스: `infra/aws/members-stack.yaml`) |
| 메뉴 구조 | `src/config/navigation.ts` |
| 보안 헤더 · 리다이렉트 · `/fx` 프록시 | `next.config.ts` |
| 차트 시세 원본(Stooq·Yahoo·CoinGecko) | `src/app/api/market-data/route.ts` |

## 폴더 구조

```
src/
  app/                  라우트 (page.tsx = 서버 컴포넌트, *Tool.tsx 등 = 클라이언트)
  components/
    ui/                 버튼·카드·입력·탭·다이얼로그·표 등 공용 부품
    layout/             헤더(메가메뉴·지갑·계정)·모바일 메뉴·푸터
    marketing/          소개 페이지 블록 (특징·수치·CTA·FAQ·흐름도)
    motion/             모션 런타임(등장·스포트라이트)·수치 애니메이션·포인터 빛·자석 버튼
    wallet/ tx/ tools/  지갑 상태·서명·트랜잭션 상태·도구 레이아웃
    auth/ legal/        인증 상태·회원 API 호출·보호 페이지 문지기·계정 폼·법적 문서
  server/members/       회원 서버 로직 (Cognito·DynamoDB·세션 쿠키·관리자 작업) Route Handler 전용
  config/               네트워크·컨트랙트·사이트·메뉴 설정
  content/              페이지 문구 데이터
  lib/                  형식·금액·오류·지갑(EIP-1193)·코드 생성 도우미
public/
  media/                hero.webm(원본) · hero-portrait.webm(세로 모바일용) · hero-poster.webp
  images/               브랜드 배경 이미지
```

## 배포 (Vercel)

`vercel.json`이 프레임워크를 **Next.js**로 지정합니다(기존 프로젝트 설정이 정적 HTML용이어도 이 값이 우선).
페이지는 정적 파일로, `/api/market-data`는 서버리스 함수로 배포되고, `next.config.ts`의 리다이렉트·보안 헤더·`/fx` 프록시가 함께 적용됩니다.
기존 저장소 루트의 `api/market-data.js`(Vercel 함수)는 이 프로젝트에서 `src/app/api/market-data/route.ts`로 옮겼습니다. Next.js 프로젝트에서는 이쪽이 같은 주소로 배포됩니다.

옮긴 함수는 원본과 달리 오류 원문(`errors`)을 응답에 싣지 않고 누락된 시세 이름(`missing`)만 알려 주며, 외부 사이트가 무료 프록시로 쓰지 못하도록 CORS를 열지 않습니다.

### Biz-Ops 에이전트 환경변수 (Vercel 프로젝트 설정 → Environment Variables)

| 이름 | 값 |
| --- | --- |
| `BIZOPS_AGENT_URL` | 에이전트 게이트웨이(`bizops_agent/scripts/serve_api.py`)의 공개 HTTPS 주소 |
| `BIZOPS_AGENT_TOKEN` | 게이트웨이의 `BIZOPS_API_TOKEN` 과 같은 값 |
| `BIZOPS_AGENT_ALLOWED_EMAILS` | 내부용(고객 관리 데이터 포함)을 쓸 계정 이메일, 쉼표 구분. 여기 없는 회원은 공개용을 쓴다 |
| `BIZOPS_PUBLIC_DAILY_LIMIT` | (선택) 화면에 안내할 공개용 하루 질문 수. 기본 5. 실제 한도는 게이트웨이의 같은 이름 환경변수가 정한다 |

값이 없으면 `/api/agent`는 503을 돌려주고 나머지 사이트는 그대로 동작한다. 로컬에서는 같은 값을 `.env.local`에 둔다.

답이 30초(호스팅 요청 한도)를 넘기도 해서 `/api/agent`는 "맡기고 → 조회" 방식이다. `POST`는 게이트웨이 `POST /jobs`에 질문을 맡기고 번호만 돌려주며,
화면이 2초마다 `GET /api/agent?job=<번호>`로 조회한다(최대 5분). 조회 때 게이트웨이에 넘기는 회원 식별값은 브라우저가 보낸 값이 아니라 세션 이메일의 해시라,
다른 회원이 맡긴 번호로는 답을 볼 수 없다. 게이트웨이 쪽 명세는 `bizops_agent/scripts/serve_api.py` 맨 위 설명.

### 회원 시스템 (Cognito + DynamoDB)

설정·배포·첫 관리자 지정·로컬 에뮬레이터 실행은 `docs/aws-members.md`를 보세요. 요약:

1. `infra/aws/members-stack.yaml`을 CloudFormation으로 배포 (사용자 풀·테이블 2개·최소 권한 IAM)
2. Amplify 앱에 컴퓨트 역할 연결, `src/config/aws.ts`에 사용자 풀·클라이언트 ID 입력
3. 가입 후 `node scripts/grant-admin.mjs --email <이메일> --user-pool-id <ID>`로 첫 관리자 지정

### 올인원 시스템: 스마트 컨트랙트 API 50종, 조회 API, 확장 컨트랙트

'머스트셈 웹 기반 올인원 시스템'은 구축(Build) · 운영(Operate) · 보호(Protect)를 한 사이트에서 잇는다. 홈의 올인원 구획과 제품 메뉴가 같은 묶음이다.

- **API 카탈로그 50종** (`/developers`, 원본 `src/content/api-catalog.ts`): 기존 6개 분야 33종에 오라클 가격 피드 4, 크로스체인 브릿지 4,
  DID 신원인증 5, RWA 수익 분배·지분 조회 2, 복합 컨트랙트 2를 더했다(신규 17종).
- **조회 API** (`/api/v1/...`, 처리 코드 `src/server/gateway/`): 카탈로그의 조회 API 12종과 이상거래 조회는 이 사이트 서버가 체인을 직접 읽어 응답하고,
  카탈로그 화면의 "호출해 보기"로 바로 확인할 수 있다. 환경변수와 서명 키가 필요 없다(읽기 전용).
  발행·전송 같은 쓰기 API는 이 서버에서 실행하지 않는다(명세만 제공).
- **확장 컨트랙트** (`contracts/`): `PriceOracle`, `DIDRegistry`, `BridgeGateway`, `RWAVault`, `CompositeExecutor`, `ComplianceGuard`.
  `PriceOracle`, `DIDRegistry`, `ComplianceGuard`, `CompositeExecutor`는 Mustsem 메인넷에 배포했다(주소는 `contracts/README.md`, `src/config/contracts.ts`).
  `BridgeGateway`, `RWAVault`는 보안 감사 전이라 배포하지 않았고, 해당 조회 API는 `contract_not_deployed`로 응답한다.
  오라클은 피드가 온체인에 기록되기 전까지 외부 시세(참고용)임을 응답에 밝힌다.
- **이상거래 탐지** (`/network#anomaly`): 기본 화면은 Mustsem 메인넷의 실제 거래(코인 전송, 토큰 Transfer 이벤트)에 탐지 규칙을 적용한 결과다.
  지갑 동결·블랙리스트는 권고로만 표시한다. 온체인 자동 대응은 배포된 `ComplianceGuard`에 탐지 서버 지갑을 탐지기로 등록해야 동작한다(아직 미등록).

## 디자인·코드 규칙

`AGENTS.md`를 참고하세요 (디자인 시스템 규칙, 아이콘·오류 처리 규칙, 검증 방법).

## 운영 시 알아 둘 점 (2026-09-28 점검 기준)

- **Mustsem 체인(7601)에 컨트랙트가 없습니다.** `src/config/contracts.ts`의 wMST·스테이킹·NFT·SBT·RWA 주소 모두
  `eth_getCode`가 비어 있습니다(체인 1번 블록이 2025-12-18이라, 체인 재시작 후 재배포되지 않은 것으로 보임).
  화면은 이를 감지해 "컨트랙트 없음"으로 표시하고, 자산이 빈 주소로 송금되지 않도록 트랜잭션을 보내지 않습니다.
  재배포 후 `contracts.ts`의 주소만 바꾸면 됩니다.
- **JKK-TMZ·KukminBank·MDPCD·NABIZAM RPC가 응답하지 않습니다.** 해당 네트워크의 조회는 "조회 실패"/"네트워크 응답 없음"으로 표시됩니다.
- **네트워크 생성 신청 폼은 서버로 전송하지 않습니다** (기존 사이트와 동일하게 화면 안내만). 접수를 실제로 받으려면 저장처(예: Supabase 테이블)를 정해야 합니다.
- RWA 업로드 API(`/upload`)는 인증 없이 열려 있습니다 (서버 쪽 조치 필요).
- 회원 인증은 Supabase에서 Cognito로 옮겼습니다. 기존 Supabase 회원은 `LEGACY_SUPABASE_MIGRATION=on`일 때 첫 로그인에서 옮겨집니다 (`docs/aws-members.md` 7절).
- 개인정보처리방침은 기존 원문 그대로입니다. 실제 인증 수탁자(AWS: Cognito·DynamoDB, 이전 기간 동안 Supabase)가 목록에 없고, 꺼져 있는 Google 로그인을 안내하고 있어 검토가 필요합니다.
- 차트 시세: QQQ의 1순위 원본인 Stooq가 서버 요청에 403을 돌려줘 지금은 Yahoo Finance(2순위)로 받습니다. 기존 대시보드가 먼저 시도하던 자체 API(`api.mustree.kr/api/market-history`)는 404(미구현)라 호출하지 않습니다. 서버에 구현되면 `src/server/market-data.ts`의 `loadSeries`에 한 단계 추가하면 됩니다.
- 브릿지 원본 체인(JKK-TMZ) RPC 주소 `jkk.mst2.site`는 DNS가 풀리지 않아 브라우저 콘솔에 연결 실패가 남습니다(화면은 "조회 실패"로 안내).
