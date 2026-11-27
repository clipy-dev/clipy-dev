import type { Metadata, Viewport } from 'next';

import { Providers } from '@/components/providers';

import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://clipy.dev'),
  title: {
    default: 'Clipy.dev — 下一代的極速網站託管平台',
    template: '%s · Clipy.dev',
  },
  description:
    '結合 GitHub 自動部署與拖曳上傳，為靜態與動態網站提供無縫的開發體驗。',
  openGraph: {
    type: 'website',
    siteName: 'Clipy.dev',
    locale: 'zh_TW',
  },
  robots: { index: true, follow: true },
  icons: { icon: '/favicon.ico' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0b' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
