import { createCalendar } from "@/lib/db";
import { validateCalendar } from "@/lib/validate";
import { ok, fail, readJson, serverError } from "@/lib/http";

// POST /api/calendars  { name }  → 새 달력과 공유 코드 생성
export async function POST(request) {
  const body = await readJson(request);
  if (!body) return fail("요청 형식이 올바르지 않습니다.");
  const { value, error } = validateCalendar(body);
  if (error) return fail(error);
  try {
    const cal = await createCalendar(value.name);
    return ok({ code: cal.code, name: cal.name }, 201);
  } catch (err) {
    return serverError(err);
  }
}
