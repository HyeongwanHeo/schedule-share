import { getCalendarByCode, listEvents, createEvent } from "@/lib/db";
import { isValidCode, isValidMonth, validateEvent } from "@/lib/validate";
import { hashPassword } from "@/lib/password";
import { ok, fail, readJson, serverError } from "@/lib/http";

async function findCalendar(params) {
  const { code } = await params;
  const upper = String(code).toUpperCase();
  if (!isValidCode(upper)) return { res: fail("공유 코드는 영문·숫자 6자리입니다.") };
  const cal = await getCalendarByCode(upper);
  if (!cal) return { res: fail("해당 코드의 달력이 없습니다.", 404) };
  return { cal };
}

// GET /api/calendars/:code/events?month=YYYY-MM  → 그 달의 일정 목록
export async function GET(request, { params }) {
  const month = new URL(request.url).searchParams.get("month");
  if (!isValidMonth(month)) return fail("month 는 YYYY-MM 형식이어야 합니다.");
  try {
    const { cal, res } = await findCalendar(params);
    if (res) return res;
    const events = await listEvents(cal.id, month);
    return ok({ events });
  } catch (err) {
    return serverError(err);
  }
}

// POST /api/calendars/:code/events  → 일정 등록
export async function POST(request, { params }) {
  const body = await readJson(request);
  if (!body) return fail("요청 형식이 올바르지 않습니다.");
  const { value, error } = validateEvent(body);
  if (error) return fail(error);
  try {
    const { cal, res } = await findCalendar(params);
    if (res) return res;
    const event = await createEvent(cal.id, value, hashPassword(value.password));
    return ok({ event }, 201);
  } catch (err) {
    return serverError(err);
  }
}
