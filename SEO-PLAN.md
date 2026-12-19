# PrimeKeys SEO plan — ₹0 budget

Goal: show up when people search for cheap subscriptions, and turn those
visits into WhatsApp/checkout orders. Everything here is free. Steps marked
**[Aaron]** need your accounts; the rest can be done in code.

Honest expectations: brand searches ("primekeys") and long-tail searches
("ChatGPT Plus cheap India UPI") can move in weeks. Generic terms ("cheap
premium subscriptions india") take months of reviews, content, and links.
Nobody can guarantee #1 — anyone who promises that is selling something.

## Week 1 — get indexed properly

1. **[Aaron] Google Search Console** (free): go to
   search.google.com/search-console → Add property → Domain →
   `primekeys.app` → verify with the DNS TXT record it gives you (add it
   where your domain DNS lives). Then Sitemaps → submit
   `https://www.primekeys.app/sitemap.xml`.
2. **[Aaron] Bing Webmaster Tools** (free): bing.com/webmasters → import
   from Google Search Console (one click) → submit the same sitemap.
   Bing also feeds ChatGPT search, so this matters for AI answers too.
3. **[Aaron] Check the canonical domain:** `primekeys.app` should redirect
   to `www.primekeys.app` (Vercel → Project → Settings → Domains). One
   address everywhere — site, Instagram bio, emails.
4. In Search Console → URL Inspection, request indexing for: `/`, `/store`,
   each category page, and your 3 best product pages. (Daily quota is
   small; spread over a few days.)

## Weekly routine (30 minutes, free)

- **Search Console → Performance:** which queries got impressions/clicks?
  Pages with impressions but low clicks need a better title/description.
  Queries you rank 5–20 for are your best content targets.
- **Search Console → Pages:** fix anything "Crawled – currently not
  indexed" that should be indexed; ignore checkout/auth/portal (private
  on purpose).
- **OpenSEO** (open-source, free): run it against primekeys.app for a
  technical audit (titles, headings, broken links, speed hints). Treat it
  as a checklist, not gospel; Search Console data outranks any tool.
- **GA4** (already installed): check which product pages get visits and
  where people drop off before WhatsApp/checkout.

## Content that ranks (2 guides/month, from real questions)

- Write guides answering questions customers actually ask on WhatsApp/DMs:
  shared vs private, renewal, region locks, payment from abroad, refunds.
  One question = one page, plain language, link to the product pages.
- Keep product pages truthful and current: price, access type, duration
  table, FAQ. Update the "last checked" facts when prices change.
- One monthly-updated asset worth linking to: an "India subscription price
  index" comparing official retail vs PrimeKeys prices. Update it monthly;
  share it on Instagram/LinkedIn. This is how free backlinks happen.
- Never buy links, never stuff keywords, never copy competitor text.
  Google penalizes all three, and recovery costs more than patience.

## Reviews & trust (free, biggest ranking lever you control)

- **[Aaron] Trustpilot free profile** for primekeys.app. After every
  delivery, ask the buyer for an honest review — every buyer, not just
  happy ones (selective asking is against Trustpilot/Google rules).
- Link the Trustpilot page from the footer once it has real reviews.
  Do not add star ratings to the site/schema until they are real.
- Do **not** create a Google Business Profile — purely online businesses
  are not eligible and a fake address can get the listing suspended.

## Instagram → website (free traffic you already have)

- Price posts/Reels link to the exact product page
  (`www.primekeys.app/store/netflix`), not just the homepage.
- Bio link → `/store`. Story highlights: Prices, How it works, Reviews,
  Refunds — each ending with the matching website page.
- 3–4 short Reels/week answering one objection each ("is shared profile
  safe?", "how fast is delivery?"), repurposed to YouTube Shorts.

## Metrics that matter (ignore the rest)

| Metric | Where | Healthy direction |
|---|---|---|
| Impressions & clicks | Search Console | Up month over month |
| Queries ranking 5–20 | Search Console | Moving into top 5 |
| Indexed pages | Search Console | All public pages, no private ones |
| Product page → WhatsApp clicks | GA4 | Up |
| Reviews count/rating | Trustpilot | Steady growth, honest mix |

## What not to spend on

Paid SEO tools (Semrush/Ahrefs), paid backlinks, a second "reviews"
domain, AI content spinners, or ads before organic basics + reviews are
in place. If money ever appears, spend it on stock/delivery reliability
first — repeat buyers beat rankings.
