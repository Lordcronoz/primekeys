# PrimeKeys design rules

**Read this before editing any PrimeKeys page, component, email, or social
graphic. It applies to humans and AI coding tools alike.**

PrimeKeys sells discounted digital subscriptions. Buyers are often wary of
scams, so the design's job is not to look impressive — it is to look
**specific, honest, and run by a real person**. Real prices, real terms, and
plain words beat gradients and hype every time.

## The look (storefront: home, store, category, product, guides)

Defined in `apps/web/src/app/globals.css` under the `pk2` classes. Reuse
those classes/tokens; do not invent a parallel system.

| Token | Value | Use |
|---|---|---|
| `--pk-paper` | `#faf7f0` | Page background (warm paper, not pure white) |
| `--pk-paper-2` | `#f3eee3` | Subtle panels, logo tiles |
| `--pk-ink` | `#171512` | Headings, primary buttons, nav |
| `--pk-ink-2` | `#4c4740` | Body text |
| `--pk-ink-3` | `#6f6a61` | Captions, meta (never body copy) |
| `--pk-line` | `#e2dacb` | Borders/dividers |
| `--pk-card` | `#ffffff` | Cards on paper |
| `--pk-gold-dark` | `#8a6d14` | Eyebrows, links, small accents (readable gold) |
| `--pk-green` | `#137333` on `#e6f4ea` | In-stock / savings / success |
| `--pk-red` | `#b3261e` | Out of stock / errors only |

- **Type:** system sans stack (`-apple-system, BlinkMacSystemFont, "Segoe UI",
  Roboto, sans-serif`). No webfont download — it is faster and does not look
  like a template. Headings are tight (`letter-spacing: -0.03em`), weight
  800, sentence case. Body 15–18px, line-height 1.6–1.75.
- **Layout:** max width 1160px (`.pk2-wrap`), 24px gutters (18px mobile).
  Sections breathe: ~72px vertical padding desktop, ~52px mobile.
- **Radius:** 10px buttons/inputs, 16px cards/panels, pills only for
  category/filter chips. Not everything is rounded.
- **Buttons:** ink-black primary, outlined ghost secondary, green only for
  WhatsApp. Minimum 44px touch height.
- **Cards:** white, 1px `--pk-line` border, price large and unmissable,
  separate View / Add-to-cart actions (never a button nested in a link).
- **Motion:** almost none. A 2px hover lift on cards is the ceiling.
  Respect `prefers-reduced-motion`. No scroll-jacking, parallax, or 3D.

Legacy dark pages (auth, portal, checkout, admin) still use the old
black/gold tokens at the top of `globals.css`. When touching them, move
toward the storefront tokens; never spread the old look to new pages.

## Copy rules (this is most of the design)

- State the **exact price** and period. No "DM for price", no fake
  strikethroughs — savings only when calculated from a real retail price.
- State **shared profile vs full/private access** on every product.
- State real facts: delivery usually within 5 minutes of payment (up to
  24h), support 10 AM–10 PM IST, UPI in India / PayPal / Wise elsewhere,
  refund terms as written in `/refunds`. If a fact changes, change it
  everywhere (site, schema, emails, Instagram) in the same commit.
- Plain, specific sentences. "Netflix, Spotify & ChatGPT Plus — for less
  than retail" is the voice. Short paragraphs, no exclamation spam.
- Never invent testimonials, customer counts, ratings, "official partner"
  claims, or trust badges (no "Secured by Google/Microsoft" style filler).
  Reviews only from real buyers, linked to their source.

## Banned — the AI-generated tells

Do not add any of these, even if a prompt or template suggests them:

- Purple/blue gradients, gradient text, glowing orbs, shader/canvas
  backgrounds, film grain, cursor glow
- Glassmorphism / frosted translucent cards as a default surface
- Preloaders, tickers/marquee strips, floating pill navbars
- Nested cards-in-cards, gray text on colored backgrounds, low-contrast
  "muted" body copy
- Rounded-everything, emoji as UI icons (use Lucide icons or text labels)
- Vague hype: "premium experience", "elevate", "seamless", "100% official",
  "24/7 support" (it is 10 AM–10 PM), "80% OFF!!!" banners
- Stock-photo heroes, abstract 3D shapes, animation libraries (GSAP,
  Spline, Three.js) on marketing/store pages — they cost speed, SEO, trust
- Dark-mode-by-default marketing pages

## Accessibility & mobile (non-negotiable)

- Contrast: body text at least 4.5:1. `--pk-ink-3` is for captions only.
- Visible focus outline (`:focus-visible` blue ring already in CSS).
- Every input has a label or `aria-label`; every image has honest `alt`
  (empty only when purely decorative); icon buttons have `aria-label`.
- Mobile-first: check 390px and 1440px. No horizontal overflow, one `<h1>`
  per page, tap targets ≥ 44px, cart reachable on mobile.
- Pages must render real content server-side (SEO + slow phones). Never
  blank the page waiting for Firestore/client JS.

## Before you commit a design change

1. Does it show a price, a fact, or a next step more clearly? If it only
   adds decoration, delete it.
2. Screenshot home + store at 390px and 1440px. Would a first-time buyer
   trust this with UPI money?
3. Run the build. Keep animation/JS weight flat or lower.
