'use client'

import React from 'react'
import { CircleCheck } from 'lucide-react'

interface ProgressIndicatorProps {
  step: 1 | 2 | 3
  onContinue?: () => void
  onBack?: () => void
  loading?: boolean
  continueLabel?: string
  showButtons?: boolean
}

const ProgressIndicator = ({
  step,
  onContinue,
  onBack,
  loading = false,
  continueLabel,
  showButtons = true,
}: ProgressIndicatorProps) => {
  const isExpanded = step === 1
  const labels = ['Details', 'Payment', 'Done']

  // Pill width tracks across the 3 dots (each dot ~8px, gap ~24px)
  const pillWidths = { 1: '24px', 2: '60px', 3: '96px' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>

      {/* Dots + animated pill */}
      <div role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step} aria-label={`Checkout step ${step} of 3: ${labels[step - 1]}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, position: 'relative' }}>
          {[1, 2, 3].map((dot) => (
            <div
              key={dot}
              style={{
                width: 8, height: 8, borderRadius: '50%',
                background: dot <= step ? 'var(--pk-card)' : 'var(--pk-line-strong)',
                position: 'relative', zIndex: 10,
                transition: 'background 0.3s',
              }}
            />
          ))}

          {/* Gold progress pill */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: -8, top: '50%', transform: 'translateY(-50%)',
              width: pillWidths[step],
              height: 12,
              background: 'var(--pk-ink)',
              borderRadius: 980,
              transition: 'width 0.3s ease',
              zIndex: 5,
            }}
          />
        </div>

        {/* Step labels */}
        <div style={{ display: 'flex', gap: 24 }}>
          {labels.map((label, i) => {
            const s = i + 1
            return (
              <span key={label} style={{
                fontSize: 11, fontWeight: step === s ? 700 : 500,
                color: step === s ? 'var(--pk-ink)' : step > s ? 'var(--pk-ink-2)' : 'var(--pk-ink-3)',
                letterSpacing: '0.03em',
                width: 8, textAlign: 'center', whiteSpace: 'nowrap',
                transition: 'color 0.3s',
              }}>
                {label}
              </span>
            )
          })}
        </div>
      </div>

      {/* Animated Back/Continue buttons (optional) */}
      {showButtons && (
        <div style={{ width: '100%', maxWidth: 360 }}>
          <div
            style={{ display: 'flex', alignItems: 'center', gap: 8 }}
           
          >
            {!isExpanded && (
              <button
               
               
               
                onClick={onBack}
                style={{
                  minHeight: 48, padding: '12px 20px', fontFamily: 'inherit',
                  background: 'var(--pk-card)',
                  border: '1px solid var(--pk-line)',
                  borderRadius: 980, color: 'var(--pk-ink-2)',
                  fontWeight: 600, fontSize: 14, cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                Back
              </button>
            )}
            <button
              onClick={onContinue}
              disabled={loading}
             
              style={{
                padding: '12px 24px',
                background: loading ? 'var(--pk-ink-3)' : 'var(--pk-ink)',
                border: 'none', borderRadius: 980,
                color: 'var(--pk-on-primary)', fontWeight: 700, fontSize: 14, fontFamily: 'inherit', minHeight: 48,
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                flex: isExpanded ? 1 : undefined,
                minWidth: isExpanded ? undefined : 176,
              }}
            >
              {loading ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                  style={{ animation: 'spin 1s linear infinite' }}>
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
              ) : (
                <>
                  {step === 3 && (
                    <div
                     
                     
                     
                    >
                      <CircleCheck size={16} />
                    </div>
                  )}
                  {continueLabel ?? (step === 3 ? 'Finish' : 'Continue')}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default ProgressIndicator
