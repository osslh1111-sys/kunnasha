"use client";
import { useEffect, useMemo, useState } from "react";
import { categoryOf, PALETTE, FALLBACK_KEY } from "@/lib/categories";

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
  const [cats, setCats] = useState([]);
  const [managing, setManaging] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [noRecovery, setNoRecovery] = useState(false);

  async function load() {
    setLoadError("");
    const [res, cres] = await Promise.all([
      fetch("/api/fawaid", { cache: "no-store" }),
      fetch("/api/categories", { cache: "no-store" }),
    ]);
    if (res.status === 401) return (window.location.href = "/login");
    const d = await res.json();
    const cd = await cres.json().catch(() => []);
    if (!res.ok) setLoadError(d.error || "تعذر التحميل");
    else setItems(d);
    if (cres.ok) setCats(cd);
    setLoading(false);
  }

  // إضافة تصنيف جديد، تُستعمل من نافذة الفائدة ومن إدارة التصنيفات
  async function addCategory(label) {
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(d.error || "تعذر إضافة التصنيف");
      return null;
    }
    setCats((xs) => [...xs, d]);
    flash(`أُضيف تصنيف «${d.label}»`);
    return d;
  }
  useEffect(() => { load(); }, []);

  // تنبيه إن لم يُنشأ رمز استعادة بعد
  useEffect(() => {
    fetch("/api/account", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        let hidden = false;
        try { hidden = localStorage.getItem("hideRecoveryNotice") === "1"; } catch {}
        if (d && !d.hasRecovery && !hidden) setNoRecovery(true);
      })
      .catch(() => {});
  }, []);

  // تحديث تلقائي عند العودة إلى التطبيق بعد مغادرته
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  async function refresh() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
    flash("حُدِّثت الكناشة");
  }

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
            <div className="top-actions">
              <button
                className={"icon-btn" + (refreshing ? " spinning" : "")}
                onClick={refresh}
                aria-label="تحديث"
                title="تحديث"
              >↻</button>
              <button className="icon-btn" onClick={() => setMenu(true)} aria-label="القائمة">⋯</button>
            </div>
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
            {cats.map((c) => (
              <button
                key={c.key}
                className={`tab ${tab === c.key ? "active" : ""}`}
                onClick={() => setTab(c.key)}
              >
                {c.label} <span className="n">{counts[c.key] || 0}</span>
              </button>
            ))}
            <button className="tab add-tab" onClick={() => setManaging(true)} aria-label="إدارة التصنيفات">
              ＋ تصنيف
            </button>
          </nav>
        </div>
      </header>

      <main className="wrap">
        {noRecovery && (
          <div className="notice">
            لحماية كناشتك إن نسيت كلمة المرور: <a href="/account">أنشئ رمز استعادة</a>.{" "}
            <button
              className="link-btn"
              onClick={() => {
                try { localStorage.setItem("hideRecoveryNotice", "1"); } catch {}
                setNoRecovery(false);
              }}
            >لاحقًا</button>
          </div>
        )}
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
              const c = categoryOf(cats, it.category);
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
          cats={cats}
          onAddCategory={addCategory}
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
              <button onClick={() => { setMenu(false); setManaging(true); }}>إدارة التصنيفات</button>
              <button onClick={() => { setMenu(false); setImporting(true); }}>استيراد فوائد (ملف JSON)</button>
              <button onClick={() => (window.location.href = "/api/export")}>تنزيل نسخة احتياطية</button>
              <button onClick={() => (window.location.href = "/account")}>كلمة المرور ورمز الاستعادة</button>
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

      {managing && (
        <CategoryManager
          cats={cats}
          counts={counts}
          onAdd={addCategory}
          onChange={setCats}
          onDeleted={(key, moved) => {
            setCats((xs) => xs.filter((c) => c.key !== key));
            if (moved) setItems((xs) => xs.map((x) => (x.category === key ? { ...x, category: FALLBACK_KEY } : x)));
            if (tab === key) setTab("all");
            flash(moved ? `حُذف التصنيف، ونُقلت ${moved} إلى «فوائد متفرقة»` : "حُذف التصنيف");
          }}
          onClose={() => setManaging(false)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </>
  );
}

function CategoryManager({ cats, counts, onAdd, onChange, onDeleted, onClose }) {
  const [newLabel, setNewLabel] = useState("");
  const [editKey, setEditKey] = useState(null);
  const [editLabel, setEditLabel] = useState("");
  const [busy, setBusy] = useState(false);

  async function add() {
    if (!newLabel.trim()) return;
    setBusy(true);
    const c = await onAdd(newLabel.trim());
    setBusy(false);
    if (c) setNewLabel("");
  }

  async function update(key, patch) {
    const res = await fetch(`/api/categories/${key}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return alert(d.error || "تعذر الحفظ");
    onChange(cats.map((c) => (c.key === key ? d : c)));
    setEditKey(null);
  }

  async function move(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= cats.length) return;
    const next = [...cats];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
    await fetch("/api/categories", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: next.map((c) => c.key) }),
    });
  }

  async function remove(c) {
    const n = counts[c.key] || 0;
    const msg = n
      ? `حذف تصنيف «${c.label}»؟\nفيه ${n} من الفوائد، وستنتقل إلى «فوائد متفرقة» ولن تُحذف.`
      : `حذف تصنيف «${c.label}»؟`;
    if (!confirm(msg)) return;
    const res = await fetch(`/api/categories/${c.key}`, { method: "DELETE" });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return alert(d.error || "تعذر الحذف");
    onDeleted(c.key, d.moved || 0);
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h2>التصنيفات</h2>

        <div className="cat-add">
          <input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder="اسم تصنيف جديد، مثل: أصول الفقه"
          />
          <button className="btn primary" onClick={add} disabled={busy || !newLabel.trim()}>إضافة</button>
        </div>

        <div className="cat-list">
          {cats.map((c, i) => (
            <div key={c.key} className="cat-row" style={{ "--c": c.color }}>
              <span className="dot" />
              {editKey === c.key ? (
                <>
                  <input
                    className="cat-edit"
                    value={editLabel}
                    autoFocus
                    onChange={(e) => setEditLabel(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && update(c.key, { label: editLabel })}
                  />
                  <button className="link-btn" onClick={() => update(c.key, { label: editLabel })}>حفظ</button>
                  <button className="link-btn" onClick={() => setEditKey(null)}>إلغاء</button>
                </>
              ) : (
                <>
                  <span className="cat-name">
                    {c.label} <span className="n">{counts[c.key] || 0}</span>
                  </span>
                  <button className="link-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label="تقديم">▲</button>
                  <button className="link-btn" onClick={() => move(i, 1)} disabled={i === cats.length - 1} aria-label="تأخير">▼</button>
                  <button className="link-btn" onClick={() => { setEditKey(c.key); setEditLabel(c.label); }}>تسمية</button>
                  {c.key !== FALLBACK_KEY && (
                    <button className="link-btn danger" onClick={() => remove(c)}>حذف</button>
                  )}
                </>
              )}
              {editKey === c.key && (
                <div className="swatches">
                  {PALETTE.map((p) => (
                    <button
                      key={p}
                      className={`swatch ${p === c.color ? "on" : ""}`}
                      style={{ background: p }}
                      onClick={() => update(c.key, { label: editLabel, color: p })}
                      aria-label="لون"
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        <p className="hint">اضغط «تسمية» لتغيير الاسم أو اللون. وإذا حذفت تصنيفًا انتقلت فوائده إلى «فوائد متفرقة».</p>
        <div className="row-btns">
          <button className="btn ghost" style={{ flex: 1 }} onClick={onClose}>تم</button>
        </div>
      </div>
    </div>
  );
}

function Editor({ initial, cats, onAddCategory, onClose, onSaved }) {
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [newCat, setNewCat] = useState("");

  async function createCat() {
    if (!newCat.trim()) return;
    const c = await onAddCategory(newCat.trim());
    if (c) {
      setF((x) => ({ ...x, category: c.key }));
      setNewCat("");
      setAdding(false);
    }
  }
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
            {cats.map((c) => (
              <button
                key={c.key}
                type="button"
                style={{ "--c": c.color }}
                className={f.category === c.key ? "on" : ""}
                onClick={() => setF({ ...f, category: c.key })}
              >{c.label}</button>
            ))}
            {adding ? (
              <span className="cat-inline">
                <input
                  value={newCat}
                  autoFocus
                  placeholder="اسم التصنيف"
                  onChange={(e) => setNewCat(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); createCat(); } }}
                />
                <button type="button" className="on-add" onClick={createCat}>إضافة</button>
              </span>
            ) : (
              <button type="button" className="new-cat" onClick={() => setAdding(true)}>＋ تصنيف جديد</button>
            )}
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
      if (!Array.isArray(data) && !Array.isArray(data?.fawaid)) data = [data];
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
