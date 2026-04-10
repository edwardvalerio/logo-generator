'use client'
// components/KonvaEditor.tsx
import { useEffect, useRef, useState, useCallback } from 'react'
import { Stage, Layer, Rect, Circle, RegularPolygon, Text, Group, Line } from 'react-konva'
import Konva from 'konva'
import { LogoSpec, IconType, LayoutType } from '@/lib/types'
import { ALL_FONTS, waitForFonts } from '@/lib/fonts'

interface KonvaEditorProps {
  initialSpec: LogoSpec
  sessionId: string
  onSave?: (exportUrl: string) => void
}

const CANVAS_SIZE = 600

// ── Color palettes for quick picking ────────────────────────
const PALETTE = [
  '#ffffff', '#f8f8f8', '#1a1a1a', '#000000',
  '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899',
  '#64748b', '#475569', '#1e293b', '#0f172a',
  '#fef3c7', '#dbeafe', '#f3e8ff', '#dcfce7',
  '#fde68a', '#bfdbfe', '#e9d5ff', '#bbf7d0',
]

const ICON_TYPES: IconType[] = ['circle', 'square', 'hexagon', 'triangle', 'diamond', 'shield', 'star', 'none']
const LAYOUTS: LayoutType[] = ['icon_top', 'icon_left', 'icon_right', 'stacked', 'text_only', 'icon_only']
const WEIGHTS = ['300', '400', '600', '700', '800', '900'] as const
const FONT_SIZES = [16, 20, 24, 28, 32, 36, 42, 48, 56, 64, 72, 84, 96]

