// رمز الجلسة = HMAC لكلمة المرور، فيتغير تلقائيًا إذا غيّرت كلمة المرور
export const COOKIE_NAME = "kunnasha_session";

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

export function appPassword() {
  return normalizePassword(process.env.APP_PASSWORD || "");
}

export async function sessionToken() {
  const password = appPassword();
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password + ":kunnasha-al-fawaid"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode("session-v1"));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function isAuthed(request) {
  if (!appPassword()) return false;
  const value = request.cookies.get(COOKIE_NAME)?.value;
  if (!value) return false;
  return value === (await sessionToken());
}
