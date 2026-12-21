import type { NextConfig } from 'next'

// Content Security Policy. 'unsafe-inline' is still required for scripts
// (Next.js hydration + GA bootstrap) and styles (inline style props), but
// this policy blocks plugins, rogue frames/forms, base-tag hijacking and
// data exfiltration to arbitrary origins. apis.google.com in script-src is
// required by the Firebase Auth popup flow (it loads gapi for the auth
// iframe callback; without it Google sign-in fails with auth/internal-error).
// The auth handler iframe itself is covered by *.firebaseapp.com and
// accounts.google.com in frame-src; Microsoft sign-in runs in a top-level
// popup via the same handler, so it needs no extra frame/connect origins.
// Verify PayPal checkout and Firebase sign-in on a preview deployment
// before production rollout.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.googletagmanager.com https://www.paypal.com https://www.sandbox.paypal.com",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://ipapi.co https://www.google-analytics.com https://*.google-analytics.com https://www.paypal.com https://www.sandbox.paypal.com",
  "frame-src https://www.paypal.com https://www.sandbox.paypal.com https://*.firebaseapp.com https://accounts.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://www.paypal.com https://www.sandbox.paypal.com",
  "frame-ancestors 'self'",
  'upgrade-insecure-requests',
].join('; ')

const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  experimental: {
    scrollRestoration: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.simpleicons.org',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: CSP },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(self "https://www.paypal.com"), usb=(), interest-cohort=()',
          },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
          { key: 'X-DNS-Prefetch-Control', value: 'off' },
        ],
      },
      {
        // Private / transactional areas must never be indexed. Note: no
        // site-wide X-Robots-Tag index directive — it previously applied
        // to checkout, auth and API responses too.
        source: '/(portal|checkout|auth|api)(.*)',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/api/(.*)',
        headers: [{ key: 'Cache-Control', value: 'no-store' }],
      },
    ]
  },
}

export default config
