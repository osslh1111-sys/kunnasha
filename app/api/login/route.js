import { NextResponse } from "next/server";
import { COOKIE_NAME, sessionToken } from "@/lib/auth";

export async function POST(request) {
  const { password } = await request.json().catch(() => ({}));
  if (!process.env.APP_PASSWORD) {
    return NextResponse.json(
      { error: "لم تُضبط كلمة المرور في Vercel (APP_PASSWORD)" },
      { status: 500 }
    );
  }
  if (password !== process.env.APP_PASSWORD) {
    await new Promise((r) => setTimeout(r, 800));
    return NextResponse.json({ error: "كلمة المرور غير صحيحة" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, await sessionToken(), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
