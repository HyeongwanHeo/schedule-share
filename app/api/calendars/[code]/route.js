import { getCalendarByCode } from "@/lib/db";
import { isValidCode } from "@/lib/validate";
import { ok, fail, serverError } from "@/lib/http";

// GET /api/calendars/:code  → 달력 정보
export async function GET(_request, { params }) {
  const { code } = await params;
  const upper = String(code).toUpperCase();
  if (!isValidCode(upper)) return fail("공유 코드는 영문·숫자 6자리입니다.");
  try {
    const cal = await getCalendarByCode(upper);
    if (!cal) return fail("해당 코드의 달력이 없습니다.", 404);
    return ok({ code: cal.code, name: cal.name });
  } catch (err) {
    return serverError(err);
  }
}
