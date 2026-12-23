import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, naira, type ApiError } from "../api";
import type { Category, Product, Settings } from "../types";
import { Logo } from "../Logo";
import { Modal } from "../Modal";
import { parseNaira } from "../price";
import { THUMB_WIDTH, small } from "../img";
import { CloseIcon } from "../icons";
import "./admin.css";

type Tab = "products" | "categories" | "settings";

/**
 * Shrinks a photo in the browser before upload, as WebP, to keep storage small and pages fast.
 * `max` limits the longest side; `width` (for the card-size copy) limits the width only.
 */
async function shrink(file: File, { max = 1600, width }: { max?: number; width?: number } = {}): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, width ? width / bmp.width : max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.86));
    return blob && blob.type === "image/webp" ? blob : file;
  } catch {
    return file;
  }
}

async function uploadPhoto(file: File) {
  const blob = await shrink(file);
  if (blob.type !== "image/webp") return (await api.upload(blob, file.name)).url;
  // A card-size copy goes up with it (shown in the shop grid, cart and these lists).
  const thumb = await shrink(file, { width: THUMB_WIDTH });
  return (await api.upload(blob, "photo.webp", thumb.type === "image/webp" ? thumb : undefined)).url;
}

const PHOTO_TYPES = "image/jpeg,image/png,image/webp";

/**
 * Save and error messages. Both live regions stay on the page so screen readers announce
 * a message the moment it appears: errors interrupt (alert), confirmations wait their turn (status).
 */
function Notice({ ok, err, onDismiss }: { ok?: string; err?: string; onDismiss?: () => void }) {
  return (
    <>
      <div role="alert" className="notice-slot">
        {err && <p className="err"><span>{err}</span>{onDismiss && <button type="button" className="link small" onClick={onDismiss}>Dismiss</button>}</p>}
      </div>
      <div role="status" className="notice-slot">{ok && <p className="ok">{ok}</p>}</div>
    </>
  );
}

/** A button that opens the photo picker. The file input stays focusable (visually hidden, not `hidden`), so it works from the keyboard. */
function PhotoButton({ label, onPick }: { label: string; onPick: (file: File) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <label className={`btn btn--outline btn--sm photo-btn${busy ? " is-busy" : ""}`}>
      {busy ? "Uploading…" : label}
      <input type="file" className="sr-only" accept={PHOTO_TYPES} disabled={busy} onChange={async (e) => {
        const file = e.target.files?.[0];
        e.target.value = ""; // lets the owner pick the same file again after an error
        if (!file) return;
        setBusy(true);
        try { await onPick(file); } finally { setBusy(false); }
      }} />
    </label>
  );
}

