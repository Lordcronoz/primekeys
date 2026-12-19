import Link from 'next/link'
import { GuideShell, guideMetadata } from '@/components/GuideShell'

export const metadata = guideMetadata(
  'buying-subscriptions-from-india',
  'Buying Subscriptions from India (and from Abroad)',
  'How payment and delivery work at PrimeKeys: UPI in India, PayPal or Wise worldwide, credentials on WhatsApp usually within 5 minutes, and what happens if access stops working.',
)

export default function Page() {
  return (
    <GuideShell
      slug="buying-subscriptions-from-india"
      title="Buying subscriptions from India (and from abroad)"
      intro="PrimeKeys is based in Kerala, India, and sells worldwide. This page explains exactly how payment, delivery and support work, so there are no surprises after you pay."
    >
      <h2>Paying from India</h2>
      <p>
        Prices in the <Link href="/store">store</Link> are shown in rupees by
        default, and payment is by UPI. Pick a plan and duration — 1, 3, 6 or 12
        months, with longer plans cheaper per month — then check out or order on
        WhatsApp. If you want to confirm stock before paying, message us first; that
        is normal and we do not mind.
      </p>

      <h2>Paying from outside India</h2>
      <p>
        Use the currency picker in the top bar to see prices in USD, AED, GBP, EUR
        and other supported currencies. International payment is by PayPal or Wise.
        Delivery is digital, so your location does not change what you receive — you
        just need a WhatsApp number we can send credentials to.
      </p>

      <h2>How WhatsApp delivery works</h2>
      <ol>
        <li>Your payment is confirmed.</li>
        <li>We send your login credentials or profile-access details to your WhatsApp number, usually within 5 minutes.</li>
        <li>You sign in and start using the plan. In exceptional cases delivery can take up to 24 hours — and if we miss that, you get a full refund.</li>
      </ol>
      <p>
        Full details are on the <Link href="/shipping">delivery policy page</Link>.
        Keep the WhatsApp message with your credentials; it is also the fastest way
        to reach support about that order.
      </p>

      <h2>If something stops working</h2>
      <p>
        Message us on WhatsApp with your order details. We replace or restore access
        first; if that is not possible, the <Link href="/refunds">refund policy</Link>{' '}
        provides a pro-rated refund for the remaining days. Two things void that
        cover: changing the password or email on shared access, and sharing the
        credentials further against the plan terms. Support hours are 10 AM to 10 PM
        IST, every day, on WhatsApp and at admin@primekeys.app.
      </p>

      <h2>Choosing a duration</h2>
      <p>
        First order with us? Take 1 month and see how delivery and support feel.
        Returning customers usually save more with 6 or 12 months — the per-month
        price on each product page shows the difference. Either way, read whether
        the plan is a shared profile or private access first; our{' '}
        <Link href="/guides/shared-vs-private-subscriptions">shared vs private guide</Link>{' '}
        explains the trade-off in plain language.
      </p>
    </GuideShell>
  )
}
