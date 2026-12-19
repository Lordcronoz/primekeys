'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useCurrency } from '@/context/CurrencyContext'
import { useCart } from '@/context/CartContext'
import { REGIONS, CURRENCIES, REGION_TO_CURRENCY } from '@primekeys/shared'
import { useState, useRef, useEffect } from 'react'
import { useScroll } from '@/components/ui/use-scroll'
import { UserProfileDropdown } from '@/components/ui/user-profile-dropdown'
import { MessageSquare, Settings, LogOut, User, ShoppingBag } from 'lucide-react'
import { useRouter } from 'next/navigation'

export function CurrencyPicker() {
  const { region, currencyCode, setRegion } = useCurrency()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const currentCurrency = CURRENCIES[currencyCode]

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false); setSearch('')
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const filtered = REGIONS.filter(r =>
    r.name.toLowerCase().includes(search.toLowerCase()) ||
    (REGION_TO_CURRENCY[r.code] || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div ref={ref} style={{ position: 'relative', flexShrink: 0 }}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Currency: ${currencyCode}. Change country or currency`}
        onClick={() => { setOpen(o => !o); setSearch('') }}
        style={{
          display: 'flex', alignItems: 'center', gap: 5,
          height: 36, padding: '0 12px',
          background: open ? 'rgba(212,175,55,0.12)' : 'rgba(255,255,255,0.05)',
          border: open ? '1px solid rgba(212,175,55,0.4)' : '1px solid rgba(255,255,255,0.1)',
          borderRadius: 980, color: '#f5f5f7', fontSize: 12, fontWeight: 500,
          cursor: 'pointer', transition: 'all 0.2s', fontFamily: 'inherit',
        }}
      >
        <span style={{ color: '#D4AF37', fontWeight: 700 }}>{currentCurrency?.flag} {currencyCode}</span>
        <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
          style={{ opacity: 0.4, transform: open ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }}>
          <path d="M6 9l6 6 6-6"/>
        </svg>
      </button>

      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 8px)', right: 0,
          width: 230,
          background: 'rgba(14,14,16,0.98)',
          border: '1px solid rgba(255,255,255,0.1)', borderRadius: 14,
          boxShadow: '0 20px 60px rgba(0,0,0,0.7)', zIndex: 9999,
          overflow: 'hidden',
        }}>
          <div style={{
            padding: '10px 10px 6px',
            position: 'sticky', top: 0,
            background: 'rgba(14,14,16,0.98)',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            zIndex: 1,
          }}>
            <input
              autoFocus
              type="search"
              aria-label="Search country"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search country..."
              style={{
                width: '100%', height: 32, padding: '0 10px',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 8, color: '#f5f5f7', fontSize: 12,
                outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
              }}
            />
          </div>

          <div style={{ maxHeight: 240, overflowY: 'auto', overflowX: 'hidden', padding: '4px 6px 8px' }}>
            {filtered.length === 0 ? (
              <div style={{ padding: 16, textAlign: 'center', color: '#555', fontSize: 12 }}>No results</div>
            ) : filtered.map(r => {
              const currCode = REGION_TO_CURRENCY[r.code] || 'INR'
              const curr = CURRENCIES[currCode]
              const isSelected = r.code === region
              return (
                <button
                  key={r.code}
                  onClick={() => { setRegion(r.code); setOpen(false); setSearch('') }}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 8px', borderRadius: 8, border: 'none',
                    background: isSelected ? 'rgba(212,175,55,0.1)' : 'transparent',
                    cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
                    transition: 'background 0.12s',
                  }}
                  onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.05)' }}
                  onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
                >
                  <span style={{ fontSize: 14 }}>{curr?.flag}</span>
                  <span style={{ flex: 1, fontSize: 12, color: isSelected ? '#f5f5f7' : '#a1a1a6', fontWeight: isSelected ? 600 : 400 }}>
                    {r.name}
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: isSelected ? '#D4AF37' : '#444' }}>{currCode}</span>
                  {isSelected && (
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" strokeWidth="3">
                      <path d="M20 6L9 17l-5-5"/>
                    </svg>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export function Nav() {
  const pathname = usePathname()
  const { user, isTeam, signOut } = useAuth()
  useScroll(40)
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { totalItems, toggleCart } = useCart()

  const dropdownActions = [
    { icon: MessageSquare, label: 'Support', onClick: () => window.open('https://wa.me/918111956481', '_blank') },
    { icon: Settings,      label: 'Settings', onClick: () => router.push('/portal?tab=settings') },
    { icon: User,          label: 'Profile',  onClick: () => router.push('/portal?tab=profile')  },
  ]

  const dropdownMenu = [
    { icon: User,     label: 'Account Settings', hasArrow: true, onClick: () => router.push('/portal?tab=settings')     },
    { icon: Settings, label: 'Preferences',       hasArrow: true, onClick: () => router.push('/portal?tab=preferences') },
    { icon: LogOut,   label: 'Sign Out', isDestructive: true, onClick: async () => { await signOut(); router.push('/') } },
  ]

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href)

  const links = [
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
    return () => { html.classList.remove('mobile-menu-open') }
  }, [mobileOpen])

  const [prevPathname, setPrevPathname] = useState(pathname)
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setMobileOpen(false)
  }

  return (
    <header style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
      padding: 0,
    }}>
      <div className="pk-nav-inner" style={{
        width: '100%',
        height: 52,
        background: '#111110',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 20px', boxSizing: 'border-box',
      }}>
        <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
          <span style={{ color: '#D4AF37', fontWeight: 800, fontSize: 14, letterSpacing: '-0.02em' }}>PRIME</span>
          <span style={{ color: '#fff', fontWeight: 800, fontSize: 14, letterSpacing: '-0.02em' }}>KEYS</span>
        </Link>

        {/* Desktop center links */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: 32, position: 'absolute', left: '50%', transform: 'translateX(-50%)' }}
          className="hidden-mobile">
          {links.map(link => (
            <Link key={link.href} href={link.href} aria-current={isActive(link.href) ? 'page' : undefined} style={{
              textDecoration: 'none', fontSize: 13.5, padding: '10px 2px',
              color: isActive(link.href) ? '#fff' : 'rgba(255,255,255,0.78)', fontWeight: isActive(link.href) ? 700 : 500,
              transition: 'color 0.2s', letterSpacing: '-0.01em',
            }}>
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <CurrencyPicker />

          {/* Cart bag icon */}
          <button
            type="button"
            id="nav-cart-btn"
            aria-label={totalItems > 0 ? `Open bag, ${totalItems} item${totalItems === 1 ? '' : 's'}` : 'Open bag'}
            onClick={toggleCart}
            style={{
              position: 'relative',
              width: 38, height: 38,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: totalItems > 0 ? 'rgba(212,175,55,0.1)' : 'rgba(255,255,255,0.05)',
              border: totalItems > 0 ? '1px solid rgba(212,175,55,0.35)' : '1px solid rgba(255,255,255,0.1)',
              borderRadius: 8, cursor: 'pointer',
              color: totalItems > 0 ? '#D4AF37' : '#a1a1a6',
              transition: 'all 0.2s',
              flexShrink: 0,
            }}
          >
            <ShoppingBag size={14} />
            {totalItems > 0 && (
              <span style={{
                position: 'absolute', top: -5, right: -5,
                minWidth: 16, height: 16,
                borderRadius: '50%',
                background: 'linear-gradient(135deg,#D4AF37,#C49A20)',
                color: '#000', fontSize: 9, fontWeight: 800,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '1.5px solid #000',
                lineHeight: 1, padding: '0 3px',
                animation: 'pkBadgePop 0.3s cubic-bezier(0.34,1.56,0.64,1)',
              }}>
                {totalItems > 9 ? '9+' : totalItems}
              </span>
            )}
          </button>
          <style>{`@keyframes pkBadgePop{from{transform:scale(0)}to{transform:scale(1)}}`}</style>

          <div style={{ display: 'flex' }} className="hidden-mobile">
            {!user ? (
              <Link href="/auth" style={{
                textDecoration: 'none', fontSize: 13, fontWeight: 400,
                color: 'rgba(255,255,255,0.85)', letterSpacing: '-0.01em', padding: '10px 2px',
              }}>
                Sign In
              </Link>
            ) : (
              <UserProfileDropdown
                user={{
                  name: user.displayName || user.email?.split('@')[0] || 'User',
                  handle: `@${user.email?.split('@')[0] || 'user'}`,
                  avatarUrl: user.photoURL || '',
                }}
                actions={dropdownActions}
                menuItems={dropdownMenu}
                onSignOut={async () => { await signOut(); router.push('/') }}
              />
            )}
          </div>

          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileOpen(o => !o)}
            style={{
              display: 'none', width: 32, height: 32,
              alignItems: 'center', justifyContent: 'center',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 8, cursor: 'pointer', color: '#f5f5f7',
            }}
            className="show-mobile"
          >
            {/* Hamburger / X icon */}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {mobileOpen ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </>
              ) : (
                <>
                  <line x1="3" y1="7" x2="21" y2="7"/>
                  <line x1="3" y1="12" x2="21" y2="12"/>
                  <line x1="3" y1="17" x2="21" y2="17"/>
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div style={{
        position: 'fixed', top: 52, left: 0, right: 0, bottom: 0, zIndex: 99,
        background: 'rgba(0,0,0,0.97)',
        display: 'flex', flexDirection: 'column',
        overflowY: 'auto',
        padding: '24px 28px 48px',
        transition: 'opacity 0.3s ease, transform 0.35s cubic-bezier(0.25,0.46,0.45,0.94)',
        opacity: mobileOpen ? 1 : 0,
        transform: mobileOpen ? 'translateY(0)' : 'translateY(-12px)',
        // visibility:hidden fully removes from event pipeline on Chrome Android
        // pointerEvents:none alone is insufficient on some Chrome versions
        visibility: mobileOpen ? 'visible' : 'hidden',
        pointerEvents: mobileOpen ? 'all' : 'none',
        touchAction: mobileOpen ? 'pan-y' : 'none',
      }} className="show-mobile">
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
          {links.map(link => (
            <Link key={link.href} href={link.href} style={{
              textDecoration: 'none', fontSize: 22, fontWeight: 600,
              color: isActive(link.href) ? '#fff' : 'rgba(255,255,255,0.8)',
              padding: '14px 0',
              borderBottom: '1px solid rgba(255,255,255,0.06)',
              letterSpacing: '-0.02em',
              transition: 'color 0.2s',
            }}
              onClick={() => setMobileOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div style={{ marginTop: 32, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <CurrencyPicker />
          {!user ? (
            <Link href="/auth" style={{
              textDecoration: 'none', fontSize: 14, fontWeight: 500,
              color: 'rgba(255,255,255,0.85)', letterSpacing: '-0.01em',
            }}
              onClick={() => setMobileOpen(false)}
            >
              Sign In →
            </Link>
          ) : (
            <UserProfileDropdown
              user={{
                name: user.displayName || user.email?.split('@')[0] || 'User',
                handle: `@${user.email?.split('@')[0] || 'user'}`,
                avatarUrl: user.photoURL || '',
              }}
              actions={dropdownActions}
              menuItems={dropdownMenu}
              onSignOut={async () => { await signOut(); router.push('/') }}
            />
          )}
        </div>
      </div>
    </header>
  )
}
