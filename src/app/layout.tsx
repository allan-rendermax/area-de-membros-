import type { Metadata, Viewport } from 'next'
import { Fraunces, Inter } from 'next/font/google'
import { MemberSpeedInsights } from '@/components/observability/speed-insights'
import './globals.css'

const inter = Inter({ variable: '--font-inter', subsets: ['latin'] })
const fraunces = Fraunces({ variable: '--font-natal', subsets: ['latin'], weight: ['600', '700'], display: 'swap', preload: false })

export const metadata: Metadata = {
  title: 'Área de Membros',
  description: 'Seus produtos em um só lugar',
}

export const viewport: Viewport = {
  themeColor: '#0b0b0c',
  colorScheme: 'dark',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-fundo text-texto">{children}<MemberSpeedInsights /></body>
    </html>
  )
}
