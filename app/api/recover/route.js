import { normalizeRecoveryCode, verifySecret } from "@/lib/auth";
import { getSetting } from "@/lib/settings";
import { fail, savePassword, slow, validateNew, withSession } from "@/lib/account";

export const dynamic = "force-dynamic";

// استعادة الدخول برمز الاستعادة: يعيّن كلمة مرور جديدة ويُصدر رمز استعادة جديدًا (القديم لا يصلح بعدها)
export async function POST(request) {
  try {
    const { code, password, confirm } = await request.json().catch(() => ({}));
    const stored = await getSetting("recovery_hash");
    if (!stored) {
      await slow();
      return fail("لم يُنشأ رمز استعادة لهذه الكناشة بعد. راجع طريقة الطوارئ في دليل الكناشة.", 400);
    }
    if (!(await verifySecret(normalizeRecoveryCode(code), stored))) {
      await slow();
      return fail("رمز الاستعادة غير صحيح", 401);
    }
    const bad = validateNew(password, confirm);
    if (bad) return fail(bad);
    const newCode = await savePassword(password, { withRecovery: true });
    return withSession({ ok: true, recoveryCode: newCode });
  } catch (e) {
    return fail(e.message || "خطأ في الخادم", 500);
  }
}
