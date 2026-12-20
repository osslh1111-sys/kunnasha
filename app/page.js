"use client";
import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, categoryOf } from "@/lib/categories";

// تطبيع عربي للبحث: حذف التشكيل والتطويل وتوحيد الألف والياء والتاء المربوطة
function normalize(s = "") {
  return s
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .toLowerCase();
}

const EMPTY = { text: "", category: "", source: "", tags: "", note: "" };

// تمييز العدد على قواعد العربية
function countLabel(n) {
  if (n === 0) return "لا فوائد بعد";
  if (n === 1) return "فائدة واحدة";
  if (n === 2) return "فائدتان";
  const m = n % 100;
  if (m >= 3 && m <= 10) return `${n} فوائد`;
  return `${n} فائدة`;
}

function formatDate(d) {
  try {
    return new Date(d).toLocaleDateString("ar-SA-u-ca-gregory", {
      year: "numeric", month: "long", day: "numeric",
    });
  } catch {
    return "";
  }
}

export default function Home() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState(null); // null | {..fields, id?}
  const [menu, setMenu] = useState(false);
  const [importing, setImporting] = useState(false);
  const [toast, setToast] = useState("");

  async function load() {
    setLoadError("");
    const res = await fetch("/api/fawaid", { cache: "no-store" });
    if (res.status === 401) return (window.location.href = "/login");
    const d = await res.json();
    if (!res.ok) setLoadError(d.error || "تعذر التحميل");
    else setItems(d);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  function flash(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  }

  const counts = useMemo(() => {
    const c = { all: items.length };
    for (const it of items) c[it.category] = (c[it.category] || 0) + 1;
    return c;
  }, [items]);

  const shown = useMemo(() => {
    const nq = normalize(q.trim());
    return items.filter((it) => {
      if (tab !== "all" && it.category !== tab) return false;
      if (!nq) return true;
      return normalize(`${it.text} ${it.source} ${it.tags} ${it.note}`).includes(nq);
    });
  }, [items, tab, q]);

  async function remove(it) {
    if (!confirm("حذف هذه الفائدة نهائيًا؟")) return;
    const res = await fetch(`/api/fawaid/${it.id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((xs) => xs.filter((x) => x.id !== it.id));
      flash("حُذفت الفائدة");
    }
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <>
      <header className="top">
        <div className="top-inner">
          <div className="title-row">
            <div className="brand">
              <h1>كناشة الفوائد</h1>
              <span className="count">{countLabel(items.length)}</span>
            </div>
            <button className="icon-btn" onClick={() => setMenu(true)} aria-label="القائمة">⋯</button>
          </div>
          <input
            className="search"
            type="search"
            placeholder="ابحث في الفوائد والمصادر…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <nav className="tabs">
            <button className={`tab ${tab === "all" ? "active" : ""}`} onClick={() => setTab("all")}>
              الكل <span className="n">{counts.all || 0}</span>
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                className={`tab ${tab === c.key ? "active" : ""}`}
                onClick={() => setTab(c.key)}
              >
                {c.label} <span className="n">{counts[c.key] || 0}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="wrap">
        {loading ? (
          <div className="empty">…</div>
        ) : loadError ? (
          <div className="empty"><div className="err">{loadError}</div></div>
        ) : shown.length === 0 ? (
          <div className="empty">
            <div className="big">{items.length ? "لا نتائج" : "الكناشة فارغة"}</div>
            {items.length ? "جرّب كلمة أخرى أو تصنيفًا آخر" : "اضغط ＋ لتقييد أول فائدة"}
          </div>
        ) : (
          <div className="list">
            {shown.map((it) => {
              const c = categoryOf(it.category);
              const tags = (it.tags || "").split(/[،,]/).map((t) => t.trim()).filter(Boolean);
              return (
                <article key={it.id} className="card" style={{ "--cat": c.color }}>
                  <div className="cat">{c.label}</div>
                  <div className="text">{it.text}</div>
                  {it.source && <div className="source">{it.source}</div>}
                  {it.note && <div className="note">{it.note}</div>}
                  {tags.length > 0 && (
                    <div className="tags">{tags.map((t) => <span key={t}>{t}</span>)}</div>
                  )}
                  <div className="foot">
                    <span className="date">{formatDate(it.created_at)}</span>
                    <div className="actions">
                      <button
                        className="link-btn"
                        onClick={() => {
                          navigator.clipboard?.writeText(it.text + (it.source ? `\n(${it.source})` : ""));
                          flash("نُسخت الفائدة");
                        }}
                      >نسخ</button>
                      <button className="link-btn" onClick={() => setEditing({ ...it })}>تعديل</button>
                      <button className="link-btn danger" onClick={() => remove(it)}>حذف</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <button
        className="fab"
        aria-label="إضافة فائدة"
        onClick={() => setEditing({ ...EMPTY, category: tab === "all" ? "" : tab })}
      >＋</button>

      {editing && (
        <Editor
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={(row, isNew) => {
            setItems((xs) => (isNew ? [row, ...xs] : xs.map((x) => (x.id === row.id ? row : x))));
            setEditing(null);
            flash(isNew ? "قُيّدت الفائدة" : "حُفظ التعديل");
          }}
        />
      )}

      {menu && (
        <div className="overlay" onClick={() => setMenu(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h2>القائمة</h2>
            <div className="menu">
              <button onClick={() => { setMenu(false); setImporting(true); }}>استيراد فوائد (ملف JSON)</button>
              <button onClick={() => (window.location.href = "/api/export")}>تنزيل نسخة احتياطية</button>
              <button onClick={logout}>تسجيل الخروج</button>
            </div>
          </div>
        </div>
      )}

      {importing && (
        <Importer
          onClose={() => setImporting(false)}
          onDone={(n) => { setImporting(false); load(); flash(`استُوردت ${n} فائدة`); }}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </>
  );
}

function Editor({ initial, onClose, onSaved }) {
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isNew = !initial.id;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function save() {
    if (!f.text.trim()) return setError("اكتب نص الفائدة");
    if (!f.category) return setError("اختر التصنيف");
    setBusy(true);
    setError("");
    const res = await fetch(isNew ? "/api/fawaid" : `/api/fawaid/${f.id}`, {
      method: isNew ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(f),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(d.error || "تعذر الحفظ");
    onSaved(d, isNew);
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h2>{isNew ? "فائدة جديدة" : "تعديل الفائدة"}</h2>
        <div className="field">
          <label>نص الفائدة</label>
          <textarea className="main" value={f.text} onChange={set("text")} autoFocus={isNew} />
        </div>
        <div className="field">
          <label>التصنيف</label>
          <div className="cat-pick">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                style={{ "--c": c.color }}
                className={f.category === c.key ? "on" : ""}
                onClick={() => setF({ ...f, category: c.key })}
              >{c.label}</button>
            ))}
          </div>
        </div>
        <div className="field">
          <label>المصدر (الكتاب، الجزء والصفحة)</label>
          <input value={f.source} onChange={set("source")} placeholder="مثال: مغني اللبيب ١/١٢٣" />
        </div>
        <div className="field">
          <label>وسوم (افصل بينها بفاصلة)</label>
          <input value={f.tags} onChange={set("tags")} placeholder="مثال: الحال، شواهد شعرية" />
        </div>
        <div className="field">
          <label>تعليقي</label>
          <textarea value={f.note} onChange={set("note")} rows={3} />
        </div>
        {error && <div className="err">{error}</div>}
        <div className="row-btns">
          <button className="btn primary" onClick={save} disabled={busy}>{busy ? "…" : "حفظ"}</button>
          <button className="btn ghost" onClick={onClose}>إلغاء</button>
        </div>
      </div>
    </div>
  );
}

function Importer({ onClose, onDone }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function readFile(e) {
    const file = e.target.files?.[0];
    if (file) setText(await file.text());
  }

  async function run() {
    setError("");
    let data;
    try {
      data = JSON.parse(text);
      if (!Array.isArray(data)) data = [data];
    } catch {
      return setError("الملف ليس بصيغة JSON صحيحة");
    }
    setBusy(true);
    const res = await fetch("/api/fawaid", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(d.error || "تعذر الاستيراد");
    onDone(Array.isArray(d) ? d.length : 1);
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h2>استيراد فوائد</h2>
        <p className="hint">اختر الملف الذي أرسله لك Claude بعد تصنيف فوائدك، أو الصق محتواه هنا.</p>
        <div className="field">
          <input type="file" accept=".json,application/json" onChange={readFile} />
        </div>
        <div className="field">
          <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} dir="ltr" />
        </div>
        {error && <div className="err">{error}</div>}
        <div className="row-btns">
          <button className="btn primary" onClick={run} disabled={busy || !text.trim()}>
            {busy ? "…" : "استيراد"}
          </button>
          <button className="btn ghost" onClick={onClose}>إلغاء</button>
        </div>
      </div>
    </div>
  );
}
