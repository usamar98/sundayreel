import { brand } from "@/lib/brand";
import { serverLocale } from "@/lib/server-locale";
export async function generateMetadata() {
  const { de } = await serverLocale();
  return {
    title: (de ? "Film wieder öffnen" : "Recover your film") + " | " + brand,
    robots: { index: false, follow: false },
  };
}
export default function ResumeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
