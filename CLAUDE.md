# CLAUDE.md — 일정 공유 웹앱 (schedule-share)

## 프로젝트 한 줄 요약
링크(공유 코드) 하나로 여러 사람이 같은 달력에 일정을 올리고 보는 간단한 일정 공유 웹앱.
로그인 없이 쓰되, 일정 수정·삭제는 작성할 때 정한 비밀번호로만 가능하다.

## 기술 스택 (바꾸지 말 것)
- Next.js 15 App Router, **JavaScript(JSX)** — TypeScript 도입 금지 (과제 범위를 작게 유지)
- 스타일: `app/globals.css` 한 파일의 순수 CSS (Tailwind 등 추가 금지)
- DB: Supabase(Postgres) — `@supabase/supabase-js`
- 배포: Vercel

## 폴더 구조와 역할
- `app/page.js` : 첫 화면(달력 만들기 / 코드로 입장)
- `app/c/[code]/page.js` : 달력 화면(월 달력, 일정 목록, 등록·수정·삭제)
- `app/api/**/route.js` : 백엔드 API. **화면 컴포넌트에서 DB를 직접 부르지 않는다.** 반드시 API를 거친다.
- `lib/db.js` : DB 접근은 이 파일에서만 한다.
- `lib/validate.js` : 입력 검증 함수 모음. 새 API를 만들면 여기 검증 함수를 추가한다.
- `lib/password.js` : 비밀번호 해시(scrypt) / 비교
- `supabase/schema.sql` : 테이블·RLS 정의. 스키마를 바꾸면 이 파일도 같이 고친다.

## 반드시 지킬 규칙
1. **비밀 키 노출 금지**: `SUPABASE_SERVICE_ROLE_KEY` 는 서버 코드(`app/api`, `lib`)에서만 `process.env` 로 읽는다.
   `NEXT_PUBLIC_` 접두사를 붙이지 않는다. 키 값을 코드·README·커밋에 절대 적지 않는다. `.env` 는 커밋하지 않는다.
2. **모든 API는 입력 검증 → 처리 → 오류 응답** 순서. 오류는 `{ error: "한국어 메시지" }` + 알맞은 상태코드(400/403/404/500).
3. 응답에 `password_hash` 를 절대 포함하지 않는다.
4. 비밀번호는 평문 저장 금지. `lib/password.js` 의 `hashPassword` / `verifyPassword` 만 사용.
5. 사용자에게 보이는 문구는 모두 한국어.
6. 테스트 데이터에 실명·전화번호 등 개인정보를 쓰지 않는다.
7. 커밋 메시지는 `feat:`, `fix:`, `docs:`, `chore:` 접두사 + 한국어로 무엇을 했는지 쓴다. "update" 만 쓰지 않는다.

## 로컬 실행
```
npm install
cp .env.example .env.local   # 값 채우기 (없으면 개발 모드에서 메모리 저장소로 동작)
npm run dev
```

## 작업이 끝나면
- `npm run build` 가 통과하는지 확인한다.
- `npm run check:secrets` 로 저장소에 키가 없는지 확인한다.
- 코드 리뷰가 필요하면 `code-reviewer` 서브에이전트를 사용한다.
