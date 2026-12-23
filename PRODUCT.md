# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Most visitors browse on a phone, often on mobile data, and they usually arrive from a WhatsApp chat, a status update or a shared link. The confirmed buyer groups are:

- **Ibadan locals** who know the Dugbe shop. They check what's in stock and what it costs before they visit or order.
- **Buyers elsewhere in Nigeria** who order on WhatsApp and get the goods delivered to their state.
- **Nigerians abroad and gift senders** who order for international delivery, or who buy for family at home.
- **Resellers and bulk buyers** such as traders, caterers and event planners. They buy several items or sets at once.

Their job is to find the right pot, cooker, blender or set, see a price (or know to ask for one), and send the shop a clear order without having to type the whole list out.

The second user is **the shop owner**. They manage products, prices, photos and shop details on the admin page (`/admin`), mostly from a phone. They are not technical.

## Product Purpose

This is the online shopfront for Iyanunioluwa Kitchen Appliances, a kitchen and home appliances shop in Dugbe, Ibadan. Customers browse the range, add items to a cart, and the cart becomes a ready-made WhatsApp message to the shop. The owner keeps the catalogue up to date without a developer.

Success looks like this: more WhatsApp orders that arrive complete and clear, fewer "how much is this?" back-and-forth messages, and an owner who keeps prices and stock current on their own.

## Positioning

What makes this shop different from a market stall or Jumia (all confirmed by the client):

- **Personal service.** Customers deal directly with the owner on WhatsApp, who gives advice and whom they trust.
- **A real shop.** There is a physical shop in Dugbe that customers can visit, which shows the business is genuine.
- **Wide range in one place.** The shop sells everything from small tools to large cookware sets and dinner sets.
- **Good for gifts.** Boxed sets suit weddings, housewarmings and owambe souvenirs.

## Operating Context

- Ordering happens on WhatsApp (`wa.me/2349037853609`). The site's job is to start that chat with a complete order in it.
- Orders are taken on WhatsApp only for now (client decision, 2026-12-22). Paystack is **not connected**. The site makes no pay-online claims, and the Paystack button is hidden behind the `paystack_enabled` setting (false).
- Delivery is nationwide and international.
- The owner uses the admin page to set prices, upload photos (shrunk in the browser), and mark items sold out, hidden or featured. They also edit the WhatsApp number, address, headline, the moving banner lines, the slideshow photos and the shop-front photo.

## Capabilities and Constraints

- **Zero running cost is a hard rule.** The site uses only Cloudflare's free plan with no card needed: Pages, Pages Functions and D1. It has no paid services, no other hosts and no server frameworks. Stack details are in CLAUDE.md.
- The catalogue has 94 seeded products in 7 categories: Pots & Cookware, Cookers & Hot Plates, Blenders & Food Processors, Kitchen Tools & Utensils, Storage & Organisers, Dining & Serving, and Home & Cleaning.
- **Many products have no price yet.** When the price is NULL, the product shows "Ask for price", and that state has to look deliberate and stay supported.
- Products can be sold out, hidden or featured.
- Prices are whole naira.
- The headline, hero text, banner lines and photos are owner-editable, so designs must cope with copy and images of any length and quality.

## Brand Commitments

- **Name:** Iyanunioluwa Kitchen Appliances (IKA). The "Iyanunioluwa" wordmark and the "Kitchen Appliances" script lockup are established.
- **Logo:** the IKA monogram in a purple circle with a gold ring (`src/Logo.tsx`, `public/favicon.svg`).
- **Colours (binding, from the brief):** purple `#4B1E6E`, gold `#C9A13B` and cream `#FBF7EF`. CLAUDE.md lists the supporting shades.
- **Fonts (binding, from the brief):** Playfair Display, Allura and DM Sans.
- **Personality:** warm, homely and premium.
- **Business facts to keep exact:** the phone and WhatsApp number 0903 785 3609, and the address: Eketedo Iya Olobe, Shop 3, opposite Queens Specialist Hospital, Central Hotel / Queens Cinema, Dugbe, Ibadan.

## Evidence on Hand

- **Product photos:** 94 edited shop photos of real stock in `public/img/products/`.
- **Shop photo:** a real photo of the shop front at `public/img/shop-front.webp`.
- **Customer proof:** none yet. The client wants to add testimonials, reviews and social proof later. Don't invent quotes, ratings, customer counts, years in business or follower numbers.

## Product Principles

1. **WhatsApp is the checkout.** Every path should end in a clear, complete WhatsApp order.
2. **Phone first, data-light.** Design for a mid-range Android phone on mobile data before a desktop.
3. **Show the real shop.** Real stock photos, the Dugbe address and a human on WhatsApp build trust. Stock imagery and borrowed claims don't.
4. **"Ask for price" is a first-class state, not a gap.**
5. **The owner can run it alone.** Anything the owner edits must survive their own copy and photos.

## Accessibility & Inclusion

- Every animation must respect `prefers-reduced-motion`.
- Many customers use phones with small screens, bright outdoor light and slow connections. Keep readable contrast, tap targets sized for thumbs, and light pages.
