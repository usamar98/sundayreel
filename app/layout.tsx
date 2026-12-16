import "./globals.css";
import type { Metadata } from "next";
import { brand, origin } from "@/lib/catalog";
export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: brand,
  description: "A private film for someone you love.",
  openGraph: {
    title: brand,
    description: "A private film for someone you love.",
  },
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US">
      <body>{children}</body>
    </html>
  );
}
