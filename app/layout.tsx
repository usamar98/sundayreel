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
    title: brand,
    description,
    openGraph: { title: brand, description },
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
