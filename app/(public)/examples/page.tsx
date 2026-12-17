import { serverLocale } from "@/lib/server-locale";
import { subjects } from "@/lib/new-routes";
import { Gallery } from "../showcase";
import { Trail, publication } from "../editorial";
import { guides } from "@/lib/guides";
import { films, storyData } from "@/lib/films";
import { origin } from "@/lib/catalog";
import { documentaryPath, watchFilm } from "@/lib/public-films";
export async function generateMetadata() {
  const { locale, de } = await serverLocale();
  return publication(
    "/examples",
    de
      ? "Familienfilme und Erinnerungsbücher entdecken"
      : "Family film examples and interactive memory books",
    de
      ? "Sieh dir 13 kurze Geschichten und einen ganzen Familienfilm an. Finde die erste Frage für deinen Film."
      : "Watch 13 short stories and a full documentary. Find the opening question for a birthday, retirement, anniversary or remembrance.",
    locale,
    "/films/first-pancake-1.webp",
    films[1].posterAlt[de ? 1 : 0],
  );
}
export default async function Page() {
  const { de, locale, href } = await serverLocale();
  const available = [
    watchFilm(documentaryPath, de)!.data,
    ...films.map((f) => storyData(f, de)),
  ];
  return (
    <>
      <Trail
        locale={locale}
        path="/examples"
        label={de ? "Beispiele" : "Examples"}
        extra={[
          {
            "@type": "ItemList",
            name: de ? "Filmbeispiele" : "Family film examples",
            numberOfItems: available.length,
            itemListElement: available.map(({ path, title }, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: title,
              url: origin + href(path),
            })),
          },
        ]}
      />
      <div className="wrap content">
        <h1>
          {de ? "Eine Familie." : "One family story."}
          <br />
          <em>{de ? "Viele Geschichten." : "Many ways to tell it."}</em>
        </h1>
        <p className="intro">
          {de
            ? "Ein Film zum gemeinsamen Anschauen. Ein Erinnerungsbuch zum Aufbewahren. Entdecke unsere erfundenen Geschichten mit KI-generierten Fotos und eigener Musik."
            : "A movie to watch together. A memory book to keep. Explore fictional stories with AI-generated photographs and original music."}
        </p>
        <a href={href("/examples/the-saturday-bus")} className="inlineLink">
          {de
            ? "Den ganzen Film ansehen · Der Samstagsbus"
            : "Watch a full film · The Saturday Bus"}{" "}
          · 1:32 →
        </a>
        <Gallery />
        <h2>{de ? "Ideen für deine Geschichte" : "Ideas for your story"}</h2>
        {Object.keys(subjects).map((k) => (
          <a key={k} className="listRow" href={href("/" + k)}>
            {guides[k].title[de ? 1 : 0]} <span>→</span>
          </a>
        ))}
      </div>
    </>
  );
}
