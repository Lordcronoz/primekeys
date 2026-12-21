import Link from 'next/link'
import { GuideShell, guideMetadata } from '@/components/GuideShell'

export const metadata = guideMetadata('shared-subscription-etiquette')

export default function Page() {
  return (
    <GuideShell slug="shared-subscription-etiquette">
      <h2>How a shared profile actually works</h2>
      <p>
        With a shared plan, the seller holds one premium account and assigns each
        customer a profile on it. You sign in with the credentials you are sent,
        pick your assigned profile, and use the service from there. Where the
        service supports profiles, your history, watchlist, or saved items sit
        inside your profile, separate from the other people on the account. The
        saving comes from splitting one account across several customers, which
        is also why the account itself is not yours to manage.
      </p>
      <p>
        Not every discounted plan is shared, and the access type differs by
        product. In our <Link href="/store">store</Link>, for example, the{' '}
        <Link href="/store/netflix">Netflix plan</Link> is marked as a shared
        profile. For any other product, read the description on its page, and if
        it is not clear, ask before paying. Our{' '}
        <Link href="/guides/shared-vs-private-subscriptions">shared vs private guide</Link>{' '}
        explains the difference in full.
      </p>

      <h2>The do not touch list</h2>
      <p>
        These actions affect everyone on the account, not just you, and sellers
        treat them as breaking the plan terms:
      </p>
      <ul>
        <li><strong>Do not change the account password or email.</strong> That locks out every other customer and the seller. It is the fastest way to lose your own access.</li>
        <li><strong>Do not change or add a profile PIN, and do not rename your profile.</strong> The profile name is how the seller knows which profile is yours. Renaming it, or locking it with a PIN nobody else knows, creates a support problem out of nothing.</li>
        <li><strong>Do not delete profiles or add new ones.</strong> Every profile on the account belongs to someone who paid for it.</li>
        <li><strong>Do not change the plan, billing, or account settings,</strong> and do not use any &ldquo;sign out of all devices&rdquo; option. That signs out strangers who did nothing wrong.</li>
        <li><strong>Do not share the credentials further.</strong> Passing the login to friends or family, or using more screens than your plan allows, is not included in what you bought.</li>
      </ul>
      <p>
        If you want your name or a PIN on the profile, ask support first.
        Sometimes it is fine, but it is the seller&apos;s call, because the seller
        answers to everyone else on the account.
      </p>

      <h2>What to do instead when something looks wrong</h2>
      <p>
        If your profile is missing, someone else&apos;s history appears in it, or
        premium features disappear, do not try to fix the account yourself.
        Screenshot what you see and message support with your order details.
        Changing settings to &ldquo;repair&rdquo; shared access usually makes it worse and
        can void your cover. Support hours are 10 AM to 10 PM IST.
      </p>

      <h2>If premium stops working early</h2>
      <p>
        Shared accounts occasionally hit problems that are not your fault: a
        login stops working, a profile is removed by the service, or premium
        drops off the account. When that happens at PrimeKeys, message us and we
        fix it, which may mean moving you to a replacement profile or account,
        and we add back the days you lost. Once a subscription is delivered, we
        do not offer refunds, and the fix plus added days is the remedy, as set
        out in the <Link href="/refunds">refund policy</Link>. That cover depends
        on the account being left as it was handed to you, which is another
        reason for the list above.
      </p>

      <h2>Shared or private: choosing honestly</h2>
      <p>
        Choose shared when the service is mainly for watching or listening, your
        profile holds nothing sensitive, and the lower price matters more than
        control. That is most <Link href="/store/category/streaming">streaming</Link>{' '}
        and <Link href="/store/category/music">music</Link> plans for most people.
        Lean private, where a product offers it, when the account holds your
        work, your identity, or files you cannot afford to lose access to, which
        is more common with <Link href="/store/category/ai">AI tools</Link> and{' '}
        <Link href="/store/category/productivity">productivity</Link> plans. A
        private plan costs more because nobody splits it with you, and in return
        the account settings are yours.
      </p>
      <p>
        If you are unsure which kind a product is, ask on WhatsApp before paying.
        New to buying this way? Start with one month and see how delivery and
        support feel before committing to longer.
      </p>

      <h2>Common questions</h2>
      <h3>Can I put my own name on my profile?</h3>
      <p>
        Ask support first. The profile name is how we track which profile belongs
        to which customer, so an unannounced rename can look like a missing
        profile and slow down any fix you need later.
      </p>
      <h3>Someone else seems to be using my profile. What should I do?</h3>
      <p>
        Screenshot what you see and message support. Do not delete the profile,
        change the PIN, or change the password to push them out. Those moves
        affect the whole account, and we would rather sort out the assignment
        cleanly.
      </p>
      <h3>Can I share my login with family?</h3>
      <p>
        Only if your plan says so. A shared profile is sold for the use described
        on the product page, and passing credentials on, or using extra screens
        beyond the plan, can void your cover if something stops working. If you
        need access for more people, ask us what the right plan is before
        sharing anything.
      </p>
    </GuideShell>
  )
}
