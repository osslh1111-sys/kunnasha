import { NextResponse } from "next/server";
import { db, listCategories } from "@/lib/db";
import { FALLBACK_KEY } from "@/lib/categories";
import { cleanLabel, cleanColor } from "@/lib/validate";

export const dynamic = "force-dynamic";

const fail = (e, status = 500) =>
  NextResponse.json({ error: e?.message || String(e) }, { status });

// تعديل اسم التصنيف أو لونه
export async function PUT(request, { params }) {
  try {
    const { key } = await params;
    const body = await request.json();
    const sql = await db();
    const cats = await listCategories(sql);
    const cur = cats.find((c) => c.key === key);
    if (!cur) return fail("التصنيف غير موجود", 404);
    const label = body?.label !== undefined ? cleanLabel(body.label) : cur.label;
    if (!label) return fail("اكتب اسم التصنيف", 400);
    if (cats.some((c) => c.key !== key && c.label.trim() === label)) {
      return fail("يوجد تصنيف آخر بهذا الاسم", 400);
    }
    const color = body?.color !== undefined ? cleanColor(body.color) || cur.color : cur.color;
    const [row] = await sql`
      UPDATE categories SET label=${label}, color=${color}
      WHERE key=${key} RETURNING key, label, color, sort`;
    return NextResponse.json(row);
  } catch (e) {
    return fail(e);
  }
}

// حذف التصنيف، وتنتقل فوائده إلى «فوائد متفرقة»
export async function DELETE(request, { params }) {
  try {
    const { key } = await params;
    if (key === FALLBACK_KEY) return fail("لا يُحذف هذا التصنيف، فإليه تنتقل فوائد ما يُحذف", 400);
    const sql = await db();
    const moved = await sql`
      UPDATE fawaid SET category=${FALLBACK_KEY}, updated_at=now()
      WHERE category=${key} RETURNING id`;
    await sql`DELETE FROM categories WHERE key=${key}`;
    return NextResponse.json({ ok: true, moved: moved.length });
  } catch (e) {
    return fail(e);
  }
}
