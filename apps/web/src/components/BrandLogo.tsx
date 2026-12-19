import { brandLogo } from '@/lib/brandLogos'

// Official brand app icons (see lib/brandLogos.ts for sources).
// Admin-uploaded custom logos still take priority.
export function BrandLogo({ id, name, customLogo }: { id: string; name: string; customLogo?: string }) {
  const src = brandLogo(id, customLogo)
  return (
    <span className="pk2-logo-tile" aria-hidden="true">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" width={52} height={52} loading="lazy" />
      ) : (
        name.charAt(0).toUpperCase()
      )}
    </span>
  )
}
