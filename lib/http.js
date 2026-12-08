import { NextResponse } from "next/server";

export function ok(data, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

// 예상하지 못한 오류: 서버 로그에만 자세히 남기고, 사용자에게는 일반 메시지
export function serverError(err) {
  console.error(err);
  return fail("서버에서 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.", 500);
}
