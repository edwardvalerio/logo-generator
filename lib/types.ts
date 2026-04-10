// ============================================================
// Shared types for the Logo Platform
// ============================================================

export type IconType =
  | 'circle'
  | 'hexagon'
  | 'triangle'
  | 'square'
  | 'diamond'
  | 'shield'
  | 'star'
  | 'none'

export type LayoutType =
  | 'icon_top'       // icon centered above text
  | 'icon_left'      // icon to the left of text
  | 'icon_right'     // icon to the right of text
  | 'icon_only'      // no text
  | 'text_only'      // no icon
  | 'stacked'        // icon + name + tagline vertically centered

export type LogoStyle =
  | 'minimalist'
  | 'bold'
  | 'elegant'
  | 'playful'
  | 'corporate'
  | 'geometric'
  | 'retro'

export interface LogoSpec {
  style: LogoStyle
  layout: LayoutType
  background: string          // hex color
  icon: {
    type: IconType
    color: string             // primary icon color
    secondaryColor: string    // accent / gradient second color
    size: number              // base size in px (for 600x600 canvas)
  }
  text: {
    primary: string           // company name
    font: string              // Google Font name
    weight: '300' | '400' | '600' | '700' | '800' | '900'
    size: number
    color: string
    letterSpacing: number
    uppercase: boolean
  }
  tagline: {
    text: string
    font: string
    weight: '300' | '400' | '600' | '700'
    size: number
    color: string
    letterSpacing: number
  }
}

export interface LogoSession {
  id: string
  company_name: string
  industry: string
  keywords: string[]
  logo_specs: LogoSpec[]
  selected_spec: LogoSpec | null
  final_spec: LogoSpec | null
  export_url: string | null
  created_at: string
}