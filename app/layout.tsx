import { brandConfig } from "@/lib/brand";
import "./globals.css";
import "./locale.css";
import type { Metadata } from "next";
import { brand, origin } from "@/lib/catalog";
import { serverLocale } from "@/lib/server-locale";
import { LocaleProvider } from "./locale";
export async function generateMetadata(): Promise<Metadata> {
  const { de } = await serverLocale();
  const description = de
    ? "Ein persönlicher Film für einen Lieblingsmenschen."
    : "A private film for someone you love.";
  return {
    metadataBase: new URL(origin),
    applicationName: brand,
    appleWebApp: { title: brand, capable: true },
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
      other: process.env.BING_SITE_VERIFICATION
        ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
        : undefined,
    },
    title: brand,
    description,
    openGraph: {
      siteName: brand,
      title: brand,
      description,
      images: [
        {
          url: origin + brandConfig.social,
          width: 1200,
          height: 630,
          alt: brand,
        },
      ],
    },
  };
}
export default async function Root({
  children,
}: {
  children: React.ReactNode;
}) {
  const { locale } = await serverLocale();
  return (
    <html lang={locale}>
      <body>
        <LocaleProvider initial={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
