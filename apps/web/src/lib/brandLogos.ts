// Official app-icon PNGs for catalogue brands, stored locally in
// public/logos. Source: each company's official App Store artwork
// (Apple iTunes Search API, seller-verified listings), downloaded
// 2026-12-19. Used nominatively to identify the subscriptions sold.
// Netflix (Netflix, Inc.), Spotify (Spotify), YouTube (Google LLC),
// ChatGPT (OpenAI OpCo, LLC), JioHotstar (JIOSTAR INDIA PRIVATE LIMITED),
// Canva (Canva Pty Ltd), Amazon Prime Video (AMAZON SELLER SERVICES
// PRIVATE LIMITED), LinkedIn (LinkedIn Corporation),
// Apple TV (Apple Distribution International).
export const BRAND_LOGOS: Record<string, string> = {
  netflix: '/logos/netflix.png',
  spotify: '/logos/spotify.png',
  youtube: '/logos/youtube.png',
  chatgpt: '/logos/chatgpt.png',
  disney: '/logos/disney.png',
  canva: '/logos/canva.png',
  amazon: '/logos/amazon.png',
  linkedin: '/logos/linkedin.png',
  appletv: '/logos/appletv.png',
}

export function brandLogo(id: string, customLogo?: string): string | undefined {
  return customLogo || BRAND_LOGOS[id]
}
