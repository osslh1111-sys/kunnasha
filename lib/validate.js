import { CATEGORY_KEYS } from "./categories";

const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function cleanFaida(input) {
  const text = str(input?.text, 20000);
  if (!text) return null;
  let category = str(input?.category, 40);
  if (!CATEGORY_KEYS.includes(category)) category = "mutafarriqa";
  let tags = input?.tags;
  if (Array.isArray(tags)) tags = tags.join("، ");
  return {
    text,
    category,
    source: str(input?.source, 1000),
    tags: str(tags, 500),
    note: str(input?.note, 5000),
    created_at: typeof input?.created_at === "string" && !isNaN(Date.parse(input.created_at))
      ? input.created_at
      : null,
  };
}
