 'use client'
// app/gallery/page.tsx
import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { LogoSpec } from '@/lib/types'
import { LogoRenderer } from '@/components/LogoRenderer'

export default function GalleryPage() {
  const [specs, setSpecs] = useState<LogoSpec[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [companyName, setCompanyName] = useState('')
  const searchParams = useSearchParams()
  const router = useRouter()
  const sessionId = searchParams.get('session')

  useEffect(() => {
    if (!sessionId) {
      setError('No session ID in URL')
      setLoading(false)
      return
    }

    const fetchSession = async () => {
      try {
        const res = await fetch(`/api/session/${sessionId}`)
        const text = await res.text()

        if (!res.ok) {
          setError(`Failed to load session: ${text}`)
          setLoading(false)
          return
        }

        const data = JSON.parse(text)
        console.log('Session data:', data)

        const logoSpecs: LogoSpec[] = data.specs || []

        if (logoSpecs.length === 0) {
          setError('No logo specs found. Please try generating again.')
          setLoading(false)
          return
        }

        setSpecs(logoSpecs)
        setCompanyName(data.companyName || '')
        setLoading(false)

      } catch (err: any) {
        setError(err.message)
        setLoading(false)
      }
    }

    fetchSession()
  }, [sessionId])

  const selectLogo = async (spec: LogoSpec, index: number) => {
    // Save the selected spec to Supabase
    await fetch(`/api/session/${sessionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ selectedSpec: spec }),
    })

    // Pass the spec index to the editor
    router.push(`/editor?session=${sessionId}&index=${index}`)
  }

  if (loading) return (
    <div style={pageStyle}>
      <div style={{ textAlign: 'center' }}>
        <div style={spinnerStyle} />
        <p style={{ color: '#a78bfa', fontSize: 18, marginTop: 20 }}>
          Loading your logos...
        </p>
      </div>
    </div>
  )

  if (error) return (
    <div style={pageStyle}>
      <div style={{ textAlign: 'center' }}>
        <p style={{ color: '#f87171', fontSize: 18, marginBottom: 20 }}>{error}</p>
        <button onClick={() => router.push('/create')} style={btnStyle}>
          ← Start Over
        </button>
      </div>
    </div>
  )

  return (
    <main style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0a0f 0%, #0f0f1a 100%)',
      padding: '4rem 2rem',
      fontFamily: "'Outfit', sans-serif",
    }}>
      <div style={{ maxWidth: 960, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 style={{
            fontSize: 36, fontWeight: 800, color: '#f8fafc',
            letterSpacing: '-0.02em', marginBottom: 8,
          }}>
            Choose your concept
          </h1>
          <p style={{ color: '#64748b', fontSize: 15 }}>
            {companyName && `4 unique logos for ${companyName} · `}
            Click any to open the full editor
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '1.5rem',
        }}>
          {specs.map((spec, i) => (
            <div
              key={i}
              onClick={() => selectLogo(spec, i)}
              style={{
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: 20,
                padding: '1.5rem',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLDivElement).style.border = '1px solid rgba(124,58,237,0.5)'
                ;(e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px)'
                ;(e.currentTarget as HTMLDivElement).style.boxShadow = '0 20px 40px rgba(124,58,237,0.15)'
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLDivElement).style.border = '1px solid rgba(255,255,255,0.07)'
                ;(e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)'
                ;(e.currentTarget as HTMLDivElement).style.boxShadow = 'none'
              }}
            >
              <LogoRenderer spec={spec} size={280} />
              <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{
                  background: 'rgba(124,58,237,0.15)',
                  color: '#a78bfa',
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  padding: '4px 10px',
                  borderRadius: 100,
                }}>
                  {spec.style}
                </span>
                <span style={{ color: '#334155', fontSize: 11 }}>
                  {spec.layout.replace('_', ' ')}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div style={{ textAlign: 'center', marginTop: '3rem' }}>
          <button onClick={() => router.push('/create')} style={{
            background: 'transparent',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#64748b',
            padding: '10px 24px',
            borderRadius: 10,
            cursor: 'pointer',
            fontSize: 13,
            fontFamily: "'Outfit', sans-serif",
          }}>
            ← Generate new concepts
          </button>
        </div>
      </div>
    </main>
  )
}

const pageStyle: React.CSSProperties = {
  minHeight: '100vh',
  background: '#0a0a0f',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: "'Outfit', sans-serif",
}

const spinnerStyle: React.CSSProperties = {
  width: 48, height: 48,
  border: '3px solid rgba(124,58,237,0.2)',
  borderTopColor: '#7c3aed',
  borderRadius: '50%',
  animation: 'spin 0.8s linear infinite',
  margin: '0 auto',
}

const btnStyle: React.CSSProperties = {
  background: 'rgba(124,58,237,0.2)',
  border: '1px solid rgba(124,58,237,0.4)',
  color: '#a78bfa',
  padding: '12px 24px',
  borderRadius: 10,
  cursor: 'pointer',
  fontSize: 14,
  fontFamily: "'Outfit', sans-serif",
}