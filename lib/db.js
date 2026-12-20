import { neon } from "@neondatabase/serverless";

let _sql = null;
let _ready = null;

export function getSql() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error("لم تُضبط قاعدة البيانات (DATABASE_URL)");
  if (!_sql) _sql = neon(url);
  return _sql;
}

// ينشئ الجدول تلقائيًا أول مرة
export async function db() {
  const sql = getSql();
  if (!_ready) {
    _ready = sql`
      CREATE TABLE IF NOT EXISTS fawaid (
        id SERIAL PRIMARY KEY,
        text TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'mutafarriqa',
        source TEXT NOT NULL DEFAULT '',
        tags TEXT NOT NULL DEFAULT '',
        note TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`.catch((e) => {
      _ready = null;
      throw e;
    });
  }
  await _ready;
  return sql;
}
