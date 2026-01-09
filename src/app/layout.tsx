import type { Metadata } from 'next'
import { Inter, IBM_Plex_Mono } from 'next/font/google'
import { ReactQueryProvider } from '@/lib/react-query/provider'
import { ToastProvider } from '@/interface/components/ui'
// getFaviconMetadata removed - not currently used
// import { getFaviconMetadata } from '@/interface/components/branding/Favicon'
import './globals.css'

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
  preload: true,
  fallback: ['system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
})

const ibmPlexMono = IBM_Plex_Mono({
  variable: '--font-ibm-plex-mono',
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'swap',
})

// Cache favicon metadata to avoid async overhead on every request
const faviconMetadata: Metadata['icons'] = {
  icon: [
    { url: '/favicon.ico', sizes: 'any' },
    { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
  ],
  apple: [
    { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
  ],
}

export function generateMetadata(): Metadata {
  return {
    title: {
      default: 'Doculet - Document Verification Platform',
      template: '%s | Doculet',
    },
    description: 'Secure document verification and credential management for students, sponsors, and universities.',
    keywords: ['document verification', 'student credentials', 'sponsorship', 'university verification'],
    icons: faviconMetadata,
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${ibmPlexMono.variable} font-sans antialiased`}>
        <ReactQueryProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </ReactQueryProvider>
      </body>
    </html>
  )
}
