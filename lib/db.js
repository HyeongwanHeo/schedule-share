// DB 접근은 이 파일에서만 한다. (서버 전용)
import { createClient } from "@supabase/supabase-js";
import { randomInt, randomUUID } from "crypto";

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Supabase 환경변수가 없고 개발 모드일 때만 메모리 저장소를 쓴다(로컬 시연용).
// 배포(production)에서 환경변수가 없으면 오류를 내서 실수로 메모리에 저장되는 일을 막는다.
const useMemory = !url || !serviceKey;
if (useMemory && process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
  console.error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 환경변수가 설정되지 않았습니다.");
}

const supabase = useMemory
  ? null
  : createClient(url, serviceKey, { auth: { persistSession: false } });

const mem = globalThis.__scheduleMem ?? (globalThis.__scheduleMem = { calendars: [], events: [] });

function ensureReady() {
  if (useMemory && process.env.NODE_ENV === "production") {
    throw new Error("DB가 설정되지 않았습니다.");
  }
}

const PUBLIC_EVENT_COLUMNS =
  "id, calendar_id, title, description, event_date, start_time, author, created_at, updated_at";

function stripHash(e) {
  if (!e) return e;
  const { password_hash, ...rest } = e;
  return rest;
}

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 헷갈리는 I, O, 0, 1 제외
function makeCode() {
  let c = "";
  for (let i = 0; i < 6; i++) c += CODE_CHARS[randomInt(CODE_CHARS.length)];
  return c;
}

function check(error) {
  if (error) throw new Error(error.message);
}

export async function createCalendar(name) {
  ensureReady();
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = makeCode();
    if (useMemory) {
      if (mem.calendars.some((c) => c.code === code)) continue;
      const cal = { id: randomUUID(), code, name, created_at: new Date().toISOString() };
      mem.calendars.push(cal);
      return cal;
    }
    const { data, error } = await supabase
      .from("calendars")
      .insert({ code, name })
      .select("id, code, name, created_at")
      .single();
    if (error?.code === "23505") continue; // 코드 중복이면 다시 생성
    check(error);
    return data;
  }
  throw new Error("공유 코드를 만들지 못했습니다.");
}

export async function getCalendarByCode(code) {
  ensureReady();
  if (useMemory) return mem.calendars.find((c) => c.code === code) ?? null;
  const { data, error } = await supabase
    .from("calendars")
    .select("id, code, name, created_at")
    .eq("code", code)
    .maybeSingle();
  check(error);
  return data;
}

export async function listEvents(calendarId, month) {
  ensureReady();
  const [y, m] = month.split("-").map(Number);
  const from = `${month}-01`;
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
  if (useMemory) {
    return mem.events
      .filter((e) => e.calendar_id === calendarId && e.event_date >= from && e.event_date < next)
      .sort((a, b) => (a.event_date + (a.start_time ?? "")).localeCompare(b.event_date + (b.start_time ?? "")))
      .map(stripHash);
  }
  const { data, error } = await supabase
    .from("events")
    .select(PUBLIC_EVENT_COLUMNS)
    .eq("calendar_id", calendarId)
    .gte("event_date", from)
    .lt("event_date", next)
    .order("event_date")
    .order("start_time", { nullsFirst: true });
  check(error);
  return data;
}

export async function createEvent(calendarId, { password, ...fields }, passwordHash) {
  ensureReady();
  const row = { ...fields, calendar_id: calendarId, password_hash: passwordHash };
  if (useMemory) {
    const now = new Date().toISOString();
    const e = { id: randomUUID(), ...row, created_at: now, updated_at: now };
    mem.events.push(e);
    return stripHash(e);
  }
  const { data, error } = await supabase.from("events").insert(row).select(PUBLIC_EVENT_COLUMNS).single();
  check(error);
  return data;
}

// 비밀번호 확인용으로만 hash 를 포함해서 가져온다. (응답으로 내보내지 말 것)
export async function getEventWithHash(id) {
  ensureReady();
  if (useMemory) return mem.events.find((e) => e.id === id) ?? null;
  const { data, error } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
  check(error);
  return data;
}

export async function updateEvent(id, fields) {
  ensureReady();
  const patch = { ...fields, updated_at: new Date().toISOString() };
  if (useMemory) {
    const e = mem.events.find((x) => x.id === id);
    Object.assign(e, patch);
    return stripHash(e);
  }
  const { data, error } = await supabase.from("events").update(patch).eq("id", id).select(PUBLIC_EVENT_COLUMNS).single();
  check(error);
  return data;
}

export async function deleteEvent(id) {
  ensureReady();
  if (useMemory) {
    mem.events = mem.events.filter((e) => e.id !== id);
    return;
  }
  const { error } = await supabase.from("events").delete().eq("id", id);
  check(error);
}
