import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// نسخة احتياطية كاملة بصيغة JSON (تصلح للاستيراد مرة أخرى)
export async function GET() {
  const sql = await db();
  const rows = await sql`
    SELECT text, category, source, tags, note, created_at
    FROM fawaid ORDER BY created_at ASC, id ASC`;
  const date = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(rows, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="kunnasha-${date}.json"`,
    },
  });
}
