import { FALLBACK_KEY } from "./categories";

const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// يقبل التصنيف بمفتاحه أو باسمه الظاهر (مفيد في ملفات الاستيراد)
export function resolveCategory(value, cats) {
  const v = str(value, 200);
  if (!v) return FALLBACK_KEY;
  const byKey = cats.find((c) => c.key === v);
  if (byKey) return byKey.key;
  const byLabel = cats.find((c) => c.label.trim() === v);
  if (byLabel) return byLabel.key;
  return FALLBACK_KEY;
}

export function cleanFaida(input, cats) {
  const text = str(input?.text, 20000);
  if (!text) return null;
  let tags = input?.tags;
  if (Array.isArray(tags)) tags = tags.join("، ");
  return {
    text,
    category: resolveCategory(input?.category, cats),
    source: str(input?.source, 1000),
    tags: str(tags, 500),
    note: str(input?.note, 5000),
    created_at:
      typeof input?.created_at === "string" && !isNaN(Date.parse(input.created_at))
        ? input.created_at
        : null,
  };
}

export function cleanLabel(v) {
  return str(v, 80);
}

export function cleanColor(v) {
  const c = str(v, 20);
  return /^#[0-9a-fA-F]{6}$/.test(c) ? c : null;
}
