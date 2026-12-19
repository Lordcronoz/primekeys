import type { Metadata } from 'next'

// Checkout pages get their own minimal layout — no nav, no footer (ShellWrapper).
export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false, follow: false },
}

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
