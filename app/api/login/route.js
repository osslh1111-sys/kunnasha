import { checkPassword, envPassword } from "@/lib/auth";
import { getSetting } from "@/lib/settings";
import { fail, slow, withSession } from "@/lib/account";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const { password } = await request.json().catch(() => ({}));
    if (!envPassword() && !(await getSetting("password_hash"))) {
      return fail("لم تُضبط كلمة المرور في Vercel (APP_PASSWORD)", 500);
    }
    if (!(await checkPassword(password))) {
      await slow();
      return fail("كلمة المرور غير صحيحة", 401);
    }
    return withSession({ ok: true });
  } catch (e) {
    return fail(e.message || "خطأ في الخادم", 500);
  }
}
