 // app/api/generate/route.ts
import { NextRequest, NextResponse } from 'next/server'
import Groq from 'groq-sdk'
import { createClient } from '@supabase/supabase-js'
import { LogoSpec } from '@/lib/types'

export async function POST(req: NextRequest) {
  try {
    // ── Validate env vars ──────────────────────────────────────
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: 'Missing OPENAI_API_KEY' }, { status: 500 })
    }
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ error: 'Missing Supabase env vars' }, { status: 500 })
    }

    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // ── Parse request body ─────────────────────────────────────
    let body: { companyName: string; industry: string; keywords: string }
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
    }

    const { companyName, industry, keywords } = body
    if (!companyName || !industry || !keywords) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // ── Ask GPT-4o for 4 distinct logo specs ──────────────────
    const systemPrompt = `You are a world-class brand identity designer. 
You generate logo design specifications as structured JSON.
Your specs drive an SVG renderer — every value must be precise and intentional.
Return ONLY valid JSON — no markdown, no explanation, no code fences.`

    const userPrompt = `Design 4 distinctly different logo concepts for:
Company: "${companyName}"
Industry: ${industry}
Keywords: ${keywords}

Return a JSON array of exactly 4 logo spec objects. Each must use a different style and layout.
Use these exact types:

icon.type: "circle" | "hexagon" | "triangle" | "square" | "diamond" | "shield" | "star" | "none"
layout: "icon_top" | "icon_left" | "icon_right" | "stacked" | "text_only"
style: "minimalist" | "bold" | "elegant" | "playful" | "corporate" | "geometric" | "retro"
font options: "Playfair Display" | "Oswald" | "Bebas Neue" | "Montserrat" | "Raleway" | "Poppins" | "Merriweather" | "Lora" | "Cormorant Garamond" | "Space Mono" | "Righteous" | "Urbanist" | "Outfit"
weight options: "300" | "400" | "600" | "700" | "800" | "900"

JSON format:
[
  {
    "style": "minimalist",
    "layout": "icon_left",
    "background": "#ffffff",
    "icon": {
      "type": "circle",
      "color": "#1a1a2e",
      "secondaryColor": "#4a90e2",
      "size": 100
    },
    "text": {
      "primary": "${companyName}",
      "font": "Montserrat",
      "weight": "700",
      "size": 48,
      "color": "#1a1a2e",
      "letterSpacing": 2,
      "uppercase": false
    },
    "tagline": {
      "text": "short relevant tagline",
      "font": "Montserrat",
      "weight": "300",
      "size": 16,
      "color": "#666666",
      "letterSpacing": 4
    }
  }
  // ... 3 more with very different styles, colors, fonts, layouts
]

Make each concept feel like it came from a different design agency. 
Vary: color palettes, typography choices, icon shapes, layouts, moods.
Keep background colors varied — don't default to white for all.`

    const completion = await groq.chat.completions.create({
  model: 'llama-3.3-70b-versatile',  // free, excellent at JSON
  messages: [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ],
  temperature: 0.9,
  max_tokens: 2000,
})

    const rawContent = completion.choices[0].message.content || '[]'

    // Strip any accidental markdown fences
    const cleanJson = rawContent
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim()

    let logoSpecs: LogoSpec[]
    try {
      logoSpecs = JSON.parse(cleanJson)
    } catch (parseErr) {
      console.error('JSON parse error:', parseErr)
      console.error('Raw content:', rawContent)
      return NextResponse.json(
        { error: 'Failed to parse AI response as JSON', raw: rawContent },
        { status: 500 }
      )
    }

    if (!Array.isArray(logoSpecs) || logoSpecs.length === 0) {
      return NextResponse.json({ error: 'AI returned no logo specs' }, { status: 500 })
    }

    // ── Save session to Supabase ───────────────────────────────
    const { data, error: dbError } = await supabase
      .from('logo_sessions')
      .insert({
        company_name: companyName,
        industry,
        keywords: keywords.split(',').map((k: string) => k.trim()),
        logo_specs: logoSpecs,
      })
      .select()
      .single()

    if (dbError) {
      console.error('Supabase insert error:', dbError)
      return NextResponse.json({ error: dbError.message }, { status: 500 })
    }

    return NextResponse.json({
      sessionId: data.id,
      specs: logoSpecs,
    })

  } catch (err: any) {
    console.error('Generate route error:', err)
    return NextResponse.json(
      { error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}