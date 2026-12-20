import { NextResponse } from "next/server";
import { db, listCategories } from "@/lib/db";
import { cleanFaida } from "@/lib/validate";

export const dynamic = "force-dynamic";

const fail = (e) =>
  NextResponse.json({ error: e?.message || "خطأ في الخادم" }, { status: 500 });

export async function PUT(request, { params }) {
  try {
    const id = Number((await params).id);
    const body = await request.json();
    const sql = await db();
    const f = cleanFaida(body, await listCategories(sql));
    if (!f) return NextResponse.json({ error: "لا يوجد نص للفائدة" }, { status: 400 });
    const [row] = await sql`
      UPDATE fawaid SET text=${f.text}, category=${f.category}, source=${f.source},
        tags=${f.tags}, note=${f.note}, updated_at=now()
      WHERE id=${id} RETURNING *`;
    if (!row) return NextResponse.json({ error: "غير موجودة" }, { status: 404 });
    return NextResponse.json(row);
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(request, { params }) {
  try {
    const id = Number((await params).id);
    const sql = await db();
    await sql`DELETE FROM fawaid WHERE id=${id}`;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
