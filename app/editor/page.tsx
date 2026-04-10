'use client'
// app/editor/page.tsx
import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { LogoSpec } from '@/lib/types'

// Konva must be loaded client-side only — no SSR
const KonvaEditor = dynamic(
  () => import('@/components/KonvaEditor').then(m => m.KonvaEditor),
  {
    ssr: false,
    loading: () => (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400 }}>
        <p style={{ color: '#7c3aed', fontFamily: "'Outfit', sans-serif" }}>
          Loading editor...
        </p>
      </div>
    )
  }
)

export default function EditorPage() {
  const [spec, setSpec] = useState<LogoSpec | null>(null)
  const [sessionId, setSessionId] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [savedUrl, setSavedUrl] = useState<string | null>(null)
  const searchParams = useSearchParams()
  const router = useRouter()

  useEffect(() => {
    const session = searchParams.get('session')
    const index = parseInt(searchParams.get('index') || '0')

    if (!session) {
      router.push('/create')
      return
    }

    setSessionId(session)

    const loadSpec = async () => {
      try {
        const res = await fetch(`/api/session/${session}`)
        const data = await res.json()

        if (!res.ok) {
          console.error('Session error:', data.error)
          router.push('/create')
          return
        }

        // Use selected spec if available, otherwise use by index
        const logoSpec: LogoSpec =
          data.finalSpec ||
          data.selectedSpec ||
          data.specs?.[index] ||
          data.specs?.[0]

        if (!logoSpec) {
          console.error('No spec found in session')
          router.push(`/gallery?session=${session}`)
          return
        }

        setSpec(logoSpec)
        setLoading(false)

      } catch (err) {
        console.error('Load error:', err)
        router.push('/create')
      }
    }

    loadSpec()
  }, [searchParams, router])

  if (loading || !spec) return (
    <div style={{
      minHeight: '100vh',
      background: '#070711',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{
          width: 48, height: 48,
          border: '3px solid rgba(124,58,237,0.2)',
          borderTopColor: '#7c3aed',
          borderRadius: '50%',
          margin: '0 auto 16px',
        }} />
        <p style={{ color: '#7c3aed', fontFamily: "'Outfit', sans-serif" }}>
          Opening editor...
        </p>
      </div>
    </div>
  )

  return (
    <main style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #070711 0%, #0d0d1a 100%)',
      padding: '2rem',
      fontFamily: "'Outfit', sans-serif",
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '2rem',
        maxWidth: 1100,
        margin: '0 auto 2rem',
      }}>
        <button
          onClick={() => router.push(`/gallery?session=${sessionId}`)}
          style={{
            background: 'transparent',
            border: '1px solid rgba(255,255,255,0.08)',
            color: '#64748b',
            padding: '8px 16px',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 13,
            fontFamily: "'Outfit', sans-serif",
          }}
        >
          ← Back to gallery
        </button>

        <h1 style={{
          color: '#f1f5f9', fontSize: 18, fontWeight: 700,
          letterSpacing: '-0.01em',
        }}>
          Logo Editor
        </h1>

        {savedUrl ? (
          <a
            href={savedUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              background: 'rgba(16,185,129,0.15)',
              border: '1px solid rgba(16,185,129,0.3)',
              color: '#34d399',
              padding: '8px 16px',
              borderRadius: 8,
              fontSize: 13,
              textDecoration: 'none',
            }}
          >
            ✓ Saved — View
          </a>
        ) : (
          <div style={{ width: 100 }} />
        )}
      </div>

      {/* Editor */}
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <KonvaEditor
          initialSpec={spec}
          sessionId={sessionId}
          onSave={url => setSavedUrl(url)}
        />
      </div>
    </main>
  )
}