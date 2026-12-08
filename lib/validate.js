// 입력 검증: 성공하면 { value }, 실패하면 { error } 를 돌려준다.

const CODE_RE = /^[A-Z2-9]{6}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

function str(v) {
  return typeof v === "string" ? v.trim() : "";
}

export function isValidCode(code) {
  return typeof code === "string" && CODE_RE.test(code);
}

export function isValidMonth(month) {
  return typeof month === "string" && MONTH_RE.test(month);
}

function isRealDate(s) {
  if (!DATE_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function validateCalendar(body) {
  const name = str(body?.name);
  if (name.length < 1 || name.length > 30) {
    return { error: "달력 이름은 1~30자로 입력해 주세요." };
  }
  return { value: { name } };
}

// partial=true 이면 수정용: 비밀번호를 새로 받지 않는다.
export function validateEvent(body, { partial = false } = {}) {
  const title = str(body?.title);
  const description = str(body?.description);
  const event_date = str(body?.event_date);
  const start_time = str(body?.start_time);
  const author = str(body?.author);
  const password = typeof body?.password === "string" ? body.password : "";

  if (title.length < 1 || title.length > 50) return { error: "제목은 1~50자로 입력해 주세요." };
  if (description.length > 300) return { error: "메모는 300자 이하로 입력해 주세요." };
  if (!isRealDate(event_date)) return { error: "날짜 형식이 올바르지 않습니다." };
  if (start_time && !TIME_RE.test(start_time)) return { error: "시간 형식이 올바르지 않습니다. (예: 14:30)" };
  if (author.length < 1 || author.length > 20) return { error: "작성자 이름(별명)은 1~20자로 입력해 주세요." };
  if (!partial && (password.length < 4 || password.length > 20)) {
    return { error: "비밀번호는 4~20자로 입력해 주세요." };
  }

  const value = { title, description, event_date, start_time: start_time || null, author };
  if (!partial) value.password = password;
  return { value };
}

export function isUuid(id) {
  return typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id);
}
