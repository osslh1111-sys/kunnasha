import { checkPassword } from "@/lib/auth";
import { getSetting } from "@/lib/settings";
import { fail, savePassword, slow, validateNew, withSession } from "@/lib/account";

export const dynamic = "force-dynamic";

// تغيير كلمة المرور: يتطلب الحالية
export async function POST(request) {
  try {
    const { current, password, confirm } = await request.json().catch(() => ({}));
    if (!(await checkPassword(current))) {
      await slow();
      return fail("كلمة المرور الحالية غير صحيحة", 401);
    }
    const bad = validateNew(password, confirm);
    if (bad) return fail(bad);
    const needCode = !(await getSetting("recovery_hash"));
    const code = await savePassword(password, { withRecovery: needCode });
    return withSession({ ok: true, recoveryCode: code });
  } catch (e) {
    return fail(e.message || "خطأ في الخادم", 500);
  }
}
