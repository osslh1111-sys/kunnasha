// رمز الجلسة = HMAC لكلمة المرور، فيتغير تلقائيًا إذا غيّرت كلمة المرور
export const COOKIE_NAME = "kunnasha_session";

export async function sessionToken() {
  const password = process.env.APP_PASSWORD || "";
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
  if (!process.env.APP_PASSWORD) return false;
  const value = request.cookies.get(COOKIE_NAME)?.value;
  if (!value) return false;
  return value === (await sessionToken());
}
