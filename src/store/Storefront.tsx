import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { api, naira } from "../api";
import type { Catalog, Product } from "../types";
import { Logo } from "../Logo";
import { Modal, focusById } from "../Modal";
import { cardImage, small } from "../img";
import { CloseIcon, MinusIcon, PlusIcon } from "../icons";
import { MAX_QTY, useCart } from "./useCart";
import { tiltHandlers, useInView, usePageVisible, usePrefersReducedMotion, useReveal } from "./motion";

const PAGE = 24;
const waLink = (num: string, text: string) => `https://wa.me/${num}?text=${encodeURIComponent(text)}`;

export default function Storefront() {
  const [data, setData] = useState<Catalog | null>(null);
  const [error, setError] = useState("");
  const cart = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const [viewing, setViewing] = useState<Product | null>(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number>();

  useEffect(() => {
    api.catalog().then(setData).catch((e) => setError(e.message));
  }, []);

  // Products the owner has hidden or deleted drop out of saved carts.
  const { retain } = cart;
  useEffect(() => { if (data) retain(new Set(data.products.map((p) => p.id))); }, [data, retain]);
  // The badge counts only what can be ordered now (sold-out lines stay in the cart but aren't counted).
  const orderCount = useMemo(() => {
    const inStock = new Set(data?.products.filter((p) => p.inStock).map((p) => p.id));
    return Object.entries(cart.lines).reduce((t, [id, qty]) => (inStock.has(Number(id)) ? t + qty : t), 0);
  }, [data, cart.lines]);

  const addToCart = (p: Product, qty = 1) => {
    cart.add(p.id, qty);
    setToast(`${p.name} added to cart`);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 1900);
  };

  if (error) return (
    <div className="boot" role="alert">
      <img src="/favicon.svg" width="64" height="64" alt="" />
      <p className="boot__msg">We couldn’t load the shop. Check your connection and try again.</p>
      <button className="btn btn--primary" onClick={() => location.reload()}>Try again</button>
    </div>
  );
  // Same screen as the one in index.html, so there's no jump while the products arrive.
  if (!data) return <div className="boot" role="status"><img src="/favicon.svg" width="64" height="64" alt="" /><span>Loading the shop…</span></div>;

  const s = data.settings;
  return (
    <div className="site">
      <Header count={orderCount} onCart={() => setCartOpen(true)} />
      <main>
        <Hero catalog={data} />
        <Ticker items={s.ticker} />
        <Why payOnline={s.paystack_enabled === true} />
        <Shop catalog={data} onAdd={addToCart} onView={setViewing} />
        <Visit catalog={data} />
      </main>
      <Footer catalog={data} />
      {viewing && <ProductModal product={viewing} catalog={data} onClose={() => setViewing(null)} onAdd={addToCart} />}
      {cartOpen && <CartDrawer catalog={data} cart={cart} onClose={() => setCartOpen(false)} />}
      {createPortal(<div role="status" aria-live="polite">{toast && <div className="toast">{toast}</div>}</div>, document.body)}
    </div>
  );
}

function Header({ count, onCart }: { count: number; onCart: () => void }) {
  return (
    <header className="header">
      <nav className="header__inner wrap">
        <a href="#top" aria-label="Iyanunioluwa Kitchen Appliances, home"><Logo /></a>
        <div className="header__links">
          <a href="#shop">Shop</a>
          <a href="#why">Why us</a>
          <a href="#visit">Visit us</a>
          <button className="btn btn--dark cart-btn" onClick={onCart} aria-label={`Open cart, ${count} ${count === 1 ? "item" : "items"}`}>
            <CartIcon /> Cart <span className="cart-btn__count">{count}</span>
          </button>
        </div>
      </nav>
    </header>
  );
}

/** The slideshow plays this many times through, then rests on the first photo. */
const HERO_ROUNDS = 3;

