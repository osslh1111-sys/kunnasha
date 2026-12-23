import { checkPassword, hashSecret, newRecoveryCode } from "@/lib/auth";
import { setSettings } from "@/lib/settings";
import { fail, slow } from "@/lib/account";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// إنشاء رمز استعادة جديد (يُبطل القديم): يتطلب كلمة المرور الحالية
export async function POST(request) {
  try {
    const { current } = await request.json().catch(() => ({}));
    if (!(await checkPassword(current))) {
      await slow();
      return fail("كلمة المرور الحالية غير صحيحة", 401);
    }
    const code = newRecoveryCode();
    await setSettings({ recovery_hash: await hashSecret(code.replace(/-/g, "")) });
    return NextResponse.json({ ok: true, recoveryCode: code });
  } catch (e) {
    return fail(e.message || "خطأ في الخادم", 500);
  }
}
