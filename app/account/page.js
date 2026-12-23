"use client";
import { useEffect, useState } from "react";
import RecoveryCode, { PasswordInput } from "../components/RecoveryCode";

export default function Account() {
  const [status, setStatus] = useState(null);
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState("");
  const [code, setCode] = useState("");

  async function loadStatus() {
    const res = await fetch("/api/account", { cache: "no-store" });
    if (res.status === 401) return (window.location.href = "/login");
    setStatus(await res.json().catch(() => ({})));
  }
  useEffect(() => { loadStatus(); }, []);

  async function post(url, body, what) {
    setBusy(what);
    setError("");
    setMsg("");
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) {
      setError(d.error || "تعذر الحفظ");
      return null;
    }
    return d;
  }

  async function changePassword(e) {
    e.preventDefault();
    const d = await post("/api/account/password", { current, password, confirm }, "pw");
    if (!d) return;
    setCurrent(""); setPassword(""); setConfirm("");
    setMsg("غُيّرت كلمة المرور. خرجت الأجهزة الأخرى، فادخل فيها بكلمة المرور الجديدة.");
    if (d.recoveryCode) setCode(d.recoveryCode);
    loadStatus();
  }

  async function newRecovery() {
    if (!current) return setError("اكتب كلمة المرور الحالية أولًا");
    if (status?.hasRecovery && !confirm_("سيُلغى رمز الاستعادة القديم ويُنشأ رمز جديد. أتابع؟")) return;
    const d = await post("/api/account/recovery", { current }, "rc");
    if (!d) return;
    setCurrent("");
    setCode(d.recoveryCode);
    loadStatus();
  }

  if (code) {
    return (
      <main className="login">
        <div className="login-card">
          <h1>كناشة الفوائد</h1>
          {msg && <p className="ok">{msg}</p>}
          <RecoveryCode code={code} onDone={() => setCode("")} />
        </div>
      </main>
    );
  }

  return (
    <main className="login">
      <div className="login-card">
        <a className="small-link back" href="/">→ رجوع إلى الكناشة</a>
        <h1>كلمة المرور</h1>

        {status && !status.hasRecovery && (
          <div className="notice">
            لم تُنشئ رمز استعادة بعد. أنشئه الآن لتستعيد الدخول إن نسيت كلمة المرور.
          </div>
        )}
        {status?.resetMode && (
          <div className="notice">
            وضع الطوارئ مفعّل (RESET_PASSWORD في Vercel): كلمة المرور الآن هي APP_PASSWORD. غيّر كلمة المرور هنا، ثم احذف RESET_PASSWORD من Vercel.
          </div>
        )}

        <form onSubmit={changePassword}>
          <h2>تغيير كلمة المرور</h2>
          <PasswordInput value={current} onChange={setCurrent} placeholder="كلمة المرور الحالية" show={show} autoComplete="current-password" />
          <PasswordInput value={password} onChange={setPassword} placeholder="كلمة المرور الجديدة (6 أحرف فأكثر)" show={show} />
          <PasswordInput value={confirm} onChange={setConfirm} placeholder="أعد كتابة كلمة المرور الجديدة" show={show} />
          <label className="show-pass">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
            إظهار كلمات المرور
          </label>
          <button className="btn primary" disabled={!!busy || !current || !password || !confirm}>
            {busy === "pw" ? "…" : "حفظ كلمة المرور الجديدة"}
          </button>
        </form>

        <div className="section">
          <h2>رمز الاستعادة</h2>
          <p className="hint">
            {status?.hasRecovery
              ? "لديك رمز استعادة محفوظ. إن أضعته فأنشئ رمزًا جديدًا (يُلغى القديم). يتطلب كتابة كلمة المرور الحالية في الخانة الأولى أعلاه."
              : "يتطلب كتابة كلمة المرور الحالية في الخانة الأولى أعلاه."}
          </p>
          <button type="button" className="btn ghost wide" disabled={!!busy} onClick={newRecovery}>
            {busy === "rc" ? "…" : status?.hasRecovery ? "إنشاء رمز استعادة جديد" : "إنشاء رمز استعادة"}
          </button>
        </div>

        {error && <div className="err">{error}</div>}
        {msg && <div className="ok">{msg}</div>}
      </div>
    </main>
  );
}

function confirm_(text) {
  return typeof window !== "undefined" ? window.confirm(text) : true;
}
