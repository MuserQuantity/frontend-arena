import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { I18nProvider } from '@/components/i18n/provider'
import { ThemeProvider } from '@/components/theme-provider'
import { Toaster } from '@/components/ui/sonner'
import { SITE_NAME } from '@/lib/constants'
import { getLocale, getServerI18n } from '@/lib/i18n/server'
import { DEFAULT_OG_IMAGE, SITE_URL } from '@/lib/share'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getServerI18n()
  const title = `${SITE_NAME} — ${t('大模型前端与微缩场景实测')}`
  const description = t('用同一条提示词实测各大模型的前端与 3D 微缩场景生成能力。点开即可互动预览、分屏横向对比，支持个人空间、提交结果与 AI 自动审核。')
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: title,
      template: `%s · ${SITE_NAME}`,
    },
    description,
    icons: {
      icon: [
        { url: '/icon-light-32x32.png', sizes: '32x32', media: '(prefers-color-scheme: light)' },
        { url: '/icon-dark-32x32.png', sizes: '32x32', media: '(prefers-color-scheme: dark)' },
        { url: '/icon.svg', type: 'image/svg+xml', sizes: 'any' },
      ],
      apple: { url: '/apple-icon.png', sizes: '180x180' },
    },
    openGraph: {
      type: 'website',
      locale: locale === 'en' ? 'en_US' : 'zh_CN',
      siteName: SITE_NAME,
      url: SITE_URL,
      title,
      description,
      images: [{ ...DEFAULT_OG_IMAGE, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [DEFAULT_OG_IMAGE.url],
    },
  }
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafbfd' },
    { media: '(prefers-color-scheme: dark)', color: '#06070a' },
  ],
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const locale = await getLocale()
  return (
    <html
      lang={locale === 'zh' ? 'zh-CN' : 'en'}
      suppressHydrationWarning
      className={`${geist.variable} ${geistMono.variable} bg-bg`}
    >
      <body className="font-sans antialiased">
        <I18nProvider locale={locale}>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
            {children}
            <Toaster position="top-center" />
          </ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  )
}
