"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/calendars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/c/${data.code}`);
    } catch (err) {
      setError(err.message || "달력을 만들지 못했습니다.");
      setBusy(false);
    }
  }

  function enter(e) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!/^[A-Z2-9]{6}$/.test(c)) {
      setError("공유 코드는 영문·숫자 6자리입니다.");
      return;
    }
    router.push(`/c/${c}`);
  }

  return (
    <>
      <h1>📅 같이 일정</h1>
      <p className="muted">
        회원가입 없이, 링크 하나로 함께 쓰는 일정 공유 달력입니다. 학급·동아리·스터디 일정을 한곳에 모아 보세요.
      </p>

      <div className="grid2">
        <form className="card" onSubmit={create}>
          <h2>새 달력 만들기</h2>
          <label htmlFor="name">달력 이름</label>
          <input id="name" value={name} maxLength={30} placeholder="예: 3학년 2반 일정" onChange={(e) => setName(e.target.value)} />
          <div style={{ marginTop: 12 }}>
            <button disabled={busy || !name.trim()}>{busy ? "만드는 중…" : "만들기"}</button>
          </div>
        </form>

        <form className="card" onSubmit={enter}>
          <h2>공유 코드로 들어가기</h2>
          <label htmlFor="code">공유 코드 (6자리)</label>
          <input id="code" value={code} maxLength={6} placeholder="예: K7P2QX" onChange={(e) => setCode(e.target.value)} />
          <div style={{ marginTop: 12 }}>
            <button className="ghost" disabled={!code.trim()}>들어가기</button>
          </div>
        </form>
      </div>
      {error && <p className="error">{error}</p>}
    </>
  );
}
