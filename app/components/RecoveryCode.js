"use client";
import { useState } from "react";

// يعرض رمز الاستعادة مرة واحدة مع زر نسخ وتنبيه بحفظه
export default function RecoveryCode({ code, onDone, doneLabel = "حفظتُه، تابع" }) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* بعض المتصفحات تمنع النسخ؛ يبقى الرمز ظاهرًا للنسخ اليدوي */
    }
  }

  return (
    <div className="recovery-box">
      <h2>رمز الاستعادة</h2>
      <p>احفظ هذا الرمز في مكان آمن خارج الكناشة (ملاحظات الجوال، أو ورقة). ستحتاجه إن نسيت كلمة المرور، ولن يظهر لك مرة أخرى.</p>
      <div className="code" dir="ltr">{code}</div>
      <button type="button" className="btn ghost" onClick={copy}>{copied ? "نُسخ ✓" : "نسخ الرمز"}</button>
      <label className="show-pass">
        <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} />
        حفظتُ الرمز في مكان آمن
      </label>
      <button type="button" className="btn primary" disabled={!saved} onClick={onDone}>{doneLabel}</button>
    </div>
  );
}

export function PasswordInput({ value, onChange, placeholder, show, autoComplete = "new-password", autoFocus }) {
  return (
    <input
      type={show ? "text" : "password"}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      autoFocus={autoFocus}
      autoCapitalize="none"
      autoCorrect="off"
      autoComplete={autoComplete}
      spellCheck={false}
      dir="ltr"
    />
  );
}
