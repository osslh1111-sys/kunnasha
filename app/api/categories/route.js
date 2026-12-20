import { NextResponse } from "next/server";
import { db, listCategories } from "@/lib/db";
import { PALETTE } from "@/lib/categories";
import { cleanLabel, cleanColor } from "@/lib/validate";

export const dynamic = "force-dynamic";

const fail = (e, status = 500) =>
  NextResponse.json({ error: e?.message || String(e) }, { status });

export async function GET() {
  try {
    return NextResponse.json(await listCategories(await db()));
  } catch (e) {
    return fail(e);
  }
}

// إضافة تصنيف جديد
export async function POST(request) {
  try {
    const body = await request.json();
    const label = cleanLabel(body?.label);
    if (!label) return fail("اكتب اسم التصنيف", 400);
    const sql = await db();
    const cats = await listCategories(sql);
    if (cats.some((c) => c.label.trim() === label)) return fail("هذا التصنيف موجود", 400);
    const color = cleanColor(body?.color) || PALETTE[cats.length % PALETTE.length];
    const key = "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const sort = cats.reduce((m, c) => Math.max(m, c.sort), -1) + 1;
    const [row] = await sql`
      INSERT INTO categories (key, label, color, sort)
      VALUES (${key}, ${label}, ${color}, ${sort})
      RETURNING key, label, color, sort`;
    return NextResponse.json(row);
  } catch (e) {
    return fail(e);
  }
}

// إعادة الترتيب: يستقبل مصفوفة المفاتيح بالترتيب الجديد
export async function PUT(request) {
  try {
    const { order } = await request.json();
    if (!Array.isArray(order)) return fail("ترتيب غير صالح", 400);
    const sql = await db();
    let i = 0;
    for (const key of order) {
      await sql`UPDATE categories SET sort=${i++} WHERE key=${String(key)}`;
    }
    return NextResponse.json(await listCategories(sql));
  } catch (e) {
    return fail(e);
  }
}
