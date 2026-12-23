// إعدادات الكناشة (كلمة المرور المجزّأة، رمز الاستعادة، إصدار الجلسة) في جدول settings
import { neon } from "@neondatabase/serverless";

let _sql = null;
let _ready = null;

function sql() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) return null;
  if (!_sql) _sql = neon(url);
  return _sql;
}

async function ensure(s) {
  if (!_ready) {
    _ready = s`CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`.catch((e) => {
      _ready = null;
      throw e;
    });
  }
  await _ready;
}

export async function getSetting(key) {
  const s = sql();
  if (!s) return null;
  try {
    const rows = await s`SELECT value FROM settings WHERE key = ${key}`;
    return rows[0]?.value ?? null;
  } catch (e) {
    // الجدول لم يُنشأ بعد (قبل أول تغيير لكلمة المرور)
    if (/does not exist|not exist/i.test(e?.message || "")) return null;
    throw e;
  }
}

export async function setSettings(obj) {
  const s = sql();
  if (!s) throw new Error("لم تُضبط قاعدة البيانات (DATABASE_URL)");
  await ensure(s);
  for (const [key, value] of Object.entries(obj)) {
    if (value === null) {
      await s`DELETE FROM settings WHERE key = ${key}`;
    } else {
      await s`INSERT INTO settings (key, value, updated_at) VALUES (${key}, ${value}, now())
              ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`;
    }
  }
}
