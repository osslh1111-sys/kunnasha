import { NextResponse } from "next/server";
import { getSetting } from "@/lib/settings";
import { resetMode } from "@/lib/auth";

export const dynamic = "force-dynamic";

// حالة الحساب: هل حُفظت كلمة مرور من داخل الكناشة؟ هل يوجد رمز استعادة؟
export async function GET() {
  try {
    const [pw, rc] = await Promise.all([getSetting("password_hash"), getSetting("recovery_hash")]);
    return NextResponse.json({ custom: !!pw, hasRecovery: !!rc, resetMode: resetMode() });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
