# PrimeKeys design rules

**Read this before editing any PrimeKeys page, component, email, or social
graphic. It applies to humans and AI coding tools alike.**

PrimeKeys sells discounted digital subscriptions. Buyers are often wary of
scams, so the design's job is not to look impressive, it is to look
**specific, honest, and run by a real person**. Real prices, real terms, and
plain words beat gradients and hype every time.

**Direction (Aaron, 2026-12-19): minimal and premium, lots of empty
space.** He rejected the first rebuild's hero as clutter, headline +
paragraph + two buttons + checkmarks + price panel + facts strip all
competing in one viewport. When in doubt, remove. Empty space is the
premium signal; a page that explains everything at once reads as a notice
board, not a store.

## The look (storefront: home, store, category, product, guides)

Defined in `apps/web/src/app/globals.css` under the `pk2` classes, with
the minimal-premium `pk3` layer overriding where calmer. Reuse those
classes/tokens; do not invent a parallel system.

| Token | Value | Use |
|---|---|---|
| `--pk-paper` | `#fbfaf7` | Page background (warm paper, not pure white) |
| `--pk-paper-2` | `#f4f1ea` | Subtle panels, logo tiles |
| `--pk-ink` | `#171512` | Headings, primary buttons, nav |
| `--pk-ink-2` | `#4c4740` | Body text |
| `--pk-ink-3` | `#6f6a61` | Captions, meta (never body copy) |
| `--pk-line` | `#e7e1d3` | Borders/dividers |
| `--pk-card` | `#ffffff` | Cards on paper |
| `--pk-gold-dark` | `#8a6d14` | Eyebrows, links, small accents (readable gold) |
| `--pk-green` | `#137333` on `#e6f4ea` | In-stock / savings / success |
| `--pk-red` | `#b3261e` | Out of stock / errors only |

- **Type:** system sans stack (`-apple-system, BlinkMacSystemFont, "Segoe UI",
  Roboto, sans-serif`). No webfont download, it is faster and does not look
  like a template. Headings are tight (`letter-spacing: -0.035em`), weight
  700, sentence case. Hero H1 up to 76px, centered, one idea. Body
  15–18px, line-height 1.6–1.75.
- **Layout:** max width 1120px (`.pk2-wrap`), 28px gutters (22px mobile).
  Sections breathe: 72–120px vertical padding, separated by air and at
  most one thin `--pk-line` divider, never stacked boxes.
- **Radius:** pill (980px) buttons/inputs, 20px cards. Calm, not bubbly.
- **Buttons:** ONE primary CTA per viewport (ink-black pill). Secondary
  actions are quiet text links with an arrow, not competing buttons.
  Minimum 44px touch height.
- **Cards:** white, 1px `--pk-line` border, generous padding (30px),
  no shadow, no tag chips, no compare boxes. Logo, name, one line,
  price, actions. Savings as one quiet line of text.
- **Nav:** light paper bar, ink text, gold wordmark accent. The dark
  footer is the single dark anchor; do not add dark hero/CTA boxes.
- **Motion:** almost none. A 2px hover lift on cards is the ceiling.
  Respect `prefers-reduced-motion`. No scroll-jacking, parallax, or 3D.

**Dark theme:** toggle in nav (desktop and mobile), respects system
preference first, persists in localStorage (`pk-theme`), set before paint
by the inline script in `layout.tsx` so there is no flash. Dark is a
true neutral charcoal, NOT a dark version of the warm light theme:
Aaron rejected the first warm-brown dark (`#14120f` paper, beige text)
as cheap on 2026-12-19. Dark tokens live under
`:root[data-theme='dark']` in globals.css: paper `#0a0a0b`,
paper-2 `#131315`, card `#17171a`, ink `#f5f5f7`, ink-2 `#d1d1d6`,
ink-3 `#98989f`, line `#26262a`, line-strong `#3a3a3f`, gold
`#c9a86a` (muted champagne, tiny accents only: eyebrows, wordmark,
links), on-primary `#0a0a0b`. Status colors are neutral-dark tints
(green `#30d158` on `#12291a`, red `#ff8a80` on `#2c1512`). No brown,
beige, or warm-gray cast anywhere in dark; if a dark surface looks
sepia, it is wrong. Always use the `--pk-*` variables for color in
components, never hardcode palette hexes or light tints, or the surface
will not flip. Footer stays near-black in both themes. Emails stay
light. Brand logos are official app-icon artwork (sources in
`lib/brandLogos.ts`), full-bleed in their tiles, fine on dark.

