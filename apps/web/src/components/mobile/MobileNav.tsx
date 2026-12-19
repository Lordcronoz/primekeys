'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useState, useEffect } from 'react'
import { MenuToggleIcon } from '@/components/ui/menu-toggle-icon'
import { MessageSquare, LogOut, ShoppingBag } from 'lucide-react'
import { useCart } from '@/context/CartContext'
import { useRouter } from 'next/navigation'
import { CurrencyPicker } from '../Nav' // Reusing CurrencyPicker for now or we can move it too

export function MobileNav() {
  const pathname = usePathname()
  const { user, isTeam, signOut } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { totalItems, toggleCart } = useCart()
  const router = useRouter()

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href)

  const links = [
    { href: '/',             label: 'Home'       },
    { href: '/store',        label: 'Store'      },
    { href: '/guides',       label: 'Guides'     },
    { href: '/about',        label: 'About'      },
    { href: '/contact',      label: 'Contact'    },
    ...(user     ? [{ href: '/portal',       label: 'My Account' }] : []),
    ...(isTeam   ? [{ href: '/portal/admin', label: 'Admin'      }] : []),
  ]

  useEffect(() => {
    const html = document.documentElement
    if (mobileOpen) {
      html.classList.add('mobile-menu-open')
    } else {
      html.classList.remove('mobile-menu-open')
    }
    // Always clean up — safety net
    return () => { html.classList.remove('mobile-menu-open') }
  }, [mobileOpen])

  const [prevPathname, setPrevPathname] = useState(pathname)
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setMobileOpen(false)
  }

  return (
    <>
      <header style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
        padding: 0,
      }}>
        <div style={{
          width: '100%',
          height: 60,
          background: '#fbfaf7',
          borderBottom: '1px solid #e7e1d3',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 22px', boxSizing: 'border-box',
        }}>
          <Link href="/" aria-label="PrimeKeys home" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', minHeight: 44 }}>
            <span style={{ color: '#8a6d14', fontWeight: 800, fontSize: 14, letterSpacing: '0.04em' }}>PRIME</span>
            <span style={{ color: '#171512', fontWeight: 800, fontSize: 14, letterSpacing: '0.04em' }}>KEYS</span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CurrencyPicker />
            <button
              type="button"
              onClick={toggleCart}
              aria-label={totalItems > 0 ? `Open bag, ${totalItems} item${totalItems === 1 ? '' : 's'}` : 'Open bag'}
              style={{
                position: 'relative', width: 44, height: 44,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'transparent',
                border: '1px solid #e7e1d3',
                borderRadius: 8, cursor: 'pointer', color: '#171512',
              }}
            >
              <ShoppingBag size={17} />
              {totalItems > 0 && (
                <span style={{
                  position: 'absolute', top: -5, right: -5,
                  minWidth: 17, height: 17, borderRadius: 999,
                  background: '#171512', color: '#ffffff', border: '1.5px solid #fbfaf7',
                  fontSize: 10, fontWeight: 800,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  padding: '0 4px',
                }}>
                  {totalItems > 9 ? '9+' : totalItems}
                </span>
              )}
            </button>
            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMobileOpen(o => !o)}
              style={{
                width: 44, height: 44,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'transparent',
                border: '1px solid #e7e1d3',
                borderRadius: 8, cursor: 'pointer', color: '#171512',
              }}
            >
              <MenuToggleIcon open={mobileOpen} style={{ width: 18, height: 18 }} duration={300} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      <div style={{
        position: 'fixed', top: 60, left: 0, right: 0, bottom: 0,
        background: '#fbfaf7', zIndex: 99,
        padding: '24px 20px',
        display: 'flex', flexDirection: 'column',
        transition: 'all 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
        opacity: mobileOpen ? 1 : 0,
        transform: mobileOpen ? 'translateY(0)' : 'translateY(-10px)',
        pointerEvents: mobileOpen ? 'auto' : 'none',
        visibility: mobileOpen ? 'visible' : 'hidden',
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
      }}>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {links.map(link => (
            <Link key={link.href} href={link.href} aria-current={isActive(link.href) ? 'page' : undefined} style={{
              textDecoration: 'none', fontSize: 24, fontWeight: 700,
              color: isActive(link.href) ? '#8a6d14' : '#171512',
              padding: '12px 0', borderBottom: '1px solid #e7e1d3',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              {link.label}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ opacity: 0.3 }}>
                <path d="M9 18l6-6-6-6"/>
              </svg>
            </Link>
          ))}
        </nav>

        <div style={{ marginTop: 'auto', paddingTop: 40, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {!user ? (
            <Link href="/auth" style={{
              height: 54, borderRadius: 980, background: '#171512', color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 16, fontWeight: 700, textDecoration: 'none',
            }}>
              Sign In
            </Link>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px', background: '#ffffff', border: '1px solid #e7e1d3', borderRadius: 16 }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#8a6d14', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 700, color: '#fff' }}>
                  {(user.displayName || user.email || 'U')[0].toUpperCase()}
                </div>
                <div>
                  <p style={{ fontSize: 16, fontWeight: 600, color: '#171512' }}>{user.displayName || user.email?.split('@')[0]}</p>
                  <p style={{ fontSize: 13, color: '#4c4740' }}>{user.email}</p>
                </div>
              </div>
              <button
                onClick={async () => { await signOut(); router.push('/') }}
                style={{
                  height: 54, borderRadius: 980, background: '#fdecea', color: '#b3261e',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  fontSize: 16, fontWeight: 600, border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                }}
              >
                <LogOut size={18} />
                Sign Out
              </button>
            </>
          )}
          <a href="https://wa.me/918111956481" target="_blank" rel="noreferrer" style={{
            height: 54, borderRadius: 980, background: 'transparent', color: '#171512',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            fontSize: 16, fontWeight: 500, textDecoration: 'none', border: '1px solid #e7e1d3',
          }}>
            <MessageSquare size={18} />
            Contact Support
          </a>
        </div>
      </div>
    </>
  )
}
