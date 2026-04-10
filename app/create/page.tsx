'use client'
// app/create/page.tsx
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function CreatePage() {
  const [form, setForm] = useState({
    companyName: 'Acme Corp',
    industry: 'Tech',
    keywords: 'innovation, future, technology',
  })
  const [loading, setLoading] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter() 

  // test

  const handleSubmit = async () => {
    if (!form.companyName || !form.industry || !form.keywords) {
      setError('Please fill in all fields.')
      return
    }

    setLoading(true)
    setError(null)

    // Live elapsed timer
    const timer = setInterval(() => setElapsed(e => e + 1), 1000)

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      const text = await res.text()

      if (!res.ok) {
        const parsed = JSON.parse(text)
        setError(parsed.error || 'Generation failed. Check the console.')
        return
      }

      const data = JSON.parse(text)
      router.push(`/gallery?session=${data.sessionId}`)

    } catch (err: any) {
      setError(err.message)
    } finally {
      clearInterval(timer)
      setLoading(false)
    }
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0a0a0f 0%, #0f0f1a 50%, #0a0a0f 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Outfit', sans-serif",
        padding: '2rem',
      }}
    >
      <div style={{ width: '100%', maxWidth: 480 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(124,58,237,0.15)',
            border: '1px solid rgba(124,58,237,0.3)',
            borderRadius: 100,
            padding: '6px 16px',
            marginBottom: 20,
          }}>
            <span style={{ color: '#a78bfa', fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              ✦ AI Logo Generator
            </span>
          </div>
          <h1 style={{
            fontSize: 42,
            fontWeight: 800,
            color: '#f8fafc',
            lineHeight: 1.1,
            marginBottom: 12,
            letterSpacing: '-0.02em',
          }}>
            Build your brand<br />
            <span style={{ color: '#7c3aed' }}>in seconds</span>
          </h1>
          <p style={{ color: '#64748b', fontSize: 15 }}>
            Describe your company, get 4 unique logos instantly.
          </p>
        </div>

        {/* Form card */}
        <div style={{
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 20,
          padding: '2rem',
        }}>
          <Field
            label="Company Name"
            placeholder="e.g. Acme Corp"
            value={form.companyName}
            onChange={v => setForm({ ...form, companyName: v })}
          />
          <Field
            label="Industry"
            placeholder="e.g. Tech, Fitness, Finance, Food"
            value={form.industry}
            onChange={v => setForm({ ...form, industry: v })}
          />
          <Field
            label="Keywords"
            placeholder="e.g. modern, bold, trustworthy, minimal"
            value={form.keywords}
            onChange={v => setForm({ ...form, keywords: v })}
            hint="Separate with commas — describe the feeling you want"
          />

          {error && (
            <p style={{
              color: '#f87171', fontSize: 13, marginBottom: 16,
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.2)',
              borderRadius: 8, padding: '10px 14px',
            }}>
              {error}
            </p>
          )}

          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              width: '100%',
              background: loading
                ? 'rgba(124,58,237,0.4)'
                : 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
              color: 'white',
              fontWeight: 700,
              fontSize: 15,
              padding: '14px',
              borderRadius: 12,
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
              letterSpacing: '0.01em',
            }}
          >
            {loading
              ? `Designing your logos... ${elapsed}s`
              : 'Generate My Logos →'
            }
          </button>

          {loading && (
            <p style={{ color: '#475569', fontSize: 12, textAlign: 'center', marginTop: 12 }}>
              GPT-4o is crafting 4 unique concepts — usually 5–15 seconds
            </p>
          )}
        </div>
      </div>
    </main>
  )
}

function Field({
  label, placeholder, value, onChange, hint
}: {
  label: string
  placeholder: string
  value: string
  onChange: (v: string) => void
  hint?: string
}) {
  return (
    <div style={{ marginBottom: 20 }}>
      <label style={{
        display: 'block', color: '#94a3b8', fontSize: 12,
        fontWeight: 500, textTransform: 'uppercase',
        letterSpacing: '0.08em', marginBottom: 8,
      }}>
        {label}
      </label>
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: '100%',
          background: '#0f172a',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 10,
          padding: '12px 14px',
          color: '#f1f5f9',
          fontSize: 14,
          outline: 'none',
          boxSizing: 'border-box',
          fontFamily: "'Outfit', sans-serif",
        }}
      />
      {hint && (
        <p style={{ color: '#334155', fontSize: 11, marginTop: 5 }}>{hint}</p>
      )}
    </div>
  )
}