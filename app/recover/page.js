"use client";
import { useState } from "react";
import RecoveryCode, { PasswordInput } from "../components/RecoveryCode";

export default function Recover() {
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [newCode, setNewCode] = useState("");

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/recover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, password, confirm }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(d.error || "تعذرت الاستعادة");
    setNewCode(d.recoveryCode);
  }

  if (newCode) {
    return (
      <main className="login">
        <div className="login-card">
          <h1>كناشة الفوائد</h1>
          <p className="ok">عُيّنت كلمة المرور الجديدة. رمز الاستعادة القديم لم يعد صالحًا، وهذا رمزك الجديد:</p>
          <RecoveryCode code={newCode} onDone={() => (window.location.href = "/")} doneLabel="حفظتُه، افتح الكناشة" />
        </div>
      </main>
    );
  }

  return (
    <main className="login">
      <form onSubmit={submit}>
        <h1>كناشة الفوائد</h1>
        <p>استعادة الدخول برمز الاستعادة</p>
        <input
          placeholder="رمز الاستعادة: XXXXX-XXXXX-XXXXX-XXXXX"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoFocus
          autoCapitalize="characters"
          autoCorrect="off"
          autoComplete="one-time-code"
          spellCheck={false}
          dir="ltr"
        />
        <PasswordInput value={password} onChange={setPassword} placeholder="كلمة المرور الجديدة" show={show} />
        <PasswordInput value={confirm} onChange={setConfirm} placeholder="أعد كتابة كلمة المرور الجديدة" show={show} />
        <label className="show-pass">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
          إظهار كلمة المرور
        </label>
        <button className="btn primary" disabled={busy || !code || !password || !confirm}>
          {busy ? "…" : "تعيين كلمة المرور"}
        </button>
        {error && <div className="err">{error}</div>}
        <a className="small-link" href="/login">رجوع إلى الدخول</a>
      </form>
    </main>
  );
}