function Hero({ catalog }: { catalog: Catalog }) {
  const s = catalog.settings;
  const reduced = usePrefersReducedMotion();
  const images = s.hero_images.length ? s.hero_images : catalog.products.filter((p) => p.featured).slice(0, 3).map((p) => p.image);
  const [i, setI] = useState(0);
  const frame = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const inView = useInView(section);
  const pageVisible = usePageVisible();
  const [focusInside, setFocusInside] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [touched, setTouched] = useState(false);
  const [steps, setSteps] = useState(0);
  const done = steps >= HERO_ROUNDS * images.length;
  // The slideshow only advances when someone can see it and isn't looking closely at a photo,
  // and stops for good after a few rounds.
  const playing = !reduced && !done && inView && pageVisible && !focusInside && !hovered && !touched && images.length > 1;

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setI((n) => (n + 1) % images.length);
      setSteps((k) => k + 1);
    }, 5000);
    return () => window.clearInterval(t);
  }, [playing, images.length]);

  useEffect(() => {
    if (reduced) { if (frame.current) frame.current.style.transform = ""; return; }
    const onScroll = () => {
      if (!section.current || !frame.current) return;
      const top = section.current.getBoundingClientRect().top;
      frame.current.style.transform = `translateY(${(-top * 0.12).toFixed(1)}px)`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [reduced]);

  return (
    <section id="top" ref={section} className="hero wrap">
      <div className="hero__text">
        <h1 className="rise" style={{ animationDelay: ".1s" }}>{s.hero_title}</h1>
        <p className="hero__lead rise" style={{ animationDelay: ".2s" }}>{s.hero_text}</p>
        <div className="hero__cta rise" style={{ animationDelay: ".3s" }}>
          <a className="btn btn--primary" href="#shop">Shop the kitchen</a>
          <a className="btn btn--outline" href={waLink(s.whatsapp, `Hello ${s.shop_name}, I have a question about your products.`)} target="_blank" rel="noopener">Chat on WhatsApp</a>
        </div>
      </div>
      <div className="hero__visual rise" style={{ animationDelay: ".2s" }}>
        <div className="hero__frame"
          onPointerEnter={(e) => { if (e.pointerType === "mouse") setHovered(true); }}
          onPointerLeave={(e) => { if (e.pointerType === "mouse") setHovered(false); }}
          onPointerDown={(e) => { if (e.pointerType !== "mouse") setTouched(true); }}
          onPointerUp={() => setTouched(false)}
          onPointerCancel={() => setTouched(false)}
          onFocus={() => setFocusInside(true)}
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusInside(false); }}>
          <div className="hero__para" ref={frame}>
            {images.map((src, n) => (
              <img key={src + n} src={src} alt="" className={`hero__slide${n === i ? " is-on" : ""}`} loading={n ? "lazy" : "eager"}
                {...({ fetchpriority: n ? "low" : "high" } as object)} />
            ))}
          </div>
          {images.length > 1 && (
            <div className="hero__dots" role="group" aria-label="Slideshow photos">
              {images.map((_, n) => (
                <button key={n} type="button" className={n === i ? "is-on" : ""} onClick={() => setI(n)}
                  aria-label={`Show photo ${n + 1} of ${images.length}`} aria-current={n === i ? "true" : undefined} />
              ))}
            </div>
          )}
        </div>
        <div className="float-badge float-badge--light floaty">
          <WaIcon /> <span><b>Order on WhatsApp</b><br />{s.phone_display}</span>
        </div>
        <div className="float-badge float-badge--dark floaty" style={{ animationDelay: "-2.5s" }}>
          <b>Nationwide &amp;</b><br /><span className="gold">worldwide delivery</span>
        </div>
      </div>
    </section>
  );
}

function Ticker({ items }: { items: string[] }) {
  const reduced = usePrefersReducedMotion();
  const band = useRef<HTMLDivElement>(null);
  const inView = useInView(band);
  const pageVisible = usePageVisible();
  const [tapped, setTapped] = useState(false); // a tap stops the banner; another tap starts it again
  const [held, setHeld] = useState(false);
  if (!items?.length) return null;

  // Reduced motion: the same lines, still and wrapped, so every one can be read.
  if (reduced) return (
    <div ref={band} className="ticker ticker--still">
      <ul className="ticker__list" aria-label="Shop news">{items.map((t, n) => <li key={n}>{t}</li>)}</ul>
    </div>
  );

  const line = items.join("  ✦  ") + "  ✦  ";
  // Mouse hover and keyboard focus pause it in CSS; touch is handled here.
  return (
    <div ref={band} className={`ticker${tapped || held || !inView || !pageVisible ? " is-paused" : ""}`}>
      <div className="ticker__viewport" role="marquee" aria-label="Shop news" tabIndex={0}
        onClick={() => setTapped((t) => !t)}
        onPointerDown={(e) => { if (e.pointerType !== "mouse") setHeld(true); }}
        onPointerUp={() => setHeld(false)}
        onPointerCancel={() => setHeld(false)}>
        <div className="ticker__track">
          <span>{line}</span>
          <span aria-hidden="true">{line}</span>
        </div>
      </div>
    </div>
  );
}

