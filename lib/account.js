import { NextResponse } from "next/server";
import { COOKIE_NAME, COOKIE_OPTIONS, hashSecret, newRecoveryCode, normalizePassword, sessionToken, forgetVersionCache } from "./auth";
import { setSettings } from "./settings";

export const MIN_LEN = 6;

export function validateNew(pw, confirm) {
  const p = normalizePassword(pw);
  if (p.length < MIN_LEN) return `كلمة المرور الجديدة قصيرة؛ اجعلها ${MIN_LEN} أحرف أو أرقام فأكثر`;
  if (confirm !== undefined && p !== normalizePassword(confirm)) return "كلمتا المرور الجديدتان غير متطابقتين";
  return null;
}

// يحفظ كلمة مرور جديدة، ويبدّل إصدار الجلسة (فتخرج الأجهزة الأخرى)، ويعيد رمز استعادة جديدًا إن طُلب
export async function savePassword(pw, { withRecovery = false } = {}) {
  const updates = {
    password_hash: await hashSecret(normalizePassword(pw)),
    session_ver: crypto.randomUUID().replace(/-/g, "").slice(0, 16),
  };
  let code = null;
  if (withRecovery) {
    code = newRecoveryCode();
    updates.recovery_hash = await hashSecret(code.replace(/-/g, ""));
  }
  await setSettings(updates);
  forgetVersionCache();
  return code;
}

export async function withSession(body) {
  const res = NextResponse.json(body);
  res.cookies.set(COOKIE_NAME, await sessionToken(), COOKIE_OPTIONS);
  return res;
}

export const fail = (msg, status = 400) => NextResponse.json({ error: msg }, { status });
export const slow = () => new Promise((r) => setTimeout(r, 900));
