// All supported Google Fonts — grouped by category
export const FONTS = {
  display: [
    'Playfair Display',
    'Oswald',
    'Bebas Neue',
    'Abril Fatface',
    'Righteous',
    'Fredoka One',
    'Paytone One',
    'Russo One',
  ],
  sansSerif: [
    'Montserrat',
    'Raleway',
    'Poppins',
    'Nunito',
    'DM Sans',
    'Outfit',
    'Urbanist',
    'Figtree',
  ],
  serif: [
    'Merriweather',
    'Lora',
    'Cormorant Garamond',
    'Libre Baskerville',
    'EB Garamond',
  ],
  mono: [
    'Space Mono',
    'IBM Plex Mono',
    'Courier Prime',
  ],
}

export const ALL_FONTS = [
  ...FONTS.display,
  ...FONTS.sansSerif,
  ...FONTS.serif,
  ...FONTS.mono,
]

// Build Google Fonts URL for the <link> tag
export function googleFontsUrl(): string {
  const families = ALL_FONTS.map(f =>
    `family=${f.replace(/ /g, '+')}:wght@300;400;600;700;800;900`
  ).join('&')
  return `https://fonts.googleapis.com/css2?${families}&display=swap`
}

// Wait for all fonts to load before Konva renders
export async function waitForFonts(): Promise<void> {
  if (typeof document === 'undefined') return
  await document.fonts.ready
}