export default function Admin() {
  const [me, setMe] = useState<{ email: string; mode: string } | null>(null);
  const [authErr, setAuthErr] = useState<ApiError | null>(null);
  const [tab, setTab] = useState<Tab>("products");
  // Set by the Settings tab while it has edits that aren't saved yet.
  const unsaved = useRef(false);
  const markUnsaved = useCallback((v: boolean) => { unsaved.current = v; }, []);
  const go = (t: Tab) => {
    if (t === tab) return;
    if (unsaved.current && !confirm("Your settings changes aren’t saved yet. Leave without saving?")) return;
    unsaved.current = false;
    setTab(t);
  };

  const check = () => api.me().then((r) => { setMe(r); setAuthErr(null); }).catch((e) => setAuthErr(e));
  useEffect(() => {
    document.title = "Shop admin · Iyanunioluwa";
    check();
  }, []);

  if (authErr?.login === "password") return <Login onDone={check} />;
  if (authErr) return (
    <div className="state"><Logo /><p><b>Admin login needed.</b><br />{authErr.message}</p><a className="btn btn--primary" href="/admin">Try again</a></div>
  );
  if (me === null) return <div className="state"><span className="spinner" role="status" aria-label="Loading" /></div>;

  const signOut = async () => {
    if (me.mode === "access") { location.href = "/cdn-cgi/access/logout"; return; }
    await api.logout().catch(() => {});
    location.reload();
  };

  return (
    <div className="adm">
      <div className="adm__bar">
        <div className="wrap">
          <Logo light size={38} />
          <div className="adm__who">
            <span>{me.email}</span>
            <a href="/" target="_blank" rel="noopener">View shop ↗</a>
            <button className="link adm__signout" onClick={signOut}>Sign out</button>
          </div>
        </div>
      </div>
      <main className="wrap">
        <h1 className="sr-only">Shop admin</h1>
        <nav className="adm__tabs" aria-label="Admin sections">
          {(["products", "categories", "settings"] as Tab[]).map((t) => (
            <button key={t} type="button" aria-current={tab === t ? "page" : undefined} className={tab === t ? "is-on" : ""} onClick={() => go(t)}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </nav>
        <div className="adm__panel">
          {tab === "products" && <Products />}
          {tab === "categories" && <Categories />}
          {tab === "settings" && <SettingsTab onUnsaved={markUnsaved} />}
        </div>
      </main>
    </div>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try { await api.login(pw); onDone(); } catch (x) { setErr((x as Error).message); setBusy(false); }
  };
  return (
    <div className="adm state">
      <form className="login" onSubmit={submit}>
        <Logo />
        <h1>Shop admin</h1>
        <label className="f">Password
          <input type="password" autoComplete="current-password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} />
        </label>
        <div className="login__actions">
          <Notice err={err} />
          <button className="btn btn--primary block" disabled={busy || !pw}>{busy ? "Signing in…" : "Sign in"}</button>
        </div>
        <a className="muted small" href="/">← Back to the shop</a>
      </form>
    </div>
  );
}

/* ---------------- products ---------------- */

type PriceState = { kind: "idle" | "saving" | "saved" | "error"; text: string };

/**
 * The quick price box on each product row. Saves on Enter or when the owner taps away,
 * says exactly what was saved, and refuses input that isn't a whole-naira price instead of guessing.
 */
function PriceCell({ p, onSaved }: { p: Product; onSaved: (p: Product) => void }) {
  const shown = p.price == null ? "" : String(p.price);
  const [value, setValue] = useState(shown);
  const [state, setState] = useState<PriceState>({ kind: "idle", text: "" });
  const saving = useRef(false);
  const msgId = `price-msg-${p.id}`;

  useEffect(() => { setValue(shown); }, [shown]);

  const commit = async () => {
    if (saving.current) return;
    const parsed = parseNaira(value);
    if (!parsed.ok) { setState({ kind: "error", text: parsed.error }); return; }
    if (parsed.value === p.price) {
      setValue(shown);
      if (state.kind === "error") setState({ kind: "idle", text: "" });
      return;
    }
    saving.current = true;
    setState({ kind: "saving", text: "Saving…" });
    try {
      const { product } = await api.updateProduct(p.id, { ...p, price: parsed.value });
      onSaved(product);
      setState({ kind: "saved", text: product.price == null ? "Saved: shows “Ask for price”" : `Saved: ${naira(product.price)}` });
    } catch (e) {
      setState({ kind: "error", text: `Not saved. ${(e as Error).message}` });
    } finally {
      saving.current = false;
    }
  };

  return (
    <div className="price-wrap">
      <input className="price-in" inputMode="numeric" value={value} placeholder="₦ price"
        aria-label={`Price for ${p.name} in naira`} aria-invalid={state.kind === "error"} aria-describedby={msgId}
        onChange={(e) => { setValue(e.target.value); if (state.kind !== "saving") setState({ kind: "idle", text: "" }); }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") { setValue(shown); setState({ kind: "idle", text: "" }); }
        }} />
      <span id={msgId} className={`price-msg is-${state.kind}`} role="status">{state.text}</span>
    </div>
  );
}

const EMPTY: Partial<Product> = { name: "", description: "", price: null, image: "", categoryId: null, featured: false, active: true, inStock: true, sort: 0 };

function Products() {
  const [items, setItems] = useState<Product[] | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [show, setShow] = useState("all");
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [err, setErr] = useState("");

  const load = () => Promise.all([api.products(), api.categories()])
    .then(([p, c]) => { setItems(p.products); setCats(c.categories); })
    .catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const catName = useMemo(() => Object.fromEntries(cats.map((c) => [c.id, c.name])), [cats]);
  const list = useMemo(() => (items ?? []).filter((p) => {
    if (cat !== "all" && p.categoryId !== cat) return false;
    if (show === "noprice" && p.price != null) return false;
    if (show === "hidden" && p.active) return false;
    if (show === "out" && p.inStock) return false;
    return !q || p.name.toLowerCase().includes(q.toLowerCase());
  }), [items, cat, show, q]);

  const replace = (product: Product) => setItems((all) => all!.map((x) => (x.id === product.id ? product : x)));

  if (!items) return err ? <p className="err" role="alert">{err}</p> : <p className="muted" role="status">Loading products…</p>;
  const noPrice = items.filter((p) => p.price == null).length;

  return (
    <>
      <div className="adm__tools">
        <input className="grow" type="search" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
        <select className="fit" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
          <option value="all">All categories</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="fit" value={show} onChange={(e) => setShow(e.target.value)} aria-label="Filter">
          <option value="all">All ({items.length})</option>
          <option value="noprice">No price yet ({noPrice})</option>
          <option value="hidden">Hidden</option>
          <option value="out">Sold out</option>
        </select>
        <button className="btn btn--primary" onClick={() => setEditing({ ...EMPTY, categoryId: cat !== "all" ? cat : cats[0]?.id ?? null })}>+ Add product</button>
      </div>
      <Notice err={err} onDismiss={() => setErr("")} />
      <p className="muted small">Tip: type a price in the box and press Enter or tap away to save it. Leave it empty to show “Ask for price”.</p>
      <div className="rows">
        {list.map((p) => (
          <div className="row" key={p.id}>
            <img src={p.image ? small(p.image) : "/favicon.svg"} alt="" loading="lazy" />
            <div>
              <div className="row__name">{p.name}</div>
              <div className="row__cat">{p.categoryId ? catName[p.categoryId] : "No category"}</div>
            </div>
            <div className="chips">
              {!p.active && <span className="chip chip--off">Hidden</span>}
              {!p.inStock && <span className="chip chip--warn">Sold out</span>}
              {p.featured && <span className="chip">Featured</span>}
            </div>
            <PriceCell p={p} onSaved={replace} />
            <button className="btn btn--outline btn--sm" onClick={() => setEditing(p)}>Edit</button>
          </div>
        ))}
        {list.length === 0 && <p className="muted">Nothing matches.</p>}
      </div>
      {editing && (
        <ProductForm initial={editing} cats={cats} onClose={() => setEditing(null)}
          onSaved={(p, deleted) => {
            setItems((all) => {
              const rest = all!.filter((x) => x.id !== p.id);
              return deleted ? rest : all!.some((x) => x.id === p.id) ? all!.map((x) => (x.id === p.id ? p : x)) : [...all!, p];
            });
            setEditing(null);
          }} />
      )}
    </>
  );
}

function ProductForm({ initial, cats, onClose, onSaved }: {
  initial: Partial<Product>; cats: Category[]; onClose: () => void; onSaved: (p: Product, deleted?: boolean) => void;
}) {
  const [f, setF] = useState<Partial<Product>>(initial);
  const [priceText, setPriceText] = useState(initial.price == null ? "" : String(initial.price));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setF((x) => ({ ...x, [k]: v }));
  const price = parseNaira(priceText);
  const changed = JSON.stringify(f) !== JSON.stringify(initial) || priceText !== (initial.price == null ? "" : String(initial.price));
  // Backdrop, Escape, × and Cancel all come here, so a stray tap never throws edits away.
  const requestClose = () => { if (busy || !changed || confirm("Close without saving your changes?")) onClose(); };

  const pick = async (file: File) => {
    setUploading(true); setErr(""); setOk("");
    try { set("image", await uploadPhoto(file)); setOk("Photo uploaded. Press Save to keep it."); }
    catch (e) { setErr(`Photo not uploaded. ${(e as Error).message}`); }
    setUploading(false);
  };

  const save = async () => {
    if (!price.ok) { setErr(`Check the price. ${price.error}`); priceRef.current?.focus(); return; }
    setBusy(true); setErr(""); setOk("");
    try {
      const body = { ...f, price: price.value };
      const { product } = f.id ? await api.updateProduct(f.id, body) : await api.createProduct(body);
      onSaved(product);
    } catch (e) { setErr(`Not saved. ${(e as Error).message}`); setBusy(false); }
  };

  const remove = async () => {
    if (!f.id || !confirm(`Delete “${f.name}” for good? To just hide it, untick “Show on website” instead.`)) return;
    setBusy(true); setErr(""); setOk("");
    try { await api.deleteProduct(f.id); onSaved(f as Product, true); } catch (e) { setErr(`Not deleted. ${(e as Error).message}`); setBusy(false); }
  };

  return (
    <Modal onClose={requestClose} overlayClassName="sheet" className="sheet__card" labelledBy="pf-title" initialFocus={f.id ? undefined : nameRef}>
        <div className="sheet__head">
          <h2 id="pf-title" className="sheet__title">{f.id ? "Edit product" : "Add product"}</h2>
          <button className="icon-btn" onClick={requestClose} aria-label="Close"><CloseIcon /></button>
        </div>
        <div className="form-grid">
          <div className="cols">
            <div className="img-drop">
              {f.image ? <img src={f.image} alt="" /> : <span>No photo yet</span>}
            </div>
            <PhotoButton label={f.image ? "Change photo" : "Upload photo"} onPick={pick} />
            <p className="muted small flush">Best: product on a plain light background, landscape (4:3).</p>
          </div>
          <div className="cols">
            <label className="f">Name<input ref={nameRef} value={f.name ?? ""} onChange={(e) => set("name", e.target.value)} maxLength={120} /></label>
            <div className="two">
              <label className="f">Price (₦)
                <input ref={priceRef} inputMode="numeric" placeholder="Empty = Ask for price" value={priceText}
                  aria-invalid={!price.ok} aria-describedby="pf-price-msg"
                  onChange={(e) => setPriceText(e.target.value)} />
              </label>
              <label className="f">Category
                <select value={f.categoryId ?? ""} onChange={(e) => set("categoryId", e.target.value || null)}>
                  <option value="">No category</option>
                  {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
            </div>
            <p id="pf-price-msg" className={`small flush price-note${price.ok ? " muted" : " is-error"}`}>
              {!price.ok ? price.error : price.value == null ? "Shows as “Ask for price”" : `Shows as ${naira(price.value)}`}
            </p>
            <label className="f">Short description<textarea value={f.description ?? ""} onChange={(e) => set("description", e.target.value)} maxLength={1000} /></label>
            <div className="two">
              <label className="check"><input type="checkbox" checked={f.inStock ?? true} onChange={(e) => set("inStock", e.target.checked)} /> In stock</label>
              <label className="check"><input type="checkbox" checked={f.active ?? true} onChange={(e) => set("active", e.target.checked)} /> Show on website</label>
              <label className="check"><input type="checkbox" checked={f.featured ?? false} onChange={(e) => set("featured", e.target.checked)} /> Featured (shown first)</label>
              <label className="f">Order (lower shows first)<input type="number" value={f.sort ?? 0} onChange={(e) => set("sort", Number(e.target.value))} /></label>
            </div>
          </div>
        </div>
        <Notice err={err} ok={ok} />
        <div className="sheet__foot">
          {f.id ? <button className="btn btn--danger" onClick={remove} disabled={busy}>Delete</button> : <span />}
          <div className="sheet__actions">
            <button className="btn btn--outline" onClick={requestClose}>Cancel</button>
            <button className="btn btn--primary" onClick={save} disabled={busy || uploading || !f.name?.trim()}>{busy ? "Saving…" : "Save"}</button>
          </div>
        </div>
    </Modal>
  );
}

/* ---------------- categories ---------------- */

function Categories() {
  const [cats, setCats] = useState<Category[] | null>(null);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const load = () => api.categories().then((r) => setCats(r.categories)).catch((e) => setMsg({ err: e.message }));
  useEffect(() => { load(); }, []);

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setMsg({});
    try { await fn(); setMsg({ ok }); load(); } catch (e) { setMsg({ err: (e as Error).message }); }
  };

  if (!cats) return msg.err ? <p className="err" role="alert">{msg.err}</p> : <p className="muted" role="status">Loading…</p>;
  return (
    <>
      <form className="adm__tools" onSubmit={(e) => { e.preventDefault(); if (name.trim()) run(() => api.createCategory(name.trim()), "Category added").then(() => setName("")); }}>
        <input className="grow" placeholder="New category name, e.g. Fans & Cooling" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn btn--primary" disabled={!name.trim()}>+ Add category</button>
      </form>
      <Notice ok={msg.ok} err={msg.err} onDismiss={() => setMsg({})} />
      <div className="rows">
        {cats.map((c) => <CategoryRow key={c.id} c={c} run={run} />)}
      </div>
    </>
  );
}

function CategoryRow({ c, run }: { c: Category; run: (fn: () => Promise<unknown>, ok: string) => void }) {
  const [name, setName] = useState(c.name);
  const [sort, setSort] = useState(c.sort);
  const dirty = name !== c.name || sort !== c.sort;
  return (
    <div className="row row--cat">
      <div>
        <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Category name" />
        <div className="row__cat row__cat--below">{c.count === 1 ? "1 product" : `${c.count ?? 0} products`}</div>
      </div>
      <input type="number" value={sort} onChange={(e) => setSort(Number(e.target.value))} aria-label="Order" title="Order" />
      <button className="btn btn--primary btn--sm" disabled={!dirty || !name.trim()} onClick={() => run(() => api.updateCategory(c.id, name.trim(), sort), "Saved")}>Save</button>
      <button className="btn btn--danger btn--sm" disabled={(c.count ?? 0) > 0} title={(c.count ?? 0) > 0 ? "Move its products first" : "Delete"}
        onClick={() => confirm(`Delete “${c.name}”?`) && run(() => api.deleteCategory(c.id), "Deleted")}>Delete</button>
    </div>
  );
}

/* ---------------- settings ---------------- */

function SettingsTab({ onUnsaved }: { onUnsaved: (unsaved: boolean) => void }) {
  const [s, setS] = useState<Settings | null>(null);
  const [ticker, setTicker] = useState("");
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [busy, setBusy] = useState(false);
  // What was last loaded or saved, to tell whether anything on screen is unsaved.
  const [saved, setSaved] = useState("");
  const snapshot = (st: Settings, tk: string) => JSON.stringify([st, tk]);
  const loaded = (st: Settings) => {
    const tk = (st.ticker || []).join("\n");
    setS(st); setTicker(tk); setSaved(snapshot(st, tk));
  };
  const unsaved = !!s && snapshot(s, ticker) !== saved;

  useEffect(() => {
    api.settings().then((r) => loaded(r.settings)).catch((e) => setMsg({ err: e.message }));
  }, []);
  useEffect(() => {
    onUnsaved(unsaved);
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved, onUnsaved]);
  if (!s) return msg.err ? <p className="err" role="alert">{msg.err}</p> : <p className="muted" role="status">Loading…</p>;
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS({ ...s, [k]: v });

  const addPhoto = async (file: File, target: "hero" | "shop") => {
    setMsg({});
    try {
      const url = await uploadPhoto(file);
      setS((cur) => cur && (target === "hero" ? { ...cur, hero_images: [...cur.hero_images, url] } : { ...cur, shop_photo: url }));
      setMsg({ ok: "Photo uploaded. Press “Save settings” to put it on the shop." });
    } catch (e) { setMsg({ err: `Photo not uploaded. ${(e as Error).message}` }); }
  };

  const save = async () => {
    setBusy(true); setMsg({});
    try {
      const r = await api.saveSettings({ ...s, whatsapp: s.whatsapp.replace(/\D/g, ""), ticker: ticker.split("\n").map((t) => t.trim()).filter(Boolean) });
      loaded(r.settings);
      setMsg({ ok: "Saved. The shop shows the changes within a minute." });
    } catch (e) { setMsg({ err: `Not saved. ${(e as Error).message}` }); }
    setBusy(false);
  };

  return (
    <div className="settings">
      <h2 className="settings__h">Contact</h2>
      <div className="two">
        <label className="f">WhatsApp number (international, digits only)<input value={s.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="2349037853609" /></label>
        <label className="f">Phone as shown on the site<input value={s.phone_display} onChange={(e) => set("phone_display", e.target.value)} /></label>
      </div>
      <label className="f">Email (optional)<input value={s.email} onChange={(e) => set("email", e.target.value)} /></label>
      <label className="f">Shop address<textarea value={s.address} onChange={(e) => set("address", e.target.value)} /></label>
      <label className="f">Google Maps search for “Get directions”<input value={s.maps_query} onChange={(e) => set("maps_query", e.target.value)} /></label>

      <h2 className="settings__h">Homepage</h2>
      <label className="f">Big headline<input value={s.hero_title} onChange={(e) => set("hero_title", e.target.value)} /></label>
      <label className="f">Text under the headline<textarea value={s.hero_text} onChange={(e) => set("hero_text", e.target.value)} /></label>
      <label className="f">Moving banner lines (one per line)<textarea value={ticker} onChange={(e) => setTicker(e.target.value)} rows={5} /></label>

      <div className="f" role="group" aria-labelledby="set-slides">
        <span id="set-slides" className="f__label">Slideshow photos</span>
        <div className="thumbs">
          {s.hero_images.map((src, i) => (
            <figure key={src + i}>
              <img src={small(src)} alt="" />
              <button onClick={() => set("hero_images", s.hero_images.filter((_, n) => n !== i))} aria-label={`Remove slideshow photo ${i + 1}`}><CloseIcon size={14} /></button>
            </figure>
          ))}
        </div>
        <PhotoButton label="+ Add slideshow photo" onPick={(file) => addPhoto(file, "hero")} />
      </div>

      <div className="f" role="group" aria-labelledby="set-shop">
        <span id="set-shop" className="f__label">Shop front photo</span>
        {s.shop_photo && <div className="thumbs"><figure><img src={s.shop_photo} alt="" /></figure></div>}
        <PhotoButton label="Change shop photo" onPick={(file) => addPhoto(file, "shop")} />
      </div>

      <div className="settings__foot">
        <Notice ok={msg.ok} err={msg.err} onDismiss={() => setMsg({})} />
        <div className="settings__save">
          <button className="btn btn--primary" onClick={save} disabled={busy || !unsaved}>{busy ? "Saving…" : "Save settings"}</button>
          <span className="muted small" role="status">{unsaved ? "You have changes that aren’t saved yet." : ""}</span>
        </div>
      </div>
    </div>
  );
}
