---
name: new-api-route
description: 이 프로젝트에 새 API 엔드포인트(app/api/**/route.js)를 추가하거나 기존 API에 메서드를 추가할 때 사용. 검증 → DB → 응답 순서와 오류 형식을 프로젝트 규칙대로 맞춘다.
---

# 새 API 라우트 만들기

이 프로젝트의 API 는 모두 같은 모양이다. 새 API 를 만들 때 아래 순서를 그대로 따른다.

## 1. 검증 함수부터 (`lib/validate.js`)
- 입력마다 `validateXxx(body)` 를 만들고 `{ value }` 또는 `{ error: "한국어 메시지" }` 를 돌려준다.
- 문자열은 `trim()`, 길이 제한은 `supabase/schema.sql` 의 check 제약과 **같은 숫자**로 맞춘다.

## 2. DB 함수 (`lib/db.js`)
- Supabase 호출은 여기에만 둔다. 메모리 저장소(useMemory) 분기도 같이 작성한다.
- 공개 응답용 select 는 `PUBLIC_EVENT_COLUMNS` 처럼 **컬럼을 명시**한다. `password_hash` 는 넣지 않는다.

## 3. 라우트 파일 (`app/api/.../route.js`) 템플릿
```js
import { ok, fail, readJson, serverError } from "@/lib/http";

export async function POST(request, { params }) {
  const body = await readJson(request);
  if (!body) return fail("요청 형식이 올바르지 않습니다.");
  const { value, error } = validateXxx(body);
  if (error) return fail(error);            // 400
  try {
    // 없으면 fail("...", 404), 권한 없으면 fail("...", 403)
    const data = await dbFunction(value);
    return ok({ data }, 201);
  } catch (err) {
    return serverError(err);               // 500, 내부 메시지는 로그에만
  }
}
```
- Next.js 15 에서는 `params` 가 Promise 다: `const { id } = await params;`

## 4. 확인
1. `npm run build` 통과
2. curl 로 정상 요청 1번, 잘못된 입력 1번(400), 없는 대상 1번(404) 확인
3. `code-reviewer` 서브에이전트로 리뷰 → 지적 사항 반영
4. README 의 API 표에 한 줄 추가
