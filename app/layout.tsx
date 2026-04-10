// app/layout.tsx
import type { Metadata } from 'next'
import { googleFontsUrl } from '@/lib/fonts'

export const metadata: Metadata = {
  title: 'Logo Generator — AI-Powered Brand Design',
  description: 'Create a professional logo in seconds with AI',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={googleFontsUrl()} rel="stylesheet" />
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { background: #070711; }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </head>
      <body>{children}</body>
    </html>
  )
}