function Why({ payOnline }: { payOnline: boolean }) {
  const ref = useReveal<HTMLElement>();
  const items = [
    ["Genuine appliances", "Trusted brands for the kitchen and the whole home."],
    ["Order your way", payOnline
      ? "Send your cart on WhatsApp, call us, or pay online with card or transfer."
      : "Send your cart on WhatsApp, call us, or visit our shop in Dugbe."],
    ["Delivered to you", "Nationwide delivery across Nigeria, and international shipping on request."],
  ];
  return (
    <section id="why" ref={ref} className="why wrap reveal" aria-labelledby="why-title">
      <h2 id="why-title" className="sr-only">Why shop with us</h2>
      {items.map(([t, d]) => (
        <div key={t} className="why__card"><h3>{t}</h3><p>{d}</p></div>
      ))}
    </section>
  );
}

function Shop({ catalog, onAdd, onView }: { catalog: Catalog; onAdd: (p: Product) => void; onView: (p: Product) => void }) {
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const reduced = usePrefersReducedMotion();
  const head = useReveal<HTMLDivElement>();
  const catName = useMemo(() => Object.fromEntries(catalog.categories.map((c) => [c.id, c.name])), [catalog]);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    catalog.products.forEach((p) => { if (p.categoryId) m[p.categoryId] = (m[p.categoryId] || 0) + 1; });
    return m;
  }, [catalog]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return catalog.products.filter((p) =>
      (cat === "all" || p.categoryId === cat) &&
      (!needle || p.name.toLowerCase().includes(needle) || p.description.toLowerCase().includes(needle)));
  }, [catalog, cat, q]);

  useEffect(() => setLimit(PAGE), [cat, q]);
  const tilt = tiltHandlers(!reduced);

  return (
    <section id="shop" className="shop wrap">
      <div ref={head} className="reveal">
        <p className="script">Our collection</p>
        <div className="shop__head">
          <h2>Shop by category</h2>
          <label className="search">
            <span className="sr-only">Search products</span>
            <SearchIcon />
            <input type="search" placeholder="Search pots, blenders, graters…" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        </div>
        <div className="pills" role="group" aria-label="Categories">
          <button className={cat === "all" ? "is-on" : ""} aria-pressed={cat === "all"} onClick={() => setCat("all")}>All <small>{catalog.products.length}</small></button>
          {catalog.categories.filter((c) => counts[c.id]).map((c) => (
            <button key={c.id} className={cat === c.id ? "is-on" : ""} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>
              {c.name} <small>{counts[c.id]}</small>
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <p className="empty">No products match “{q}”. Try another word, or <a href="#visit">ask us</a>.</p>
      ) : (
        <div className="grid">
          {list.slice(0, limit).map((p, n) => (
            <article key={p.id} className="card" style={{ animationDelay: `${(n % PAGE) * 0.03}s` }} {...tilt}>
              <button className="card__media" onClick={() => onView(p)} aria-label={`View ${p.name}`}>
                <img {...cardImage(p.image, "(max-width: 640px) calc(50vw - 26px), 340px")} alt={p.name} loading="lazy" decoding="async" width={1200} height={900} />
                {p.categoryId && <span className="tag">{catName[p.categoryId]}</span>}
                {!p.inStock && <span className="tag tag--out">Sold out</span>}
              </button>
              <div className="card__body">
                <h3><button onClick={() => onView(p)}>{p.name}</button></h3>
                <p>{p.description}</p>
                <div className="card__row">
                  <span className={p.price == null ? "price price--ask" : "price"}>{p.price == null ? "Ask for price" : naira(p.price)}</span>
                  <button className="btn btn--add" disabled={!p.inStock} onClick={() => onAdd(p)} aria-label={`Add ${p.name} to cart`}>
                    {p.inStock ? "Add to cart" : "Sold out"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {list.length > limit && (
        <div className="more"><button className="btn btn--outline" onClick={() => setLimit((l) => l + PAGE)}>Show more ({list.length - limit} left)</button></div>
      )}
    </section>
  );
}

function Visit({ catalog }: { catalog: Catalog }) {
  const s = catalog.settings;
  const ref = useReveal<HTMLElement>();
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.maps_query || s.address)}`;
  return (
    <section id="visit" ref={ref} className="visit wrap reveal">
      <div className="visit__card">
        <div className="visit__talk">
          <p className="script script--gold">Need help choosing?</p>
          <h2>Talk to us before you buy</h2>
          <p>Call or send us a message. We'll help you pick the right item for your home and budget, and arrange delivery wherever you are.</p>
          <div className="visit__cta">
            <a className="btn btn--gold" href={waLink(s.whatsapp, `Hello ${s.shop_name}, I need help choosing.`)} target="_blank" rel="noopener">WhatsApp us</a>
            <a className="btn btn--ghost-light" href={`tel:+${s.whatsapp}`}>Call {s.phone_display}</a>
          </div>
        </div>
        <div className="visit__shop">
          {s.shop_photo && <img src={s.shop_photo} alt="Our shop front with the Iyanu Ni Oluwa Kitchen Store sign" loading="lazy" />}
          <div className="visit__addr">
            <p className="label">Visit our shop</p>
            <p>{s.address}</p>
            <a className="btn btn--light" href={maps} target="_blank" rel="noopener"><PinIcon /> Get directions</a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer({ catalog }: { catalog: Catalog }) {
  const s = catalog.settings;
  return (
    <footer className="footer">
      <div className="wrap footer__inner">
        <Logo size={40} />
        <span>{s.address.split(",").slice(0, 2).join(",")}, Dugbe, Ibadan</span>
        <span>{s.phone_display}{s.email ? ` · ${s.email}` : ""} · © {new Date().getFullYear()}</span>
      </div>
    </footer>
  );
}

function ProductModal({ product: p, catalog, onClose, onAdd }: { product: Product; catalog: Catalog; onClose: () => void; onAdd: (p: Product, q: number) => void }) {
  const [qty, setQty] = useState(1);
  const s = catalog.settings;
  const cat = catalog.categories.find((c) => c.id === p.categoryId)?.name;
  return (
    <Modal onClose={onClose} overlayClassName="overlay" className="modal" labelledBy="pm-title">
        <button className="icon-btn modal__close" onClick={onClose} aria-label="Close"><CloseIcon /></button>
        <img src={p.image} alt={p.name} />
        <div className="modal__body">
          {cat && <p className="label">{cat}</p>}
          <h2 id="pm-title">{p.name}</h2>
          <p className="muted">{p.description}</p>
          <p className={p.price == null ? "price price--ask big" : "price big"}>{p.price == null ? "Ask for price" : naira(p.price)}</p>
          {p.inStock ? (
            <div className="modal__buy">
              <Qty value={qty} onChange={setQty} label={p.name} />
              <button className="btn btn--primary" onClick={() => { onAdd(p, qty); onClose(); }}>Add to cart</button>
            </div>
          ) : <p className="tag tag--out static">Sold out, ask us when it's back</p>}
          <a className="link" href={waLink(s.whatsapp, `Hello ${s.shop_name}, I'm interested in: ${p.name}. Is it available?`)} target="_blank" rel="noopener">Ask about this on WhatsApp →</a>
        </div>
    </Modal>
  );
}

function CartDrawer({ catalog, cart, onClose }: { catalog: Catalog; cart: ReturnType<typeof useCart>; onClose: () => void }) {
  const s = catalog.settings;
  const byId = useMemo(() => new Map(catalog.products.map((p) => [p.id, p])), [catalog]);
  const items = Object.entries(cart.lines).map(([id, qty]) => ({ p: byId.get(Number(id)), qty })).filter((x): x is { p: Product; qty: number } => !!x.p);
  // Sold-out lines stay visible so the customer knows what happened, but they are left out of the order.
  const ready = items.filter((x) => x.p.inStock);
  const count = ready.reduce((t, x) => t + x.qty, 0);
  const allPriced = ready.every((x) => x.p.price != null);
  const total = ready.reduce((t, x) => t + (x.p.price ?? 0) * x.qty, 0);

  const msg = `Hello ${s.shop_name}, I would like to order:\n` +
    ready.map((x) => `- ${x.qty} x ${x.p.name}${x.p.price != null ? ` (${naira(x.p.price)} each)` : ""}`).join("\n") +
    (ready.length && allPriced ? `\nTotal: ${naira(total)}` : "") + "\n\nDelivery address: ";

  // When the focused control disappears (a line removed, the cart cleared), keep focus inside the cart.
  const setQty = (id: number, qty: number) => { cart.setQty(id, qty); if (qty <= 0) focusById("cart-title"); };
  const clear = () => { cart.clear(); focusById("cart-title"); };

  return (
    <Modal onClose={onClose} overlayClassName="overlay overlay--side" className="drawer" labelledBy="cart-title">
        <div className="drawer__head">
          <h2 id="cart-title" tabIndex={-1}>Your cart</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close cart"><CloseIcon /></button>
        </div>
        {items.length === 0 && <p className="muted">Your cart is empty. Add something from the shop.</p>}
        {items.length > 0 && ready.length === 0 && <p className="muted">Everything in your cart is sold out right now. Ask us on WhatsApp when it’s back.</p>}
        <ul className="lines">
          {items.map(({ p, qty }) => (
            <li key={p.id} className={p.inStock ? "" : "is-out"}>
              <img src={small(p.image)} alt="" />
              <div>
                <p className="lines__name">{p.name}</p>
                {p.inStock
                  ? <p className="muted small">{p.price == null ? "Price on WhatsApp" : `${naira(p.price)} each`}</p>
                  : <p className="lines__out small">Sold out, not in your order</p>}
              </div>
              {p.inStock
                ? <Qty value={qty} onChange={(n) => setQty(p.id, n)} label={p.name} allowZero />
                : <button className="link small" onClick={() => setQty(p.id, 0)} aria-label={`Remove ${p.name}`}>Remove</button>}
            </li>
          ))}
        </ul>
        <div className="drawer__foot">
          <div className="drawer__total">
            <span>{count === 1 ? "1 item" : `${count} items`}</span>
            <span>{ready.length === 0 ? "" : allPriced ? `Total: ${naira(total)}` : "Total confirmed on WhatsApp"}</span>
          </div>
          <a className={`btn btn--primary block${ready.length ? "" : " is-disabled"}`} aria-disabled={!ready.length}
            href={ready.length ? waLink(s.whatsapp, msg) : undefined} target="_blank" rel="noopener">Order on WhatsApp</a>
          {s.paystack_enabled === true
            ? <PayOnline disabled={!ready.length} />
            : ready.length > 0 && <p className="muted small center">We’ll confirm payment and delivery with you on WhatsApp.</p>}
          {items.length > 0 && <button className="link small center" onClick={clear}>Clear cart</button>}
        </div>
    </Modal>
  );
}

/**
 * Online payment, off until Paystack is connected. To switch it on: build the payment Function
 * (secret key in a Pages secret, amounts recomputed from D1 prices; see CLAUDE.md), replace the note
 * below with the real checkout, then set the `paystack_enabled` setting to true.
 */
function PayOnline({ disabled }: { disabled: boolean }) {
  const [note, setNote] = useState(false);
  return (
    <>
      <button className="btn btn--gold block" disabled={disabled} onClick={() => setNote(true)}>Pay online with Paystack</button>
      {note && <p className="muted small center" role="status">Online payment is coming soon. Please order on WhatsApp for now.</p>}
    </>
  );
}

function Qty({ value, onChange, label, allowZero }: { value: number; onChange: (n: number) => void; label: string; allowZero?: boolean }) {
  const min = allowZero ? 0 : 1;
  return (
    <div className="qty" role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Remove one ${label}`}><MinusIcon /></button>
      <span aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(Math.min(MAX_QTY, value + 1))} disabled={value >= MAX_QTY} aria-label={`Add one ${label}`}><PlusIcon /></button>
    </div>
  );
}

const CartIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 4h2l2.4 11h11l2-8H6.2" /><circle cx="9" cy="20" r="1.5" /><circle cx="17" cy="20" r="1.5" /></svg>
);
const WaIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#4B1E6E" strokeWidth="2" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z" /><path d="M9 9c0 3 3 6 6 6l1.5-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z" fill="#4B1E6E" stroke="none" /></svg>
);
const PinIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>
);
const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
);
