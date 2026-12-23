"use client";
import { useState } from "react";

export default function Login() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      window.location.href = "/";
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "تعذر الدخول");
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <form onSubmit={submit}>
        <h1>كناشة الفوائد</h1>
        <p>قيّدوا العلم بالكتاب</p>
        <input
          type={show ? "text" : "password"}
          placeholder="كلمة المرور"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="current-password"
          spellCheck={false}
          dir="ltr"
        />
        <label className="show-pass">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
          إظهار كلمة المرور
        </label>
        <button className="btn primary" disabled={busy || !password}>
          {busy ? "…" : "دخول"}
        </button>
        {error && <div className="err">{error}</div>}
        <a className="small-link" href="/recover">نسيت كلمة المرور؟</a>
      </form>
    </main>
  );
}
