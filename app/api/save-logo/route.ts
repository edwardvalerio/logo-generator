 // app/api/save-logo/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const runtime = 'nodejs'  // ← force Node runtime explicitly

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    let body: any
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const { sessionId, imageDataUrl, finalSpec } = body

    if (!sessionId || !imageDataUrl) {
      return NextResponse.json(
        { error: 'Missing sessionId or imageDataUrl' },
        { status: 400 }
      )
    }

    // Convert base64 → Buffer
    const base64Data = imageDataUrl.replace(/^data:image\/\w+;base64,/, '')
    const buffer = Buffer.from(base64Data, 'base64')
    const filePath = `exports/${sessionId}-${Date.now()}.png`

    // Upload to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from('logos')
      .upload(filePath, buffer, {
        contentType: 'image/png',
        upsert: true,
      })

    if (uploadError) {
      console.error('Storage upload error:', uploadError.message)
      return NextResponse.json({ error: uploadError.message }, { status: 500 })
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('logos')
      .getPublicUrl(filePath)

    const exportUrl = urlData.publicUrl

    // Update session record
    const { error: updateError } = await supabase
      .from('logo_sessions')
      .update({ final_spec: finalSpec, export_url: exportUrl })
      .eq('id', sessionId)

    if (updateError) {
      console.error('Session update error:', updateError.message)
      // Don't fail — export URL is still valid even if DB update fails
    }

    return NextResponse.json({ exportUrl })

  } catch (err: any) {
    console.error('Save logo unhandled error:', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}