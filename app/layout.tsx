import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { GoogleAnalytics } from "@next/third-parties/google";
import CookieConsentBanner from "@/components/common/CookieConsentBanner";
import "./globals.css";
import { Toaster } from "sonner";
import Script from "next/script";

// Primary Body Font
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

// Display / Heading Font
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

// Configure base URL for Open Graph images
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL!;

const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Globexmall - Modern Fashion & Beauty Essentials",
    template: "%s | Globexmall",
  },
  description:
    "The ultimate multivendor shopping mall for everything shoppable onlinne. Modern fashion and beauty essentials for everyday use.",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Globexmall",
    title: "Globexmall - Modern Fashion & Beauty Essentials",
    description:
      "The ultimate multivendor shopping mall for everything shoppable onlinne. Modern fashion and beauty essentials for everyday use.",
    images: [
      {
        url: "/og-image.jpeg", // Create and put this image in your public/ folder (1200x630px recommended)
        width: 1200,
        height: 630,
        alt: "Globexmall Multivendor store",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Globexmall - Modern Fashion & Beauty Essentials",
    description:
      "Modern fashion and beauty essentials for the woman becoming everything she imagined.",
    images: ["/og-image.jpeg"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${plusJakarta.variable} h-full antialiased`}
    >
      <body className="min-h-screen bg-background text-foreground font-sans antialiased">
        {children}
        {gaId && (
          <>
            <Script id="google-consent-default" strategy="beforeInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('consent', 'default', {
                  analytics_storage: 'denied',
                  ad_storage: 'denied',
                  ad_user_data: 'denied',
                  ad_personalization: 'denied',
                  wait_for_update: 500
                });
              `}
            </Script>
            <GoogleAnalytics gaId={gaId} />
          </>
        )}
        <CookieConsentBanner />
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            style: {
              background: "#171514",
              color: "#FFFFFF",
              borderColor: "#2A2725",
              fontSize: "12px",
              fontFamily: "var(--font-sans)",
            },
          }}
        />
      </body>
    </html>
  );
}
