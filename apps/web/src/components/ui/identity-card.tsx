'use client'

// Calm member card: white surface, thin divider, ink text, one gold-dark
// accent. Tier is stated in words — no holographic/3D/glow effects
// (see DESIGN.md). Props and tier thresholds are unchanged.

export type CardTier =
  | 'legendary'
  | 'founder'
  | 'team'
  | 'elite-gold'
  | 'gold'
  | 'silver'
  | 'bronze'

export interface IdentityCardProps {
  name: string
  title: string
  tier: CardTier
  refCount?: number
  accentColor?: string
}

export function getClientTier(refCount: number): CardTier {
  if (refCount >= 15) return 'elite-gold'
  if (refCount >= 10) return 'gold'
  if (refCount >= 5)  return 'silver'
  return 'bronze'
}

const TIER_LABEL: Record<CardTier, string> = {
  legendary:    'Legendary · 1 of 1',
  founder:      'Founder · PrimeKeys',
  team:         'Team · PrimeKeys',
  'elite-gold': 'Elite Gold · 15+ referrals',
  gold:         'Gold · 10+ referrals',
  silver:       'Silver · 5+ referrals',
  bronze:       'Bronze · Member',
}

export function IdentityCard({ name, title, tier, accentColor }: IdentityCardProps) {
  const displayName = name.length > 24 ? name.split(' ').slice(0, 2).join(' ') : name
  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #e7e1d3',
        borderRadius: 20,
        padding: '22px 24px',
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
        <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#8a6d14', margin: 0 }}>
          {TIER_LABEL[tier]}
        </p>
        <p style={{ fontSize: 13, fontWeight: 800, letterSpacing: '0.04em', color: '#171512', margin: 0, whiteSpace: 'nowrap' }}>
          <span style={{ color: '#8a6d14' }}>PRIME</span>KEYS
        </p>
      </div>

      <div style={{ borderTop: '1px solid #e7e1d3', margin: '18px 0', paddingTop: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
        <div
          aria-hidden="true"
          style={{
            width: 44, height: 44, borderRadius: '50%', flexShrink: 0,
            background: '#f4f1ea', border: '1px solid #e7e1d3',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 17, fontWeight: 800, color: accentColor && tier === 'team' ? accentColor : '#8a6d14',
          }}
        >
          {name.charAt(0).toUpperCase()}
        </div>
        <div style={{ minWidth: 0 }}>
          <p style={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.02em', color: '#171512', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {displayName}
          </p>
          <p style={{ fontSize: 13, color: '#4c4740', margin: '2px 0 0' }}>{title}</p>
        </div>
      </div>
    </div>
  )
}

// ─── Tier progress bar ─────────────────────────────────────────────────────────
export function TierProgressBar({ refCount }: { refCount: number }) {
  const tiers = [
    { label: 'Bronze', min: 0 },
    { label: 'Silver', min: 5 },
    { label: 'Gold',   min: 10 },
    { label: 'Elite',  min: 15 },
  ]
  const idx  = refCount >= 15 ? 3 : refCount >= 10 ? 2 : refCount >= 5 ? 1 : 0
  const curr = tiers[idx]
  const next = tiers[Math.min(idx + 1, 3)]
  const pct  = idx >= 3 ? 100 : Math.min(100, ((refCount - curr.min) / (next.min - curr.min)) * 100)

  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        {tiers.map((t, i) => (
          <p
            key={t.label}
            style={{
              fontSize: 11,
              margin: 0,
              color: i === idx ? '#171512' : '#6f6a61',
              fontWeight: i === idx ? 700 : 500,
            }}
          >
            {t.label}
          </p>
        ))}
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-label={`Referral tier progress: ${curr.label}`}
        style={{ height: 4, background: '#e7e1d3', borderRadius: 980, overflow: 'hidden' }}
      >
        <div style={{ height: '100%', borderRadius: 980, background: '#8a6d14', width: `${pct}%` }} />
      </div>
      <p style={{ fontSize: 12, color: '#4c4740', marginTop: 8 }}>
        {refCount} referral{refCount === 1 ? '' : 's'}
        {idx < 3 ? ` · ${next.min - refCount} more to reach ${next.label}` : ' · Highest tier reached'}
      </p>
    </div>
  )
}
