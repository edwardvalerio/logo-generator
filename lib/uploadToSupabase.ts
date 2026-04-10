// lib/uploadToSupabase.ts
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_ANON_KEY!
)

export async function uploadBase64ToSupabase(
  base64String: string,
  fileName: string
): Promise<string | null> {
  try {
    // Strip the data:image/png;base64, prefix if present
    const base64Data = base64String.replace(/^data:image\/\w+;base64,/, '')

    // Convert base64 to a Buffer
    const buffer = Buffer.from(base64Data, 'base64')

    // Upload to Supabase Storage
    const filePath = `generated/${Date.now()}-${fileName}.png`

    const { data, error } = await supabase.storage
      .from('logos')
      .upload(filePath, buffer, {
        contentType: 'image/png',
        upsert: false
      })

    if (error) {
      console.error('Supabase upload error:', error.message)
      return null
    }

    // Get the public URL
    const { data: urlData } = supabase.storage
      .from('logos')
      .getPublicUrl(filePath)

    return urlData.publicUrl

  } catch (err: any) {
    console.error('Upload failed:', err.message)
    return null
  }
}