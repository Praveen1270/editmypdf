import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";
import { PwaProvider } from "@/components/pwa/PwaProvider";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import { Analytics } from "@vercel/analytics/react";
import Script from "next/script";
import { SITE_CONFIG } from "@/lib/site-config";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#171717" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: {
    default: "EditMyPDF — Free Online PDF Tools",
    template: "%s | EditMyPDF",
  },
  description:
    SITE_CONFIG.description,
  applicationName: "EditMyPDF",
  authors: [{ name: "EditMyPDF Team" }],
  creator: "EditMyPDF",
  publisher: "EditMyPDF",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_CONFIG.url,
    siteName: "EditMyPDF",
    title: "EditMyPDF — Privacy-First PDF Tools in Your Browser",
    description:
      SITE_CONFIG.description,
    images: [
      {
        url: "/icon-512.png",
        width: 512,
        height: 512,
        alt: "EditMyPDF — Privacy-First PDF Tools",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EditMyPDF — Privacy-First PDF Tools in Your Browser",
    description:
      SITE_CONFIG.description,
    images: ["/icon-512.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/logo.png?v=4", sizes: "any", type: "image/png" },
    ],
    apple: [
      { url: "/logo.png?v=4", sizes: "180x180", type: "image/png" },
    ],
  },
  keywords: [
    "pdf tools",
    "merge pdf",
    "split pdf",
    "compress pdf",
    "pdf to images",
    "images to pdf",
    "rotate pdf",
    "watermark pdf",
    "protect pdf",
    "unlock pdf",
    "privacy-first pdf",
    "offline pdf",
    "client-side pdf editor",
  ],
  verification: {
    google: "DC5CGvnpF5XdSlTt6N7RZ9KqCbhsTYp9es7SttfqSL4",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="scroll-smooth">
      <head>
        <meta
          name="google-site-verification"
          content="DC5CGvnpF5XdSlTt6N7RZ9KqCbhsTYp9es7SttfqSL4"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('editmypdf-theme')||localStorage.getItem('pdfkit-theme')||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body data-clarity-mask="true" className="min-h-screen bg-background text-foreground selection:bg-primary selection:text-primary-foreground antialiased font-sans">
        <ThemeProvider>
          <PwaProvider>
            {/* Hidden install button so AppShell can invoke it */}
            <div className="hidden">
              <InstallAppButton id="editmypdf-hidden-install-btn" />
            </div>
            <AppShell>{children}</AppShell>
          </PwaProvider>
        </ThemeProvider>
        {process.env.VERCEL === "1" && <Analytics />}
        <Script
          id="microsoft-clarity"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "yz5bk3w3ww");`,
          }}
        />
      </body>
    </html>
  );
}
