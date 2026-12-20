import { NextResponse } from "next/server";
import { db, listCategories } from "@/lib/db";
import { cleanFaida, cleanLabel } from "@/lib/validate";
import { PALETTE } from "@/lib/categories";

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

// يقبل: فائدة واحدة، أو مصفوفة فوائد، أو نسخة احتياطية {categories, fawaid}
export async function POST(request) {
  try {
    const body = await request.json();
    const sql = await db();

    let items;
    if (Array.isArray(body)) items = body;
    else if (body && Array.isArray(body.fawaid)) {
      items = body.fawaid;
      // استيراد التصنيفات الناقصة من النسخة الاحتياطية
      if (Array.isArray(body.categories)) {
        const existing = await listCategories(sql);
        let sort = existing.reduce((m, c) => Math.max(m, c.sort), -1) + 1;
        for (const c of body.categories) {
          const key = typeof c?.key === "string" ? c.key.slice(0, 40) : "";
          const label = cleanLabel(c?.label);
          if (!key || !label) continue;
          if (existing.some((e) => e.key === key || e.label.trim() === label)) continue;
          const color = /^#[0-9a-fA-F]{6}$/.test(c?.color || "") ? c.color : PALETTE[sort % PALETTE.length];
          await sql`INSERT INTO categories (key, label, color, sort)
                    VALUES (${key}, ${label}, ${color}, ${sort++})
                    ON CONFLICT (key) DO NOTHING`;
        }
      }
    } else items = [body];

    const cats = await listCategories(sql);
    const list = items.map((x) => cleanFaida(x, cats)).filter(Boolean);
    if (!list.length) {
      return NextResponse.json({ error: "لا يوجد نص للفائدة" }, { status: 400 });
    }
    const inserted = [];
    for (const f of list) {
      const [row] = await sql`
        INSERT INTO fawaid (text, category, source, tags, note, created_at)
        VALUES (${f.text}, ${f.category}, ${f.source}, ${f.tags}, ${f.note},
                COALESCE(${f.created_at}::timestamptz, now()))
        RETURNING *`;
      inserted.push(row);
    }
    const single = !Array.isArray(body) && !Array.isArray(body?.fawaid);
    return NextResponse.json(single ? inserted[0] : inserted);
  } catch (e) {
    return fail(e);
  }
}
