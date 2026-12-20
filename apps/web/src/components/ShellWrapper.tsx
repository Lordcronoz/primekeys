'use client'
import { usePathname } from 'next/navigation'
import { Nav } from '@/components/Nav'
import { MobileNav } from '@/components/mobile/MobileNav'
import Footer from '@/components/Footer'
import { useState, useEffect } from 'react'

const NO_SHELL_ROUTES = ['/checkout']

export function ShellWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const bare = NO_SHELL_ROUTES.some(r => pathname.startsWith(r))
  const [isMobile, setIsMobile] = useState(false)

  // Capture a referral code from the landing URL so checkout can
  // prefill and validate it later, even if the visitor browses first.
  useEffect(() => {
    try {
      const ref = new URLSearchParams(window.location.search).get('ref')
      if (ref && /^[A-Za-z0-9_-]{3,20}$/.test(ref.trim())) {
        localStorage.setItem('pk-ref-code', ref.trim().toUpperCase())
      }
    } catch {}
  }, [pathname])

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768 || window.matchMedia('(pointer: coarse)').matches)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  if (bare) {
    return <main style={{ background: 'var(--pk-paper)', color: 'var(--pk-ink)', minHeight: '100vh' }}>{children}</main>
  }

  return (
    <>
      {isMobile ? <MobileNav /> : <Nav />}
      <main className="pt-[60px]" style={{ background: 'var(--pk-paper)', color: 'var(--pk-ink)' }}>{children}</main>
      <Footer />
    </>
  )
}
