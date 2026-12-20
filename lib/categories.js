export const CATEGORIES = [
  { key: "nahw", label: "النحو", color: "#8a3b2e" },
  { key: "sarf", label: "الصرف", color: "#9a6a1f" },
  { key: "fiqh", label: "الفقه", color: "#2f6b4f" },
  { key: "tafsir", label: "التفسير", color: "#2a5a7a" },
  { key: "maajim", label: "المعاجم والتصويب اللغوي", color: "#6a4a86" },
  { key: "mutafarriqa", label: "فوائد متفرقة", color: "#5d5a52" },
];

export const CATEGORY_KEYS = CATEGORIES.map((c) => c.key);

export function categoryOf(key) {
  return CATEGORIES.find((c) => c.key === key) || CATEGORIES[CATEGORIES.length - 1];
}
