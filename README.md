# Lumio: an AI-driven content marketplace

Creators sell knowledge (text, links, audio, video, files) and buyers pay once and keep it. Lumio puts generative AI and retrieval-augmented generation (RAG) into both sides of the marketplace, from drafting a listing to asking questions across the whole catalog.

**Live demo:** https://lumio.nadeem-zaid55-20f.workers.dev

> **Prototype note:** accounts, payments and data are simulated in the browser. The retrieval layer is real and runs locally; the "generation" step is simulated so the project needs no API keys. Every AI function is isolated so a real model (for example the Claude API) can replace it without changing the UI. Built with Claude Code.

## AI features

| Feature | What it does |
| --- | --- |
| **Ask (chat)** | A ChatGPT / Claude style page where you type what you want done: find content, check earnings, publish drafts, change a price, request a payout. It shows its steps and asks before changing anything. |
| **RAG answers** | Questions are answered from the marketplace itself. Passages from listing previews, creator bios and reviews (and the full text of content you own) are ranked with BM25, then quoted with numbered citations that link to the source listing. Paid content is never retrieved for people who have not unlocked it. |
| **Generative co-pilot** | In the editor, describe an idea and it drafts the title, category and free preview. Then edit by instruction: "make the title shorter", "set the price to $12", with undo. |
| **AI pricing guidance** | The Liquid Pricing Model suggests a price from comparable listings; the AI explains it in plain language. |
| **Smart search** | The command bar (Cmd/Ctrl+K) turns a sentence like "cheap audio talk under $20" into filters. |

Code: `src/lib/rag.js` (retrieval), `src/lib/assistant.js` (intent and actions), `src/lib/copilot.js` (editor commands), `src/lib/ai.js` (generation stand-ins).

## Run it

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

## Deploy (Cloudflare, free)

The app is a static site, deployed to Cloudflare with the `cf` CLI.

```
npm install
cf auth login      # once
npm run deploy     # builds and publishes
```

`cloudflare.config.ts` names the site and serves `index.html` for unknown paths, so refreshing a route like `/ask` works. Live demo: https://lumio.nadeem-zaid55-20f.workers.dev

Accounts and data are simulated in each visitor's own browser, so nothing is shared between users.

## License

MIT. See [LICENSE](LICENSE).
