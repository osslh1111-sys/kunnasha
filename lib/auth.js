// المصادقة: كلمة المرور تُحفظ مُجزّأة (PBKDF2) في قاعدة البيانات بعد أول تغيير لها من داخل الكناشة،
// وقبل ذلك تُستعمل APP_PASSWORD من إعدادات Vercel.
// الجلسة = «إصدار» + توقيع HMAC، ويتغيّر الإصدار عند تغيير كلمة المرور فتسقط الجلسات القديمة كلها.
import { getSetting } from "./settings";

export const COOKIE_NAME = "kunnasha_session";
const enc = new TextEncoder();

// توحيد كلمة المرور قبل المقارنة: حذف المسافات في الطرفين،
// وتحويل الأرقام العربية والفارسية (١٢٣ / ۱۲۳) إلى 123،
// وحذف علامات الاتجاه الخفية التي تضيفها لوحات المفاتيح أحيانًا
export function normalizePassword(s = "") {
  return String(s)
    .normalize("NFKC")
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069\u200B-\u200D\uFEFF]/g, "")
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .trim();
}

export function envPassword() {
  return normalizePassword(process.env.APP_PASSWORD || "");
}

// وضع الطوارئ: إذا ضُبط RESET_PASSWORD=1 في Vercel قُبلت APP_PASSWORD وتُجوهلت كلمة المرور المحفوظة
export function resetMode() {
  return /^(1|true|yes|نعم)$/i.test(String(process.env.RESET_PASSWORD || "").trim());
}

const hex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function sha256(text) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

// ---------- تجزئة كلمات المرور ورموز الاستعادة ----------
const ITER = 150000;

async function pbkdf2(secret, salt, iter) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256);
}

export async function hashSecret(secret) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const bits = await pbkdf2(secret, salt, ITER);
  return `pbkdf2$${ITER}$${b64(salt)}$${b64(bits)}`;
}

export async function verifySecret(secret, stored) {
  if (!stored) return false;
  const [kind, iter, salt, hash] = String(stored).split("$");
  if (kind !== "pbkdf2") return false;
  const bits = new Uint8Array(await pbkdf2(secret, unb64(salt), Number(iter)));
  const want = unb64(hash);
  if (bits.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < bits.length; i++) diff |= bits[i] ^ want[i];
  return diff === 0;
}

// هل كلمة المرور صحيحة؟ (المحفوظة في القاعدة، أو APP_PASSWORD إن لم تُحفظ بعد أو في وضع الطوارئ)
export async function checkPassword(password) {
  const p = normalizePassword(password);
  if (!p) return false;
  const stored = resetMode() ? null : await getSetting("password_hash");
  if (stored) return verifySecret(p, stored);
  const env = envPassword();
  return !!env && p === env;
}

// ---------- رمز الاستعادة ----------
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // بلا 0 O 1 I L تجنبًا للالتباس

export function newRecoveryCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
  return chars.match(/.{5}/g).join("-");
}

export function normalizeRecoveryCode(s = "") {
  return normalizePassword(s).toUpperCase().replace(/[^A-Z0-9]/g, "");
}

// ---------- الجلسة ----------
function sessionSecret() {
  return (
    process.env.SESSION_SECRET ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    envPassword()
  );
}

async function sign(ver) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(sessionSecret() + ":kunnasha-al-fawaid"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode("session:" + ver)));
}

// الإصدار الحالي للجلسات: يتغير مع كل تغيير لكلمة المرور
let _verCache = { value: null, at: 0 };
export async function currentVersion({ fresh = false } = {}) {
  if (!fresh && _verCache.value && Date.now() - _verCache.at < 10000) return _verCache.value;
  let v = resetMode() ? null : await getSetting("session_ver");
  if (!v) v = "env-" + (await sha256(envPassword() + ":v")).slice(0, 16);
  _verCache = { value: v, at: Date.now() };
  return v;
}

export function forgetVersionCache() {
  _verCache = { value: null, at: 0 };
}

export async function sessionToken() {
  const ver = await currentVersion({ fresh: true });
  return `${ver}.${await sign(ver)}`;
}

export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
};

export async function isAuthed(request) {
  const value = request.cookies.get(COOKIE_NAME)?.value || "";
  const dot = value.lastIndexOf(".");
  if (dot < 1) return false;
  const ver = value.slice(0, dot);
  const sig = value.slice(dot + 1);
  if (sig !== (await sign(ver))) return false;
  try {
    if (ver === (await currentVersion())) return true;
    // قد تكون النسخة المخزّنة قديمة (غُيّرت كلمة المرور للتو): نتحقق من القاعدة مباشرة
    return ver === (await currentVersion({ fresh: true }));
  } catch {
    return false;
  }
}
