import Link from 'next/link'
import { GuideShell, guideMetadata } from '@/components/GuideShell'

export const metadata = guideMetadata(
  'how-to-avoid-subscription-scams',
  'How to Avoid Subscription Scams',
  'Red flags when buying cheap Netflix, Spotify or ChatGPT Plus subscriptions: no prices shown, pressure to pay for a year, no refund policy — and how to test a seller safely.',
)

export default function Page() {
  return (
    <GuideShell
      slug="how-to-avoid-subscription-scams"
      title="How to avoid subscription scams"
      intro="Cheap subscription sellers range from real small businesses to accounts that vanish after your UPI payment. The difference is usually visible before you pay, if you know what to look for."
    >
      <h2>Red flags</h2>
      <ul>
        <li><strong>No prices anywhere.</strong> &ldquo;DM for price&rdquo; lets a scammer quote whatever they think you will pay, and leaves you no proof of what was promised.</li>
        <li><strong>Pressure to buy long durations.</strong> A year upfront at a price that seems impossible is how scammers maximise one payment before disappearing.</li>
        <li><strong>No written refund or replacement policy.</strong> Logins do occasionally stop working. A real seller has already decided what happens then, and publishes it.</li>
        <li><strong>Payment only to a personal account with no invoice or order record.</strong> You want something — an order page, an email, a receipt — tying your payment to what you bought.</li>
        <li><strong>Fake urgency.</strong> Countdown timers and &ldquo;only 2 left&rdquo; on a digital product are theatre. Stock can run out, but honest sellers just say &ldquo;out of stock&rdquo;.</li>
        <li><strong>Reviews that all sound the same.</strong> Perfect ratings with generic praise and no specifics are usually bought or invented.</li>
      </ul>

      <h2>Signs of a real seller</h2>
      <ul>
        <li>Prices, durations and access type (shared profile vs private account) stated upfront — our <Link href="/guides/shared-vs-private-subscriptions">shared vs private guide</Link> explains why this matters.</li>
        <li>A support channel with stated hours, answered by a person who can discuss your specific order.</li>
        <li>Policies you can read before paying: delivery, refunds, terms. Ours are linked in the footer of every page.</li>
        <li>Consistent identity across the website, social profiles and payment details.</li>
      </ul>

      <h2>Test any new seller with one month</h2>
      <p>
        The safest first purchase is always the shortest duration. Pay for one month,
        check that delivery arrives when promised, that the plan quality matches the
        description, and that support answers when you message them. Only then
        consider 3, 6 or 12 months for the lower per-month price. This applies to us
        too — our plans start at 1 month for exactly this reason.
      </p>

      <h2>If a login stops working</h2>
      <p>
        Message the seller first, with your order details and a screenshot of the
        error. Do not change passwords or emails trying to fix shared access
        yourself; that can void your replacement. At PrimeKeys, if access stops
        working and we cannot replace or restore it, the{' '}
        <Link href="/refunds">refund policy</Link> covers a pro-rated refund for the
        remaining days. If we cannot deliver a new order within 24 hours of payment,
        the refund is in full.
      </p>

      <h2>The short version</h2>
      <p>
        Prices upfront, short first purchase, written policies, a support number
        that answers. If a seller fails two of those, walk away — the saving is not
        worth it. You can check how we measure up in the{' '}
        <Link href="/store">store</Link> and on our <Link href="/about">about page</Link>.
      </p>
    </GuideShell>
  )
}
