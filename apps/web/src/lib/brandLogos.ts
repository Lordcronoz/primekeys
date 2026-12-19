// Official app-icon artwork for catalogue brands, served from Apple's
// App Store CDN (seller-verified listings via the iTunes Search API,
// checked 2026-12-19). Used nominatively to identify the subscriptions
// sold. Netflix (Netflix, Inc.), Spotify (Spotify), YouTube (Google LLC),
// ChatGPT (OpenAI OpCo, LLC), JioHotstar (JIOSTAR INDIA PRIVATE LIMITED),
// Canva (Canva Pty Ltd), Amazon Prime Video (AMAZON SELLER SERVICES
// PRIVATE LIMITED), LinkedIn (LinkedIn Corporation),
// Apple TV (Apple Distribution International).
export const BRAND_LOGOS: Record<string, string> = {
  netflix:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/e0/ae/ba/e0aebafc-ce8d-c03a-24e2-4170b869db28/AppIcon-0-0-1x_U007epad-0-1-0-sRGB-0-85-220.png/256x256bb.jpg',
  spotify:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/b6/7e/e9/b67ee97c-2d08-5e8d-b010-730e05436421/AppIcon-0-0-1x_U007epad-0-1-0-0-85-220.png/256x256bb.jpg',
  youtube:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/01/77/e7/0177e7c3-4911-c8e3-3a9f-c3b4c25ccad0/logo_youtube_2024_q4_color-0-0-1x_U007emarketing-0-0-0-7-0-0-0-85-220.png/256x256bb.jpg',
  chatgpt:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/79/d5/73/79d57389-3bdc-2667-60a5-bdbfe128f6a5/AppIcon-0-0-1x_U007epad-0-0-0-1-0-0-85-220.png/256x256bb.jpg',
  disney:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/ef/3d/a9/ef3da9f1-30ff-ef8c-5d5b-4e417ced0c6d/AppIcon-IN-0-0-1x_U007epad-0-1-0-85-220.png/256x256bb.jpg',
  canva:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/a2/0e/67/a20e67d1-f489-26da-9adf-dc6aafae93df/AppIcon-0-0-1x_U007epad-0-11-0-85-220.png/256x256bb.jpg',
  amazon:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/72/40/2a/72402a2e-2d1c-3fdc-8df0-cf763901294a/AppIcon-0-0-1x_U007epad-0-1-0-0-85-220.png/256x256bb.jpg',
  linkedin:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/8d/8e/e7/8d8ee7e0-5de7-7991-77c6-d1cd93c919f1/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/256x256bb.jpg',
  appletv:
    'https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/a2/74/61/a274610a-1537-0429-df1b-afacfad5a478/tvCalistoga-0-0-1x_U007epad-0-1-0-sRGB-85-220.png/256x256bb.jpg',
}

export function brandLogo(id: string, customLogo?: string): string | undefined {
  return customLogo || BRAND_LOGOS[id]
}
