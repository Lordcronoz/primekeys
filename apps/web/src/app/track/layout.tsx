import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Track your order | PRIMEKEYS',
  description: 'Check the status of your PrimeKeys order with your order ID and email.',
  robots: { index: false, follow: false },
}

export default function TrackLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
