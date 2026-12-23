# CLAUDE.md

Online store for **Iyanunioluwa Kitchen Appliances**, a kitchen and home appliances shop in Dugbe, Ibadan, Nigeria. It has a public storefront with a WhatsApp cart and an owner-only admin page. See README.md for deploy steps.

## Hard constraint: stay free

The client wants zero running cost. Use only Cloudflare free-plan features that don't need a payment card: Pages, Pages Functions, D1. Don't add paid services, other hosts, or anything that requires a card (R2 and Zero Trust are optional and opt-in only). Don't add server frameworks. Keep the API in Pages Functions.

## Stack

- Vite + React 18 + TypeScript, react-router-dom (`/` = shop, `/admin/*` = dashboard). Plain CSS in `src/styles.css`, no CSS framework.
- Cloudflare Pages Functions in `functions/` (TypeScript, `@cloudflare/workers-types`). `public/_routes.json` sends only `/api/*` and `/media/*` to Functions.
- D1 binding `DB`. Optional R2 binding `MEDIA` (commented out in wrangler.toml).
- Admin auth, in `functions/api/admin/_middleware.ts`, uses three modes in this order: `DEV_ADMIN=1` (local only, from `.dev.vars`), Cloudflare Access JWT (if `ACCESS_TEAM_DOMAIN` + `ACCESS_AUD` are set, checked with `jose`), or password (`ADMIN_PASSWORD` Pages secret → HMAC-signed HttpOnly SameSite=Strict cookie, see `functions/_auth.ts`). Writes also check the `Origin` header. Login failures are rate-limited in the `login_attempts` table.

## Commands

```bash
npm run typecheck     # app + functions
npm run build         # card-size photos + typecheck + vite build → dist/
npm run thumbs        # just the card-size photos (public/img/products/sm/, 600px wide, via sharp)
npm run db:local      # create/seed local D1 (idempotent)
npm run db:local:reset
npm run preview       # build + wrangler pages dev on :8788 (admin open, DEV_ADMIN=1)
npm run deploy        # build + wrangler pages deploy --branch main
```

Always run `npm run build` before saying a change works. For UI changes, also check it with `npm run preview` at a phone width (390px) and a desktop width.

## Data rules

- `products.price` is whole naira (INTEGER) or NULL. NULL shows as "Ask for price" and must stay supported.
- Product images must be paths starting with `/img/` (bundled) or `/media/` (uploaded). `cleanProduct()` in `functions/_lib.ts` enforces this. Keep the check.
- `db/schema.sql` and `db/seed.sql` must stay idempotent (`IF NOT EXISTS`, `INSERT OR IGNORE`), because `npm run db:remote` may be re-run against live data. Destructive SQL belongs only in `db/reset.sql`, which is for local use.
- Schema changes: add new `CREATE ... IF NOT EXISTS` statements or new migration files. Never drop live tables.
- Settings are JSON values in the `settings` table. The allowed keys are listed in `functions/api/admin/settings.ts`.
- Uploaded photos are shrunk in the browser (max 1600px WebP, see `shrink()` in Admin.tsx). D1 rows must stay under 2 MB.
- Cards, the cart and admin lists show card-size copies (`src/img.ts`). Bundled photos get them at build (`scripts/thumbs.mjs`), and uploads send one with the photo, stored as `<key>.sm.webp`. `/media` falls back to the full photo when an older upload has none. Keep both sides in step if the naming changes.
- `/admin` is lazy-loaded (`src/main.tsx`) with its own CSS (`src/admin/admin.css`). Don't import admin code or styles from the shop.

## Brand

- Colours: purple `#4B1E6E`, deep `#2A1438`, plum `#3A1656`, gold `#C9A13B` / `#E2C066` / `#8A6A1F`, cream `#FBF7EF`, muted text `#64566F`.
- Fonts: Playfair Display 800 (headings, "Iyanunioluwa"), Allura (script: "Kitchen Appliances", small accents), DM Sans (body).
- Logo: the IKA monogram in a purple circle with a gold ring (`src/Logo.tsx`, `public/favicon.svg`).
- Tone: warm, homely and premium. Motion includes the hero slideshow and parallax, scroll reveals, 3D tilt on product cards and a moving ticker. Every animation must respect `prefers-reduced-motion`.

## Business facts

- WhatsApp/phone: 0903 785 3609 (`wa.me/2349037853609`).
- Address: Eketedo Iya Olobe, Shop 3, opposite Queens Specialist Hospital, Central Hotel / Queens Cinema, Dugbe, Ibadan.
- Delivery is nationwide and international.
- Paystack is not connected yet, so orders are WhatsApp-only. All pay-online copy and the cart's Paystack button (`PayOnline` in `src/store/Storefront.tsx`) only show when the `paystack_enabled` setting is `true`. It is `false`, and the admin page deliberately has no switch for it. Don't add pay-online claims anywhere else. If adding Paystack, keep the secret key in a Pages secret and verify payments server-side in a Function. Never trust amounts sent from the browser; recompute them from D1 prices.
