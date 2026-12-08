# 📅 같이 일정 — 링크 하나로 함께 쓰는 일정 공유 달력

> 교육대학원 AI융합 · 바이브 코딩 기말 프로젝트 (Claude Code와 함께 제작)

- **배포 주소**: https://(배포 후 Vercel 주소 기입).vercel.app
- **AI 활용 기록**: [AI_LOG.md](AI_LOG.md)

## 주제
학급·동아리·스터디처럼 작은 모임은 일정이 단톡방에 흩어져 금방 묻힙니다.
"같이 일정"은 **회원가입 없이** 달력을 하나 만들고, **6자리 공유 코드(링크)** 를 보내면 누구나 같은 달력에 일정을 올리고 볼 수 있는 웹앱입니다.
수정·삭제는 일정을 올릴 때 정한 비밀번호로만 할 수 있어, 아무나 남의 일정을 지우지 못합니다.

## 핵심 기능
1. 달력 만들기 → 6자리 공유 코드와 링크 발급, 코드로 입장
2. 월 달력에서 날짜별 일정 보기 (이전/다음 달 이동, 모바일 대응)
3. 일정 등록·수정·삭제 (수정·삭제는 작성 시 비밀번호 확인)

## 기술 스택
| 구분 | 사용 기술 |
|---|---|
| 프런트엔드 | Next.js 15 (App Router), React 19, 순수 CSS |
| 백엔드 | Next.js API Routes (`app/api`) |
| 데이터베이스 | Supabase (PostgreSQL), RLS 활성화 |
| 배포 | Vercel |

## 폴더 구조
```
app/
  page.js                      첫 화면 (달력 만들기 / 코드로 입장)
  c/[code]/page.js             달력 화면
  api/calendars/route.js                POST   달력 생성
  api/calendars/[code]/route.js         GET    달력 정보
  api/calendars/[code]/events/route.js  GET    월별 일정 조회 / POST 일정 등록
  api/events/[id]/route.js              PATCH  일정 수정 / DELETE 일정 삭제
lib/
  db.js        DB 접근(서버 전용, service_role 키 사용)
  validate.js  입력 검증
  password.js  비밀번호 scrypt 해시
  http.js      응답·오류 형식
supabase/schema.sql   테이블·RLS
scripts/check-secrets.mjs   비밀 키 노출 검사 (훅에서 자동 실행)
CLAUDE.md, .claude/   AI 협업 설정 (규칙, 훅, 서브에이전트, 스킬)
```

## API
| 메서드 | 경로 | 하는 일 | 주요 오류 |
|---|---|---|---|
| POST | `/api/calendars` | `{ name }` 으로 달력 생성, 공유 코드 반환 | 400 이름 길이 |
| GET | `/api/calendars/:code` | 달력 이름 조회 | 400 코드 형식, 404 없음 |
| GET | `/api/calendars/:code/events?month=YYYY-MM` | 그 달의 일정 목록 | 400, 404 |
| POST | `/api/calendars/:code/events` | 일정 등록 (비밀번호는 해시로 저장) | 400 검증 실패 |
| PATCH | `/api/events/:id` | 일정 수정 (비밀번호 확인) | 403 비밀번호 불일치, 404 |
| DELETE | `/api/events/:id` | 일정 삭제 (비밀번호 확인) | 403, 404 |

## 데이터베이스
- `calendars` (id, code UNIQUE, name, created_at)
- `events` (id, calendar_id → calendars.id ON DELETE CASCADE, title, description, event_date, start_time, author, password_hash, created_at, updated_at)
- 관계: 달력 1 : N 일정
- **접근 제한**: 두 테이블 모두 RLS 를 켜고 정책을 만들지 않았습니다. 따라서 공개 anon 키로는 아무것도 읽거나 쓸 수 없고, 서버(API Route)만 service_role 키로 접근합니다. 브라우저에는 어떤 Supabase 키도 전달되지 않습니다.

## 실행 방법
```bash
git clone <이 저장소 주소>
cd schedule-share
npm install
cp .env.example .env.local     # SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY 입력
npm run dev                    # http://localhost:3000
```
`.env.local` 이 없으면 개발 모드에서만 메모리 저장소로 동작합니다(서버를 끄면 데이터가 사라짐). 배포 환경에서는 반드시 환경변수가 필요합니다.

### Supabase 준비
1. https://supabase.com 에서 새 프로젝트 생성
2. SQL Editor 에 `supabase/schema.sql` 내용을 붙여넣고 Run
3. Project Settings → API 에서 Project URL 과 `service_role` 키를 복사해 `.env.local` 에 입력

### Vercel 배포
1. https://vercel.com → Add New Project → 이 GitHub 저장소 Import
2. Environment Variables 에 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 입력 → Deploy

## 보안
- 키는 `.env.local`(로컬)과 Vercel 환경변수에만 두고, `.env*` 는 `.gitignore` 로 제외했습니다.
- `npm run check:secrets` 로 저장소 전체에 키 형태의 문자열이 없는지 검사합니다. Claude Code 가 파일을 수정할 때마다 같은 검사가 훅으로 자동 실행됩니다.
- 비밀번호는 scrypt + salt 로 해시해 저장하고, 응답에 `password_hash` 를 포함하지 않습니다.

## 한계
- 비밀번호 대입 시도를 막는 요청 횟수 제한(rate limit)은 없습니다.
- 공유 코드를 아는 사람은 누구나 일정을 볼 수 있으므로 개인정보를 적지 않도록 안내합니다.
