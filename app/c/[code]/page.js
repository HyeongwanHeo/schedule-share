"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

const DOW = ["일", "월", "화", "수", "목", "금", "토"];
const pad = (n) => String(n).padStart(2, "0");
const toDate = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const todayStr = () => {
  const t = new Date();
  return toDate(t.getFullYear(), t.getMonth() + 1, t.getDate());
};
const emptyForm = (date) => ({ title: "", description: "", event_date: date, start_time: "", author: "", password: "" });

async function api(url, options) {
  const res = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json" },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "요청에 실패했습니다.");
  return data;
}

export default function CalendarPage({ params }) {
  const { code } = use(params);
  const [cal, setCal] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [ym, setYm] = useState(() => {
    const t = new Date();
    return { y: t.getFullYear(), m: t.getMonth() + 1 };
  });
  const [events, setEvents] = useState([]);
  const [selected, setSelected] = useState(todayStr());
  const [form, setForm] = useState(emptyForm(todayStr()));
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  const month = `${ym.y}-${pad(ym.m)}`;

  useEffect(() => {
    api(`/api/calendars/${code}`)
      .then(setCal)
      .catch((e) => setLoadError(e.message));
  }, [code]);

  const loadEvents = useCallback(() => {
    return api(`/api/calendars/${code}/events?month=${month}`)
      .then((d) => setEvents(d.events))
      .catch((e) => setMsg({ type: "error", text: e.message }));
  }, [code, month]);

  useEffect(() => {
    if (cal) loadEvents();
  }, [cal, loadEvents]);

  const byDate = useMemo(() => {
    const map = {};
    for (const e of events) (map[e.event_date] ??= []).push(e);
    return map;
  }, [events]);

  const cells = useMemo(() => {
    const first = new Date(ym.y, ym.m - 1, 1).getDay();
    const days = new Date(ym.y, ym.m, 0).getDate();
    return [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  }, [ym]);

  function moveMonth(diff) {
    setYm(({ y, m }) => {
      const d = new Date(y, m - 1 + diff, 1);
      return { y: d.getFullYear(), m: d.getMonth() + 1 };
    });
  }

  function selectDay(date) {
    setSelected(date);
    if (!editingId) setForm((f) => ({ ...f, event_date: date }));
  }

  function startEdit(e) {
    setEditingId(e.id);
    setForm({
      title: e.title,
      description: e.description ?? "",
      event_date: e.event_date,
      start_time: e.start_time ? e.start_time.slice(0, 5) : "",
      author: e.author,
      password: "",
    });
    setMsg({ type: "", text: "" });
    document.getElementById("event-form")?.scrollIntoView({ behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm(selected));
  }

  async function submit(ev) {
    ev.preventDefault();
    setBusy(true);
    setMsg({ type: "", text: "" });
    try {
      if (editingId) {
        await api(`/api/events/${editingId}`, { method: "PATCH", body: JSON.stringify(form) });
        setMsg({ type: "notice", text: "일정을 수정했습니다." });
        setEditingId(null);
      } else {
        await api(`/api/calendars/${code}/events`, { method: "POST", body: JSON.stringify(form) });
        setMsg({ type: "notice", text: "일정을 등록했습니다." });
      }
      setSelected(form.event_date);
      const [y, m] = form.event_date.split("-").map(Number);
      setYm({ y, m });
      setForm(emptyForm(form.event_date));
      await loadEvents();
    } catch (e) {
      setMsg({ type: "error", text: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function remove(e) {
    const password = window.prompt(`"${e.title}" 일정을 삭제하려면 작성할 때 정한 비밀번호를 입력하세요.`);
    if (password === null) return;
    try {
      await api(`/api/events/${e.id}`, { method: "DELETE", body: JSON.stringify({ password }) });
      setMsg({ type: "notice", text: "일정을 삭제했습니다." });
      if (editingId === e.id) cancelEdit();
      await loadEvents();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setMsg({ type: "notice", text: "공유 링크를 복사했습니다. 함께 쓸 사람에게 보내 주세요." });
    } catch {
      setMsg({ type: "error", text: "복사하지 못했습니다. 주소창의 링크를 직접 복사해 주세요." });
    }
  }

  if (loadError) {
    return (
      <div className="card">
        <h2>달력을 열 수 없습니다</h2>
        <p className="error">{loadError}</p>
        <Link href="/">← 처음으로</Link>
      </div>
    );
  }
  if (!cal) return <p className="muted">불러오는 중…</p>;

  const today = todayStr();
  const dayEvents = byDate[selected] ?? [];
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <>
      <Link href="/" className="muted">← 같이 일정</Link>
      <h1>{cal.name}</h1>
      <div className="sharebox">
        <span className="muted">공유 코드</span>
        <span className="code">{cal.code}</span>
        <button className="ghost small" onClick={copyLink}>링크 복사</button>
      </div>

      <section className="card">
        <div className="cal-head">
          <button className="ghost small" onClick={() => moveMonth(-1)} aria-label="이전 달">◀</button>
          <h2 style={{ margin: 0 }}>{ym.y}년 {ym.m}월</h2>
          <button className="ghost small" onClick={() => moveMonth(1)} aria-label="다음 달">▶</button>
        </div>
        <div className="cal">
          {DOW.map((d) => <div key={d} className="dow">{d}</div>)}
          {cells.map((d, i) => {
            if (!d) return <div key={`e${i}`} className="day empty" />;
            const date = toDate(ym.y, ym.m, d);
            const list = byDate[date] ?? [];
            const cls = ["day", date === today && "today", date === selected && "selected", list.length && "has"].filter(Boolean).join(" ");
            return (
              <button key={date} className={cls} onClick={() => selectDay(date)}>
                <span className={`num ${i % 7 === 0 ? "sun" : ""}`}>{d}</span>
                {list.slice(0, 2).map((e) => <span key={e.id} className="pill">{e.title}</span>)}
                {list.length > 2 && <span className="more">+{list.length - 2}</span>}
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid2">
        <section className="card">
          <h2>{selected} 일정 ({dayEvents.length})</h2>
          {dayEvents.length === 0 && <p className="muted">등록된 일정이 없습니다.</p>}
          {dayEvents.map((e) => (
            <div key={e.id} className="event">
              <div className="title">{e.start_time ? `${e.start_time.slice(0, 5)} · ` : ""}{e.title}</div>
              <div className="meta">작성: {e.author}</div>
              {e.description && <div className="desc">{e.description}</div>}
              <div className="row">
                <button className="ghost small" onClick={() => startEdit(e)}>수정</button>
                <button className="danger small" onClick={() => remove(e)}>삭제</button>
              </div>
            </div>
          ))}
        </section>

        <form id="event-form" className="card" onSubmit={submit}>
          <h2>{editingId ? "일정 수정" : "일정 추가"}</h2>
          <label htmlFor="title">제목 *</label>
          <input id="title" value={form.title} maxLength={50} onChange={set("title")} placeholder="예: 현장체험학습" />
          <div className="row">
            <div style={{ flex: 1 }}>
              <label htmlFor="date">날짜 *</label>
              <input id="date" type="date" value={form.event_date} onChange={set("event_date")} />
            </div>
            <div style={{ flex: 1 }}>
              <label htmlFor="time">시간</label>
              <input id="time" type="time" value={form.start_time} onChange={set("start_time")} />
            </div>
          </div>
          <label htmlFor="desc">메모</label>
          <textarea id="desc" value={form.description} maxLength={300} onChange={set("description")} />
          <label htmlFor="author">작성자 (별명) *</label>
          <input id="author" value={form.author} maxLength={20} onChange={set("author")} placeholder="실명 대신 별명을 권장합니다" />
          <label htmlFor="pw">{editingId ? "작성할 때 정한 비밀번호 *" : "수정·삭제용 비밀번호 (4~20자) *"}</label>
          <input id="pw" type="password" value={form.password} maxLength={20} onChange={set("password")} autoComplete="new-password" />
          <div className="row" style={{ marginTop: 12 }}>
            <button disabled={busy}>{busy ? "저장 중…" : editingId ? "수정 저장" : "등록"}</button>
            {editingId && <button type="button" className="ghost" onClick={cancelEdit}>취소</button>}
          </div>
          {msg.text && <p className={msg.type} role="status">{msg.text}</p>}
        </form>
      </div>
    </>
  );
}
