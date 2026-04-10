'use client'
// components/LogoRenderer.tsx
// Renders a LogoSpec as a pure SVG — used in the gallery for previews

import { LogoSpec } from '@/lib/types'

interface LogoRendererProps {
  spec: LogoSpec
  size?: number   // canvas size (default 300 for gallery thumbnails)
  onClick?: () => void
  selected?: boolean
}

export function LogoRenderer({ spec, size = 300, onClick, selected }: LogoRendererProps) {
  const s = size
  const scale = s / 600  // all positions are designed for 600x600

  // ── Icon path builder ────────────────────────────────────────
  function renderIcon(cx: number, cy: number, iconSize: number) {
    const r = (iconSize / 2) * scale
    const x = cx * scale
    const y = cy * scale

    const fill = spec.icon.color
    const fill2 = spec.icon.secondaryColor

    switch (spec.icon.type) {
      case 'circle':
        return (
          <circle cx={x} cy={y} r={r} fill={fill} />
        )

      case 'square':
        return (
          <rect x={x - r} y={y - r} width={r * 2} height={r * 2}
            fill={fill} rx={r * 0.12} />
        )

      case 'diamond':
        return (
          <polygon
            points={`${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`}
            fill={fill}
          />
        )

      case 'triangle':
        return (
          <polygon
            points={`${x},${y - r} ${x + r},${y + r * 0.7} ${x - r},${y + r * 0.7}`}
            fill={fill}
          />
        )

      case 'hexagon': {
        const hex = Array.from({ length: 6 }, (_, i) => {
          const angle = (Math.PI / 180) * (60 * i - 30)
          return `${x + r * Math.cos(angle)},${y + r * Math.sin(angle)}`
        }).join(' ')
        return <polygon points={hex} fill={fill} />
      }

      case 'shield':
        return (
          <path
            d={`M${x},${y - r} L${x + r * 0.8},${y - r * 0.4} L${x + r * 0.8},${y + r * 0.2} 
                Q${x + r * 0.8},${y + r} ${x},${y + r} 
                Q${x - r * 0.8},${y + r} ${x - r * 0.8},${y + r * 0.2} 
                L${x - r * 0.8},${y - r * 0.4} Z`}
            fill={fill}
          />
        )

      case 'star': {
        const outerR = r
        const innerR = r * 0.4
        const starPts = Array.from({ length: 10 }, (_, i) => {
          const angle = (Math.PI / 180) * (36 * i - 90)
          const radius = i % 2 === 0 ? outerR : innerR
          return `${x + radius * Math.cos(angle)},${y + radius * Math.sin(angle)}`
        }).join(' ')
        return <polygon points={starPts} fill={fill} />
      }

      case 'none':
      default:
        return null
    }
  }

  // ── Layout logic ─────────────────────────────────────────────
  const hasIcon = spec.icon.type !== 'none' && spec.layout !== 'text_only'
  const hasText = spec.layout !== 'icon_only'

  const textSize = spec.text.size * scale
  const taglineSize = spec.tagline.size * scale
  const iconSize = spec.icon.size

  let iconX = 300, iconY = 300
  let textY = 300, taglineY = 320
  let textX = 300

  switch (spec.layout) {
    case 'icon_top':
    case 'stacked':
      iconX = 300; iconY = 180
      textY = 360
      taglineY = textY + textSize + 16
      break

    case 'icon_left':
      iconX = 140; iconY = 300
      textX = 340; textY = 290
      taglineY = textY + textSize * 0.6
      break

    case 'icon_right':
      iconX = 460; iconY = 300
      textX = 180; textY = 290
      taglineY = textY + textSize * 0.6
      break

    case 'icon_only':
      iconX = 300; iconY = 300
      break

    case 'text_only':
      textY = 290
      taglineY = textY + textSize * 0.7
      break
  }

  const textAnchor = (spec.layout === 'icon_left' || spec.layout === 'icon_right')
    ? 'start' : 'middle'
  const svgTextX = textAnchor === 'middle' ? (textX * scale) : ((textX - 40) * scale)

  const primaryText = spec.text.uppercase
    ? spec.text.primary.toUpperCase()
    : spec.text.primary

  return (
    <svg
      width={s}
      height={s}
      viewBox={`0 0 ${s} ${s}`}
      xmlns="http://www.w3.org/2000/svg"
      onClick={onClick}
      style={{
        cursor: onClick ? 'pointer' : 'default',
        borderRadius: 16,
        outline: selected ? `3px solid #7c3aed` : 'none',
        outlineOffset: 3,
        display: 'block',
      }}
    >
      {/* Background */}
      <rect width={s} height={s} fill={spec.background} rx={0} />

      {/* Icon */}
      {hasIcon && renderIcon(iconX, iconY, iconSize)}

      {/* Primary text */}
      {hasText && (
        <text
          x={svgTextX}
          y={textY * scale}
          textAnchor={textAnchor}
          fontFamily={`"${spec.text.font}", sans-serif`}
          fontSize={textSize}
          fontWeight={spec.text.weight}
          fill={spec.text.color}
          letterSpacing={spec.text.letterSpacing * scale}
          dominantBaseline="middle"
        >
          {primaryText}
        </text>
      )}

      {/* Tagline */}
      {hasText && spec.tagline.text && (
        <text
          x={svgTextX}
          y={taglineY * scale}
          textAnchor={textAnchor}
          fontFamily={`"${spec.tagline.font}", sans-serif`}
          fontSize={taglineSize}
          fontWeight={spec.tagline.weight}
          fill={spec.tagline.color}
          letterSpacing={spec.tagline.letterSpacing * scale}
          dominantBaseline="middle"
        >
          {spec.tagline.text}
        </text>
      )}
    </svg>
  )
}