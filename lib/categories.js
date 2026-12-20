// التصنيفات الأولى؛ تُنشأ في قاعدة البيانات أول مرة فقط، ثم تُدار من الكناشة نفسها
export const DEFAULT_CATEGORIES = [
  { key: "nahw", label: "النحو", color: "#8a3b2e" },
  { key: "sarf", label: "الصرف", color: "#9a6a1f" },
  { key: "fiqh", label: "الفقه", color: "#2f6b4f" },
  { key: "tafsir", label: "التفسير", color: "#2a5a7a" },
  { key: "maajim", label: "المعاجم والتصويب اللغوي", color: "#6a4a86" },
  { key: "mutafarriqa", label: "فوائد متفرقة", color: "#5d5a52" },
];

// التصنيف الذي تنتقل إليه فوائد أي تصنيف يُحذف، فلا يُحذف هو
export const FALLBACK_KEY = "mutafarriqa";

export const PALETTE = [
  "#8a3b2e", "#9a6a1f", "#2f6b4f", "#2a5a7a", "#6a4a86", "#5d5a52",
  "#a0522d", "#3d7a74", "#7a3d5c", "#4a5d8a", "#6b7a2f", "#8a6a4a",
];

export function categoryOf(list, key) {
  return (
    list.find((c) => c.key === key) ||
    list.find((c) => c.key === FALLBACK_KEY) ||
    { key, label: "غير مصنفة", color: "#5d5a52" }
  );
}
