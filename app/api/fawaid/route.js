import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cleanFaida } from "@/lib/validate";

export const dynamic = "force-dynamic";

const fail = (e) =>
  NextResponse.json({ error: e?.message || "خطأ في الخادم" }, { status: 500 });

export async function GET() {
  try {
    const sql = await db();
    const rows = await sql`SELECT * FROM fawaid ORDER BY created_at DESC, id DESC`;
    return NextResponse.json(rows);
  } catch (e) {
    return fail(e);
  }
}

// يقبل فائدة واحدة أو مصفوفة فوائد (للاستيراد)
export async function POST(request) {
  try {
    const body = await request.json();
    const list = (Array.isArray(body) ? body : [body]).map(cleanFaida).filter(Boolean);
    if (!list.length) {
      return NextResponse.json({ error: "لا يوجد نص للفائدة" }, { status: 400 });
    }
    const sql = await db();
    const inserted = [];
    for (const f of list) {
      const [row] = await sql`
        INSERT INTO fawaid (text, category, source, tags, note, created_at)
        VALUES (${f.text}, ${f.category}, ${f.source}, ${f.tags}, ${f.note},
                COALESCE(${f.created_at}::timestamptz, now()))
        RETURNING *`;
      inserted.push(row);
    }
    return NextResponse.json(Array.isArray(body) ? inserted : inserted[0]);
  } catch (e) {
    return fail(e);
  }
}