export function KonvaEditor({ initialSpec, sessionId, onSave }: KonvaEditorProps) {
  const [spec, setSpec] = useState<LogoSpec>(initialSpec)
  const [fontsReady, setFontsReady] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedUrl, setSavedUrl] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'icon' | 'text' | 'tagline' | 'layout' | 'colors'>('icon')
  const stageRef = useRef<Konva.Stage>(null)

  useEffect(() => {
    waitForFonts().then(() => setFontsReady(true))
  }, [])

  const update = useCallback((path: string, value: any) => {
    setSpec(prev => {
      const next = JSON.parse(JSON.stringify(prev)) as LogoSpec
      const keys = path.split('.')
      let obj: any = next
      for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]]
      obj[keys[keys.length - 1]] = value
      return next
    })
  }, [])

  // ── Layout calculations ──────────────────────────────────────
  const layout = spec.layout
  const iconSize = spec.icon.size
  const hasIcon = spec.icon.type !== 'none' && layout !== 'text_only'
  const hasText = layout !== 'icon_only'

  let iconX = 300, iconY = 200
  let textX = 300, textY = 370
  let taglineY = 420
  let textAlign: 'center' | 'left' = 'center'

  switch (layout) {
    case 'icon_top':
    case 'stacked':
      iconX = 300; iconY = 185
      textX = 300; textY = 360
      taglineY = textY + spec.text.size + 12
      textAlign = 'center'
      break
    case 'icon_left':
      iconX = 130; iconY = 300
      textX = 240; textY = 280
      taglineY = textY + spec.text.size * 0.7 + 8
      textAlign = 'left'
      break
    case 'icon_right':
      iconX = 470; iconY = 300
      textX = 80; textY = 280
      taglineY = textY + spec.text.size * 0.7 + 8
      textAlign = 'left'
      break
    case 'icon_only':
      iconX = 300; iconY = 300
      break
    case 'text_only':
      textX = 300; textY = 280
      taglineY = textY + spec.text.size * 0.7 + 12
      textAlign = 'center'
      break
  }

  // ── Icon rendering (Konva shapes) ────────────────────────────
  function renderIcon() {
    if (!hasIcon) return null
    const fill = spec.icon.color
    const r = iconSize / 2

    switch (spec.icon.type) {
      case 'circle':
        return <Circle x={iconX} y={iconY} radius={r} fill={fill} draggable />
      case 'square':
        return <Rect x={iconX - r} y={iconY - r} width={iconSize} height={iconSize}
          fill={fill} cornerRadius={r * 0.12} draggable />
      case 'hexagon':
        return <RegularPolygon x={iconX} y={iconY} sides={6} radius={r} fill={fill} draggable />
      case 'triangle':
        return <RegularPolygon x={iconX} y={iconY} sides={3} radius={r} fill={fill} draggable />
      case 'diamond':
        return <RegularPolygon x={iconX} y={iconY} sides={4} radius={r} fill={fill} rotation={45} draggable />
      case 'star':
        return <RegularPolygon x={iconX} y={iconY} sides={5} radius={r} fill={fill} rotation={-18} draggable />
      case 'shield':
        // Approximate shield with a rect + rounded bottom
        return <Rect x={iconX - r * 0.8} y={iconY - r} width={r * 1.6} height={r * 1.8}
          fill={fill} cornerRadius={[4, 4, r * 0.8, r * 0.8]} draggable />
      default:
        return null
    }
  }

  // ── Export PNG via Konva ─────────────────────────────────────
  const handleExport = useCallback(async () => {
    if (!stageRef.current) return
    setSaving(true)

    try {
      const dataUrl = stageRef.current.toDataURL({ pixelRatio: 2 })

      // Download locally
      const a = document.createElement('a')
      a.download = 'logo.png'
      a.href = dataUrl
      a.click()

      // Save to Supabase
      const res = await fetch('/api/save-logo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          imageDataUrl: dataUrl,
          finalSpec: spec,
        }),
      })

      const data = await res.json()
      if (data.exportUrl) {
        setSavedUrl(data.exportUrl)
        onSave?.(data.exportUrl)
      }
    } catch (err) {
      console.error('Export error:', err)
    } finally {
      setSaving(false)
    }
  }, [spec, sessionId, onSave])

  // Save spec on every change (debounced)
  useEffect(() => {
    const timer = setTimeout(async () => {
      await fetch(`/api/session/${sessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ finalSpec: spec }),
      })
    }, 1000)
    return () => clearTimeout(timer)
  }, [spec, sessionId])

  if (!fontsReady) {
    return (
      <div className="flex items-center justify-center h-64">
        <p style={{ color: '#a78bfa' }}>Loading fonts...</p>
      </div>
    )
  }

  // ── Tab content ──────────────────────────────────────────────
  function renderControls() {
    switch (activeTab) {
      case 'icon':
        return (
          <div className="space-y-5">
            <div>
              <label className="control-label">Icon Shape</label>
              <div className="grid grid-cols-4 gap-2">
                {ICON_TYPES.map(t => (
                  <button
                    key={t}
                    onClick={() => update('icon.type', t)}
                    className={`btn-option ${spec.icon.type === t ? 'btn-option-active' : ''}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="control-label">Icon Size</label>
              <input type="range" min={40} max={240} value={spec.icon.size}
                onChange={e => update('icon.size', parseInt(e.target.value))}
                className="w-full accent-violet-500" />
              <span className="text-xs text-slate-400">{spec.icon.size}px</span>
            </div>
            <ColorPicker label="Icon Color" value={spec.icon.color}
              onChange={v => update('icon.color', v)} />
            <ColorPicker label="Secondary Color" value={spec.icon.secondaryColor}
              onChange={v => update('icon.secondaryColor', v)} />
          </div>
        )

      case 'text':
        return (
          <div className="space-y-5">
            <div>
              <label className="control-label">Company Name</label>
              <input value={spec.text.primary}
                onChange={e => update('text.primary', e.target.value)}
                className="input-field" />
            </div>
            <div>
              <label className="control-label">Font Family</label>
              <select value={spec.text.font}
                onChange={e => update('text.font', e.target.value)}
                className="input-field"
                style={{ fontFamily: spec.text.font }}>
                {ALL_FONTS.map(f => (
                  <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="control-label">Size</label>
                <select value={spec.text.size}
                  onChange={e => update('text.size', parseInt(e.target.value))}
                  className="input-field">
                  {FONT_SIZES.map(s => <option key={s} value={s}>{s}px</option>)}
                </select>
              </div>
              <div>
                <label className="control-label">Weight</label>
                <select value={spec.text.weight}
                  onChange={e => update('text.weight', e.target.value)}
                  className="input-field">
                  {WEIGHTS.map(w => <option key={w} value={w}>{w}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="control-label">Letter Spacing</label>
              <input type="range" min={-2} max={20} value={spec.text.letterSpacing}
                onChange={e => update('text.letterSpacing', parseInt(e.target.value))}
                className="w-full accent-violet-500" />
              <span className="text-xs text-slate-400">{spec.text.letterSpacing}px</span>
            </div>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="uppercase" checked={spec.text.uppercase}
                onChange={e => update('text.uppercase', e.target.checked)}
                className="accent-violet-500 w-4 h-4" />
              <label htmlFor="uppercase" className="control-label mb-0">Uppercase</label>
            </div>
            <ColorPicker label="Text Color" value={spec.text.color}
              onChange={v => update('text.color', v)} />
          </div>
        )

      case 'tagline':
        return (
          <div className="space-y-5">
            <div>
              <label className="control-label">Tagline Text</label>
              <input value={spec.tagline.text}
                onChange={e => update('tagline.text', e.target.value)}
                className="input-field" placeholder="Your tagline here..." />
            </div>
            <div>
              <label className="control-label">Font Family</label>
              <select value={spec.tagline.font}
                onChange={e => update('tagline.font', e.target.value)}
                className="input-field">
                {ALL_FONTS.map(f => (
                  <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="control-label">Size</label>
                <select value={spec.tagline.size}
                  onChange={e => update('tagline.size', parseInt(e.target.value))}
                  className="input-field">
                  {[10, 12, 14, 16, 18, 20, 24].map(s => (
                    <option key={s} value={s}>{s}px</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="control-label">Weight</label>
                <select value={spec.tagline.weight}
                  onChange={e => update('tagline.weight', e.target.value)}
                  className="input-field">
                  {(['300', '400', '600', '700'] as const).map(w => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="control-label">Letter Spacing</label>
              <input type="range" min={0} max={16} value={spec.tagline.letterSpacing}
                onChange={e => update('tagline.letterSpacing', parseInt(e.target.value))}
                className="w-full accent-violet-500" />
            </div>
            <ColorPicker label="Tagline Color" value={spec.tagline.color}
              onChange={v => update('tagline.color', v)} />
          </div>
        )

      case 'layout':
        return (
          <div className="space-y-5">
            <div>
              <label className="control-label">Layout</label>
              <div className="grid grid-cols-2 gap-2">
                {LAYOUTS.map(l => (
                  <button key={l}
                    onClick={() => update('layout', l)}
                    className={`btn-option ${spec.layout === l ? 'btn-option-active' : ''}`}>
                    {l.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )

      case 'colors':
        return (
          <div className="space-y-5">
            <ColorPicker label="Background" value={spec.background}
              onChange={v => update('background', v)} />
            <ColorPicker label="Icon Color" value={spec.icon.color}
              onChange={v => update('icon.color', v)} />
            <ColorPicker label="Text Color" value={spec.text.color}
              onChange={v => update('text.color', v)} />
            <ColorPicker label="Tagline Color" value={spec.tagline.color}
              onChange={v => update('tagline.color', v)} />
          </div>
        )
    }
  }

  const tabs: { key: typeof activeTab, label: string }[] = [
    { key: 'icon', label: '⬡ Icon' },
    { key: 'text', label: 'T Text' },
    { key: 'tagline', label: '— Tag' },
    { key: 'layout', label: '⊞ Layout' },
    { key: 'colors', label: '◉ Colors' },
  ]

  const displayText = spec.text.uppercase
    ? spec.text.primary.toUpperCase()
    : spec.text.primary

  return (
    <div className="editor-wrap">
      {/* ── Canvas ── */}
      <div className="canvas-area">
        <Stage ref={stageRef} width={CANVAS_SIZE} height={CANVAS_SIZE}>
          <Layer>
            {/* Background */}
            <Rect width={CANVAS_SIZE} height={CANVAS_SIZE} fill={spec.background} />

            {/* Icon */}
            {renderIcon()}

            {/* Primary text */}
            {hasText && (
              <Text
                x={textAlign === 'center' ? 0 : textX}
                y={textY}
                width={textAlign === 'center' ? CANVAS_SIZE : CANVAS_SIZE - textX - 20}
                text={displayText}
                fontFamily={spec.text.font}
                fontSize={spec.text.size}
                fontStyle={spec.text.weight}
                fill={spec.text.color}
                letterSpacing={spec.text.letterSpacing}
                align={textAlign}
                draggable
              />
            )}

            {/* Tagline */}
            {hasText && spec.tagline.text && (
              <Text
                x={textAlign === 'center' ? 0 : textX}
                y={taglineY}
                width={textAlign === 'center' ? CANVAS_SIZE : CANVAS_SIZE - textX - 20}
                text={spec.tagline.text}
                fontFamily={spec.tagline.font}
                fontSize={spec.tagline.size}
                fontStyle={spec.tagline.weight}
                fill={spec.tagline.color}
                letterSpacing={spec.tagline.letterSpacing}
                align={textAlign}
                draggable
              />
            )}
          </Layer>
        </Stage>
      </div>

      {/* ── Controls Panel ── */}
      <div className="controls-panel">
        {/* Tabs */}
        <div className="tabs">
          {tabs.map(t => (
            <button key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`tab ${activeTab === t.key ? 'tab-active' : ''}`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="tab-content">
          {renderControls()}
        </div>

        {/* Export */}
        <div className="export-area">
          <button onClick={handleExport} disabled={saving} className="btn-export">
            {saving ? 'Saving...' : '↓ Download PNG'}
          </button>
          {savedUrl && (
            <p className="text-xs text-emerald-400 mt-2 text-center">
              ✓ Saved to cloud
            </p>
          )}
        </div>
      </div>

      <style jsx>{`
        .editor-wrap {
          display: flex;
          gap: 2rem;
          align-items: flex-start;
          flex-wrap: wrap;
        }
        .canvas-area {
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 0 0 1px rgba(255,255,255,0.08), 0 24px 48px rgba(0,0,0,0.4);
          flex-shrink: 0;
        }
        .controls-panel {
          width: 280px;
          background: #0f172a;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 16px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }
        .tabs {
          display: flex;
          border-bottom: 1px solid rgba(255,255,255,0.06);
          overflow-x: auto;
        }
        .tab {
          flex: 1;
          padding: 10px 4px;
          font-size: 11px;
          color: #64748b;
          background: none;
          border: none;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.15s;
        }
        .tab:hover { color: #94a3b8; }
        .tab-active {
          color: #a78bfa;
          border-bottom: 2px solid #7c3aed;
        }
        .tab-content {
          padding: 20px;
          flex: 1;
          overflow-y: auto;
          max-height: 480px;
        }
        .export-area {
          padding: 16px 20px;
          border-top: 1px solid rgba(255,255,255,0.06);
        }
        :global(.control-label) {
          display: block;
          font-size: 11px;
          font-weight: 500;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          margin-bottom: 8px;
        }
        :global(.input-field) {
          width: 100%;
          background: #1e293b;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 8px;
          padding: 8px 12px;
          color: #f1f5f9;
          font-size: 13px;
          outline: none;
        }
        :global(.input-field:focus) {
          border-color: #7c3aed;
        }
        :global(.btn-option) {
          padding: 6px 4px;
          border-radius: 6px;
          font-size: 11px;
          background: #1e293b;
          border: 1px solid rgba(255,255,255,0.06);
          color: #94a3b8;
          cursor: pointer;
          transition: all 0.15s;
          text-transform: capitalize;
        }
        :global(.btn-option:hover) { border-color: #7c3aed; color: #e2e8f0; }
        :global(.btn-option-active) {
          background: #4c1d95;
          border-color: #7c3aed;
          color: #ddd6fe;
        }
        :global(.btn-export) {
          width: 100%;
          background: linear-gradient(135deg, #7c3aed, #4f46e5);
          color: white;
          font-weight: 600;
          font-size: 14px;
          padding: 12px;
          border-radius: 10px;
          border: none;
          cursor: pointer;
          transition: opacity 0.15s;
        }
        :global(.btn-export:hover) { opacity: 0.9; }
        :global(.btn-export:disabled) { opacity: 0.5; cursor: not-allowed; }
      `}</style>
    </div>
  )
}

// ── Reusable color picker with palette ──────────────────────
function ColorPicker({
  label, value, onChange
}: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="control-label">{label}</label>
      <div className="flex items-center gap-2 mb-2">
        <input type="color" value={value} onChange={e => onChange(e.target.value)}
          className="w-10 h-10 rounded-lg border-0 cursor-pointer bg-transparent" />
        <input value={value} onChange={e => onChange(e.target.value)}
          className="input-field flex-1 font-mono text-xs" />
      </div>
      <div className="grid grid-cols-8 gap-1">
        {PALETTE.map(c => (
          <button key={c} onClick={() => onChange(c)}
            title={c}
            style={{ backgroundColor: c }}
            className={`w-6 h-6 rounded cursor-pointer border transition-all
              ${value === c ? 'border-violet-400 scale-110' : 'border-slate-600 hover:border-slate-400'}`}
          />
        ))}
      </div>
    </div>
  )
}