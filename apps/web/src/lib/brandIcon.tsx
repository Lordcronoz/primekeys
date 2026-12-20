import { ImageResponse } from 'next/og'

/**
 * Generates the PrimeKeys app icon at any size.
 *
 * The 192px and 512px icons used to be PNG files in public/. They are
 * generated instead so the repository stays text-only (binary files
 * could not be pushed through the GitHub connector, which left the
 * preview manifest icons returning 404) and so every size always
 * matches the favicon in app/icon.tsx.
 */
export function brandIcon(size: number) {
  return new ImageResponse(
    (
      <div
        style={{
          width: size,
          height: size,
          background: '#171512',
          borderRadius: Math.round(size * 0.19),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: Math.round(size * 0.42),
          fontWeight: 700,
          letterSpacing: -Math.round(size * 0.02),
          color: '#fbfaf7',
          fontFamily: 'Arial, sans-serif',
        }}
      >
        PK
      </div>
    ),
    { width: size, height: size }
  )
}
