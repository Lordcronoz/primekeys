import Link from 'next/link'
import { GuideShell, guideMetadata } from '@/components/GuideShell'

export const metadata = guideMetadata(
  'shared-vs-private-subscriptions',
  'Shared vs Private Subscriptions: What You Are Actually Buying',
  'Why discounted Netflix, Spotify and ChatGPT Plus plans cost less: shared profile vs private account explained, what each can do, and questions to ask before paying.',
)

export default function Page() {
  return (
    <GuideShell
      slug="shared-vs-private-subscriptions"
      title="Shared vs private subscriptions: what you are actually buying"
      intro="Almost every discounted subscription is cheaper for one of two reasons: you are sharing an account with other people, or the plan comes from a cheaper region or bundle. Neither is automatically bad — but you should know which one you are paying for."
    >
      <h2>Shared profile access</h2>
      <p>
        With a shared plan, the seller holds a premium account and gives you one
        profile on it — for example, your own Netflix profile with your own watchlist
        and recommendations, on an account other customers also use. This is how a
        plan that retails for several hundred rupees can sell for far less: the cost
        is split.
      </p>
      <p>What shared access usually means in practice:</p>
      <ul>
        <li>You sign in with credentials the seller sends you, and use your assigned profile.</li>
        <li>Your watch history, playlists or saved items stay separate from other profiles.</li>
        <li>You cannot change the account password or email — doing so locks everyone else out, and sellers treat it as a terms violation.</li>
        <li>If the account has a problem, the seller moves you to a replacement account. That is why the replacement policy matters more than the price.</li>
      </ul>

      <h2>Private or full account access</h2>
      <p>
        A private plan is an account that is yours for the duration — you may be able
        to set your own password, and nobody else uses it. It costs more because the
        seller cannot split it. For tools tied to your identity or work, such as{' '}
        <Link href="/store/linkedin">LinkedIn Premium</Link> or{' '}
        <Link href="/store/canva">Canva Pro</Link>, ask specifically how activation
        works with your existing account before paying.
      </p>

      <h2>How PrimeKeys labels this</h2>
      <p>
        Every product page in our <Link href="/store">store</Link> describes the
        access type in its description — for example, our{' '}
        <Link href="/store/netflix">Netflix plan</Link> is a shared profile on a
        premium account. If a description is ever unclear, ask on WhatsApp before
        paying and we will answer plainly. We would rather lose a sale than sell you
        the wrong thing.
      </p>

      <h2>Five questions to ask any seller</h2>
      <ol>
        <li>Is this a shared profile or my own account?</li>
        <li>What quality or plan tier is it (for example, Netflix 4K vs HD)?</li>
        <li>If the login stops working mid-plan, do you replace it, and how fast?</li>
        <li>If you cannot replace it, do I get a refund for the remaining days?</li>
        <li>What actions void my replacement — changing password, sharing further, changing email?</li>
      </ol>
      <p>
        Our answers are in writing: delivery on WhatsApp usually within 5 minutes, a
        full refund if we cannot deliver within 24 hours, and replacement-first cover
        if access stops working — see the <Link href="/refunds">refund policy</Link>{' '}
        for the exact terms and exclusions.
      </p>

      <h2>Which should you choose?</h2>
      <p>
        For streaming and music, a shared profile is usually all you need, and the
        saving is real. For work tools or anything holding your personal data, weigh
        the saving against control of the account. And whatever you choose, start
        with a 1-month plan from a seller you have not used before. A legitimate
        seller will never pressure you into a year upfront.
      </p>
    </GuideShell>
  )
}