Every surface now uses this system, storefront, product, guides, legal,
about/contact, cart, checkout, auth, portal, admin (denser, same palette),
footer (the one dark anchor), and email templates. The legacy tokens at
the top of `globals.css` were flipped to the paper palette, so old
`var(--bg)`-style code renders light; use the theme tokens above.
New patterns from the full-site pass: form inputs are white with a 1px
`--pk-line` border, 12px radius, 48px height, visible labels; step
indicators are quiet underlined text, not numbered gradient circles;
status is plain colored text or a soft tint, never a glowing badge;
modals/drawers use a plain dim overlay, no blur.

## Copy rules (this is most of the design)

- State the **exact price** and period. No "DM for price", no fake
  strikethroughs, savings only when calculated from a real retail price.
- State **shared profile vs full/private access** on every product.
- State real facts: delivery usually within 5 minutes of payment (up to
  24h), support 10 AM–10 PM IST, UPI in India / PayPal / Wise elsewhere,
  refund terms as written in `/refunds`. If a fact changes, change it
  everywhere (site, schema, emails, Instagram) in the same commit.
- No em dashes in copy, anywhere (site, emails, metadata, guides). Aaron
  flagged them as an AI tell on 2026-12-19. Use commas, periods, or hyphens.
- Refund policy (Aaron, 2026-12-19): no refunds once a subscription is
  delivered, in any case. If premium stops working early, we fix it and
  add back the days lost. State it calmly and consistently everywhere.
- Plain, specific sentences. "Netflix, Spotify & ChatGPT Plus, for less
  than retail" is the voice. Short paragraphs, no exclamation spam.
- Never invent testimonials, customer counts, ratings, "official partner"
  claims, or trust badges (no "Secured by Google/Microsoft" style filler).
  Reviews only from real buyers, linked to their source.

## Banned, the AI-generated tells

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
  Spline, Three.js) on marketing/store pages, they cost speed, SEO, trust
- Dark-mode-by-default marketing pages (dark is a user toggle, not default)

## Accessibility & mobile (non-negotiable)

- Contrast: body text at least 4.5:1. `--pk-ink-3` is for captions only.
- Visible focus outline (`:focus-visible` blue ring already in CSS).
- Every input has a label or `aria-label`; every image has honest `alt`
  (empty only when purely decorative); icon buttons have `aria-label`.
- Mobile-first: check 390px and 1440px. No horizontal overflow, one `<h1>`
  per page, tap targets ≥ 44px, cart reachable on mobile.
- Pages must render real content server-side (SEO + slow phones). Never
  blank the page waiting for Firestore/client JS.

## Anti-clutter rules (hard limits)

- **Hero:** one headline, one supporting line, one primary button.
  WhatsApp may appear only as a quiet text link. No price panels,
  checkmark lists, badge rows, or facts strips in the first viewport.
- **Per viewport:** one idea. If two sections compete, merge or cut one.
  Trust facts (delivery/payment/refund/hours) live in ONE quiet section
  low on the page, as divider rows, not repeated in hero, strip, and CTA.
- **Whitespace minimums:** hero ≥96px top/bottom desktop (≥72px mobile);
  sections ≥72px vertical padding; ≥40px between a heading and its
  content grid. If it feels empty, it is probably right.
- **Boxes:** a border must earn its place. Prefer dividers and space.
  Never nest a card inside a card/panel.
- **Copy per element:** card descriptions one line (clamped), step text
  ≤2 short sentences, section intros ≤3 lines. Long explanations belong
  in guides/FAQ, linked, not pasted onto the homepage.
- **Mobile** is not a squeezed desktop: single-column cards, full-width
  primary CTA, same whitespace ratios.

## Before you commit a design change

1. Does it show a price, a fact, or a next step more clearly? If it only
   adds decoration, delete it.
2. Count the elements in the first viewport. More than headline + line +
   button (+ quiet link) means clutter, cut.
3. Screenshot home + store at 390px and 1440px. Would a first-time buyer
   trust this with UPI money? Does it feel calm?
4. Run the build. Keep animation/JS weight flat or lower.
