import { getEventWithHash, updateEvent, deleteEvent } from "@/lib/db";
import { isUuid, validateEvent } from "@/lib/validate";
import { verifyPassword } from "@/lib/password";
import { ok, fail, readJson, serverError } from "@/lib/http";

// 공통: 일정이 있는지, 비밀번호가 맞는지 확인
async function authorize(params, password) {
  const { id } = await params;
  if (!isUuid(id)) return { res: fail("잘못된 일정 ID 입니다.") };
  if (typeof password !== "string" || !password) return { res: fail("비밀번호를 입력해 주세요.") };
  const event = await getEventWithHash(id);
  if (!event) return { res: fail("일정을 찾을 수 없습니다.", 404) };
  if (!verifyPassword(password, event.password_hash)) {
    return { res: fail("비밀번호가 일치하지 않습니다.", 403) };
  }
  return { id };
}

// PATCH /api/events/:id  { password, title, ... }  → 일정 수정
export async function PATCH(request, { params }) {
  const body = await readJson(request);
  if (!body) return fail("요청 형식이 올바르지 않습니다.");
  const { value, error } = validateEvent(body, { partial: true });
  if (error) return fail(error);
  try {
    const { id, res } = await authorize(params, body.password);
    if (res) return res;
    const event = await updateEvent(id, value);
    return ok({ event });
  } catch (err) {
    return serverError(err);
  }
}

// DELETE /api/events/:id  { password }  → 일정 삭제
export async function DELETE(request, { params }) {
  const body = await readJson(request);
  try {
    const { id, res } = await authorize(params, body?.password);
    if (res) return res;
    await deleteEvent(id);
    return ok({ deleted: true });
  } catch (err) {
    return serverError(err);
  }
}
