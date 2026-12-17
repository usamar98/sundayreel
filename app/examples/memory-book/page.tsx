import { serverLocale } from "@/lib/server-locale";
import { publication, Trail } from "@/app/(public)/editorial";
import { Demo } from "./sample";
import { films } from "@/lib/films";
import "./book.css";
export async function generateMetadata() {
  const { locale, de } = await serverLocale();
  const title = de
    ? "Interaktives Erinnerungsbuch mit Film"
    : "Explore an interactive memory book";
  const description = de
    ? "Blättere durch zwei Familiengeschichten, spiele den Film ab und lies die Notizen hinter den Fotos."
    : "Open two fictional family albums, play a birthday or anniversary film and turn the photos over to read a note.";
  return publication(
    "/examples/memory-book",
    title,
    description,
    locale,
    "/films/first-pancake-1.webp",
    films[1].posterAlt[de ? 1 : 0],
  );
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ story?: string; page?: string }>;
}) {
  const { story, page } = await searchParams;
  const { locale, de } = await serverLocale();
  return (
    <>
      <Trail
        schemaOnly
        path="/examples/memory-book"
        locale={locale}
        label={de ? "Erinnerungsbuch" : "Memory book"}
      />
      <Demo
        dance={story === "kitchen-dance"}
        initial={Math.max(
          0,
          Math.min(2, (Number.parseInt(page || "1") || 1) - 1),
        )}
      />
    </>
  );
}
