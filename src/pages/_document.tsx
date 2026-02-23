import { theme } from '@/theme'
import { ColorModeScript } from '@chakra-ui/react'
import NextDocument, { Html, Main, Head, NextScript } from 'next/document'

/**
 * @see https://chakra-ui.com/docs/styled-system/color-mode#for-nextjs
 */
export default class Document extends NextDocument {
  render() {
    return (
      <Html lang="en" suppressHydrationWarning>
        <Head>
          {/* Common Meta Tags */}
          <meta name="description" content="Build Your Fortune ，where creators turn culture into capital" />
          <meta name="keywords" content="GENG, culture, creator, crypto, blockchain" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          
          {/* Open Graph Meta Tags (Facebook, LinkedIn, etc.) */}
          <meta property="og:type" content="website" />
          <meta property="og:title" content="Build Your Fortune on GENG" />
          <meta property="og:description" content="Build Your Fortune ，where creators turn culture into capital" />
          <meta property="og:image" content="https://geng.one/images/og_image.jpg" />
          <meta property="og:url" content="https://geng.one" />
          <meta property="og:site_name" content="GENG" />
          
          {/* Twitter Card Meta Tags */}
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:site" content="@Geng" />
          <meta name="twitter:title" content="Build Your Fortune on GENG" />
          <meta name="twitter:description" content="Build Your Fortune ，where creators turn culture into capital" />
          <meta name="twitter:image" content="https://geng.one/images/twitter_card.jpg" />
          
          {/* Discord Meta Tags */}
          <meta name="og:image:width" content="1200" />
          <meta name="og:image:height" content="630" />
          
          {/* Telegram Meta Tags */}
          <meta property="og:image:type" content="image/jpeg" />
          
          {/* WhatsApp Meta Tags (uses OG tags) */}
          {/* Apple Meta Tags */}
          <meta name="apple-mobile-web-app-capable" content="yes" />
          <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
          <meta name="apple-mobile-web-app-title" content="GENG" />
          <meta name="apple-mobile-web-app-icon" content="https://geng.one/logo.png" />
          
          {/* Additional Open Graph Tags */}
          <meta property="og:locale" content="en_US" />
        </Head>
        <body>
          {/* 👇 Here's the script */}
          <ColorModeScript initialColorMode={theme.config.initialColorMode} />
          <Main />
          <NextScript />
        </body>
      </Html>
    )
  }
}
