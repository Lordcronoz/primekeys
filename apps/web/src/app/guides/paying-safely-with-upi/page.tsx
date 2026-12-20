import Link from 'next/link'
import { GuideShell, guideMetadata } from '@/components/GuideShell'

export const metadata = guideMetadata('paying-safely-with-upi')

export default function Page() {
  return (
    <GuideShell slug="paying-safely-with-upi">
      <h2>Check the name before you pay</h2>
      <p>
        When you enter a UPI ID or scan a QR code, your UPI app shows the name
        registered to that account before you confirm. Read that name. It should
        be the seller you think you are paying, or a name the seller has told you
        to expect. If it is a stranger, a different business, or a random personal
        name nobody mentioned, stop. Message the seller and ask them to explain
        before any money moves, not after.
      </p>
      <p>
        Two more checks take seconds. First, the amount on the confirmation
        screen should match your order total exactly, not a rounded up figure and
        not a small &ldquo;verification&rdquo; amount. Second, pay only the UPI ID given
        during checkout or in your order confirmation. If someone messages you a
        different UPI ID at the last minute and asks you to use that one instead,
        treat it as a red flag and confirm through the seller&apos;s normal channel
        first. Our <Link href="/guides/how-to-avoid-subscription-scams">guide to avoiding subscription scams</Link>{' '}
        covers the wider pattern behind tricks like that.
      </p>

      <h2>Never share an OTP or your UPI PIN</h2>
      <p>
        No seller needs your OTP, your UPI PIN, or your bank password to receive
        a payment or deliver a subscription. Your PIN only approves money leaving
        your account. Receiving money never requires a PIN, so a &ldquo;collect
        request&rdquo; asking for your PIN to credit a refund is asking you to send
        money, whatever the message around it says. If anyone asks for a code
        sent to your phone, end the conversation and contact the seller through
        the number or email on their website.
      </p>

      <h2>Keep the screenshot and the UTR</h2>
      <p>
        After paying, your UPI app shows a success screen with a reference
        number, often labelled UTR or transaction ID. It is usually 12 digits.
        Screenshot that screen and note the UTR before you close the app. That
        number is the proof that ties your payment to your order, and it is what
        support will ask for if anything needs checking.
      </p>
      <p>
        At PrimeKeys, checkout asks you to enter that UTR after paying, and we
        verify it against our bank records, by hand, during support hours, 10 AM
        to 10 PM IST. Once payment is confirmed, delivery is usually within 5
        minutes, up to 24 hours in exceptional cases. Keep the screenshot until
        your subscription is delivered and working.
      </p>

      <h2>Money debited, but the order still says pending</h2>
      <p>
        This is the moment people panic and pay a second time. Do not. A pending
        order usually means the seller has not matched your payment yet, not that
        the payment failed. Work through it in this order:
      </p>
      <ol>
        <li>Open your UPI or bank app and check the transaction status: success, pending, or failed.</li>
        <li>If it shows success, send the seller your order ID, the amount, the time of payment, and the UTR. That is everything needed to find the payment.</li>
        <li>If it shows pending or failed but money left your account, wait and watch your bank balance. Banks often reverse such debits on their own. Sending the seller the UTR still helps, because they can confirm whether anything reached them.</li>
        <li>Only pay again if the seller confirms in writing that no payment arrived and your bank shows the first attempt failed or reversed.</li>
      </ol>
      <p>
        With us, the <Link href="/track">order tracking page</Link> shows where
        things stand, using your order ID and checkout email. &ldquo;Verifying
        payment&rdquo; means we have your UTR and are checking it. If it has been a
        while within support hours, message us on WhatsApp rather than paying
        again.
      </p>

      <h2>One honest note about refunds</h2>
      <p>
        Once a subscription is delivered, we do not offer refunds. That is stated
        in our <Link href="/refunds">refund policy</Link> and it is worth knowing
        before you pay, not after. It is also why the checks above matter: the
        right UPI ID, the right amount, and the UTR kept safe. If premium stops
        working early after delivery, we fix it and add back the days you lost.
        If a payment cannot be verified, message support with your UTR and we
        will work through it with you.
      </p>

      <h2>Common questions</h2>
      <h3>I paid the wrong UPI ID. Can the seller pull it back?</h3>
      <p>
        No seller can pull money back from an account they do not control.
        Contact your bank or UPI app support quickly and give them the UTR, then
        tell the seller, so they are not waiting for a payment that went
        elsewhere.
      </p>
      <h3>The amount I paid does not match the order. What now?</h3>
      <p>
        Do not send a second payment to make up the difference yet. Send support
        the UTR and amount paid, and let us match it to the order first. Two
        unmatched payments are harder to sort out than one.
      </p>
      <h3>How long does UPI verification take at PrimeKeys?</h3>
      <p>
        We verify UTRs by hand during support hours, 10 AM to 10 PM IST. After
        payment is confirmed, delivery is usually within 5 minutes, and up to 24
        hours in exceptional cases. Paying outside India instead? Our{' '}
        <Link href="/guides/buying-subscriptions-from-india">guide to buying from India and abroad</Link>{' '}
        explains PayPal and Wise payment, and the{' '}
        <Link href="/store">store</Link> shows current prices before you commit to
        anything.
      </p>
    </GuideShell>
  )
}
