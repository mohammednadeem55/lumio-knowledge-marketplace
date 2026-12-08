# Lumio marketplace prototype

A minimal React app covering the P0 creator and buyer flows from the spec, plus a few P1 items.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

The marketplace is public. Guests can search, filter and read every listing preview. Signup or login is asked for at purchase time (and for the library and studio), then returns you to where you were.

**Accounts:** sign up as a buyer or a creator. Creator accounts also get the Studio. Demo accounts (password `demo1234`): `jordan@example.com` (buyer) and `avery@example.com` (creator), or use the "Demo buyer / Demo creator" buttons on the login page. Data persists in `localStorage`; "Reset demo data" in the footer restores the seed.

## Built

| Area | Items |
| --- | --- |
| Creator | 3-step editor (content, pricing, review), five content types (text, link, audio, video, files), free preview vs paid content, price validation (min/max/currency), free toggle, suggested price and net-of-fee earnings, "buyer's view" preview, pre-publish checklist, draft / published / unpublished states, draft autosave, studio list with sales and earnings, unpublish and republish |
| Buyer | Keyword search (URL-synced), category filter, sort, empty state, listing cards, listing page with preview and trust signals, checkout with confirmation, processing / failure / retry, instant unlock on success, already-purchased and own-listing states, persistent library with receipts, report listing |
| Product depth | Verified-buyer reviews and ratings (one per buyer, shown on cards, listing pages and profiles), creator profile pages, creator analytics (earnings chart, views, conversion, rating, per-listing metrics), discount codes (creator-managed, applied at checkout and re-checked at purchase), save for later with a Saved tab in the library |
| Accounts | Signup and login for buyers and creators, public marketplace with a signup-or-login gate at checkout, protected library and studio, return-to-where-you-were redirects, log out |
| System | Access control (full content only for buyers and the creator), creators cannot buy their own content, idempotent purchase (repeat clicks, retries and refreshes never double-charge) |

## Content types

| Type | Creator provides | Buyer receives |
| --- | --- | --- |
| Text | Written body | The full piece, rendered in the reader |
| Link | `https://` URL | An "Open link" button (new tab, `noopener`) |
| Audio | Audio URL or one uploaded audio file | An in-page player, or a "Listen" link for hosted pages |
| Video | YouTube, Vimeo or `.mp4` URL | An embedded player (known providers only), or a "Watch video" link |
| Files | Up to 5 files, 1.5 MB each | A download list |

Link, audio, video and file payloads are only rendered on the reader page, which is gated by the access-control check. Uploads are stored in the browser for this prototype; in production use object storage with short-lived signed URLs, and stream media through the same entitlement check.

## Not built yet (P2 and beyond)

Rich media and versioning, dynamic or demand-based pricing (the Liquid Pricing Model hook; the suggested price is currently a simple category average), bundles, payout settings, recommendations, follow a creator, refund requests, duplicate/spam detection, moderation queue and disputes.

## Structure

```
src/
  data/seed.js        seed listings, categories, fee and price limits
  lib/store.jsx       state + mock backend rules (persisted to localStorage)
  lib/format.js       money, dates, price validation
  components/         Header, ListingCard, Cover art, Icons, preview and content views
  pages/              Marketplace, Auth, Listing, Checkout, Read, Library, Studio, Editor
```

## Moving to production

`lib/store.jsx` stands in for a backend. The rules enforced there (authentication, access control, no self-purchase, idempotent checkout) must live on the server, with full content only ever returned to an authorized user. Replace the simulated payment with a provider that supports idempotency keys, and replace the local accounts with real authentication (server-side password hashing, sessions, email verification, password reset).


## Liquid pricing (suggested price)

The spec only names a hook for the Liquid Pricing Model, so these are basic rules proposed for this prototype, not an official definition. Logic lives in `src/lib/pricing.js`.

1. **Base**: median price of comparable published paid listings (same category and type if at least 3, else same category, else all). With no comparables, a default per content type.
2. **Adjustments** (total capped at -20% / +30%): text length (under 300 words -10%, 1000+ words +10%), extra files (+5% each, max +15%), audio or video (+10%), category demand versus market (+/-10%), creator rating 4.5+ with 3+ reviews (+5%).
3. **Output**: whole-dollar price, a typical range of +/-15%, and confidence from the number of comparables. The editor shows the full breakdown.
4. **Studio insight**: with 200+ views, conversion is compared with the category. Strong conversion suggests testing a higher price; weak suggests a better preview or a lower price.

Suggestions never change a price automatically.

## Added in the polish pass

- **Interface:** dark mode (toggle in the header, remembers your choice, follows the system by default), floating glass header, command palette (`Cmd/Ctrl + K`), skeleton loaders, skip link, reading progress, purchase confetti, custom audio player, sticky mobile buy bar, checkout stepper.
- **Marketplace:** filter drawer (type, price range, minimum rating, free only), removable filter chips, "Top rated" sort. Filters live in the URL.
- **Creators:** onboarding checklist, payouts page with sales CSV export, bundles, price experiments (A/B), scheduled publishing, version history, verified badge (2+ published, 50+ sales, 4.5+ rating from 3+ reviews).
- **Buyers:** receipts (print to PDF), bundles, notifications bell, settings (profile, password, delete account).

Demo storage key is now `zzazz:v5`, so older demo data is reset once. Everything above still runs on the simulated client-side store; the real backend remains the main gap.

## Deploy (free static hosting)

`npm run build` produces `dist/`, a static site. `public/_redirects` (Netlify, Cloudflare Pages) and `vercel.json` (Vercel) send every path to `index.html` so routes like `/ask` survive a refresh.

- **Netlify:** drag the `dist` folder onto app.netlify.com/drop.
- **Cloudflare Pages:** Workers & Pages, Create, Pages, Upload assets, drop `dist`.
- **Vercel:** `npx vercel --prod` from the project root (build `npm run build`, output `dist`).

Accounts and data are simulated in each visitor's own browser, so nothing is shared between users.

## License

MIT. See [LICENSE](LICENSE).
