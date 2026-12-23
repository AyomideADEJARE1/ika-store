# Iyanunioluwa Kitchen Appliances: online store

The shop website plus an admin page where the owner adds products, sets prices, uploads photos and edits shop details.

Everything runs on Cloudflare's free plan, and **no payment card is needed**:

| Part | Cloudflare service | Free allowance |
|---|---|---|
| Website + API | Pages + Pages Functions | Free plan |
| Products, prices, settings, uploaded photos | D1 database | 500 MB, 5M rows read and 100k rows written per day |
| Admin login | Password (built in) | Free |

Optional extras (Cloudflare asks for a card on file before turning these on, but they're free within limits): **R2** for photo storage (10 GB free), and **Cloudflare Access** for email-code admin login (free for up to 50 users).

Customers order on **WhatsApp**: the cart becomes a ready-made WhatsApp message. Online payment (Paystack) is switched off, so the site doesn't mention it. A developer can switch it on later (see `PayOnline` in `src/store/Storefront.tsx` and the `paystack_enabled` setting).

---

## 1. One-time setup (WSL Ubuntu)

You need Node.js 18 or newer (`node -v`).

```bash
cd ika-store
npm install
npx wrangler login          # opens the browser; allow access
```

## 2. Create the database

```bash
npx wrangler d1 create ika-store
```

It prints a `database_id`. Paste it into `wrangler.toml` in place of `REPLACE_WITH_YOUR_D1_DATABASE_ID`.

Then load the tables and the 94 products (no prices yet):

```bash
npm run db:remote
```

This is safe to run again. It never deletes or overwrites anything the owner has changed.

## 3. Create the Pages project

```bash
npx wrangler pages project create ika-store --production-branch main
```

## 4. Deploy

```bash
npm run deploy
```

The site goes live at `https://ika-store.pages.dev` (or a similar name that Wrangler shows you).

## 5. Set the admin password

```bash
npx wrangler pages secret put ADMIN_PASSWORD --project-name ika-store
```

Type a strong password (12+ characters). Then run `npm run deploy` again so the site picks it up.

The owner can now sign in at **`/admin`**. A login lasts 14 days. After 8 wrong tries from the same network, login pauses for 15 minutes. If you change the password, everyone is signed out.

## 6. Custom domain (optional)

In the Cloudflare dashboard: **Workers & Pages → ika-store → Custom domains**, then add the domain (for example `iyanunioluwa.com.ng`).

---

## Using the admin page (for the owner)

- **Products tab:** type a price in the box next to a product and press Enter. Leave it empty to show "Ask for price". Click **Edit** to change the name, photo, category or description, or to mark it **sold out**, **hidden** or **featured**. Use the filter "No price yet" to work through products without prices.
- **+ Add product:** upload a photo (it's shrunk automatically), type the name and price, and save.
- **Categories tab:** add, rename or reorder categories. A category can only be deleted once it's empty.
- **Settings tab:** WhatsApp number, phone, address, the headline, the moving banner lines, slideshow photos and the shop-front photo.

Changes show on the shop within about a minute.

---

## Working on it locally

```bash
npm run db:local        # create a local copy of the database (once)
npm run preview         # build + run everything at http://localhost:8788
```

Locally, `.dev.vars` sets `DEV_ADMIN=1`, so `/admin` opens without a password. That file is never deployed.

For fast UI work, run `npm run api` in one terminal and `npm run dev` in another (Vite on :5173, API forwarded to :8788).

`npm run db:local:reset` wipes the **local** database and reloads the starting products.

---

## Optional: store photos in R2 instead of D1

Uploaded photos go into D1 by default (each up to about 1.8 MB; the admin page shrinks them to around 100–300 KB). For thousands of photos, R2 is better:

1. Turn on R2 in the Cloudflare dashboard (this needs a card on file).
2. `npx wrangler r2 bucket create ika-store-media`
3. In `wrangler.toml`, remove the `#` from the three `[[r2_buckets]]` lines.
4. `npm run deploy`

Photos uploaded before the switch keep working, because they're still read from D1.

## Optional: Cloudflare Access login instead of the password

1. In the dashboard, open **Zero Trust**, pick a team name and the Free plan (this needs a card on file).
2. **Access → Applications → Add → Self-hosted.** Add two paths on your domain: `admin` and `api/admin`. Add a policy that allows only the owner's email.
3. Copy the app's **Application Audience (AUD) tag**.
4. In `wrangler.toml`, set `ACCESS_TEAM_DOMAIN = "<team>.cloudflareaccess.com"` and `ACCESS_AUD = "<the tag>"`, then `npm run deploy`.

When these are set, the API checks Cloudflare's signed login token and ignores the password.

---

## Project layout

```
db/            schema.sql (tables), seed.sql (starting products), reset.sql (local wipe)
functions/     Cloudflare Pages Functions (the API)
  _lib.ts        shared helpers, Env type, product validation
  _auth.ts       password sessions (signed HttpOnly cookie)
  api/catalog.ts           GET  public: categories + visible products + settings
  api/login.ts, logout.ts  POST password login / logout
  api/admin/_middleware.ts guards everything under /api/admin
  api/admin/products/      GET, POST, PUT /:id, DELETE /:id
  api/admin/categories/    GET, POST, PUT /:id, DELETE /:id
  api/admin/settings.ts    GET, PUT
  api/admin/upload.ts      POST photo (R2 if bound, else D1)
  media/[[path]].ts        GET uploaded photos
public/img/    product photos and shop-front photo
src/           React app: store/ (shop), admin/ (dashboard)
```

Prices are whole naira (₦). An empty price means "Ask for price".
