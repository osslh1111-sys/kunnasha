import { neon } from "@neondatabase/serverless";
import { DEFAULT_CATEGORIES } from "./categories";

let _sql = null;
let _ready = null;

export function getSql() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error("لم تُضبط قاعدة البيانات (DATABASE_URL)");
  if (!_sql) _sql = neon(url);
  return _sql;
}

async function setup(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS fawaid (
      id SERIAL PRIMARY KEY,
      text TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'mutafarriqa',
      source TEXT NOT NULL DEFAULT '',
      tags TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS categories (
      key TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '#5d5a52',
      sort INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
  // تُزرع التصنيفات الأولى مرة واحدة فقط، حين يكون الجدول فارغًا
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM categories`;
  if (n === 0) {
    let i = 0;
    for (const c of DEFAULT_CATEGORIES) {
      await sql`INSERT INTO categories (key, label, color, sort)
                VALUES (${c.key}, ${c.label}, ${c.color}, ${i++})
                ON CONFLICT (key) DO NOTHING`;
    }
  }
}

// ينشئ الجداول تلقائيًا أول مرة
export async function db() {
  const sql = getSql();
  if (!_ready) {
    _ready = setup(sql).catch((e) => {
      _ready = null;
      throw e;
    });
  }
  await _ready;
  return sql;
}

export async function listCategories(sql) {
  return sql`SELECT key, label, color, sort FROM categories ORDER BY sort ASC, created_at ASC`;
}
