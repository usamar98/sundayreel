import { serverLocale } from "@/lib/server-locale";
import { subjects } from "@/lib/new-routes";
import { Gallery } from "../showcase";
import { Trail, publication } from "../editorial";
import { guides } from "@/lib/guides";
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
  );
}
export default async function Page() {
  const { de, locale, href } = await serverLocale();
  return (
    <>
      <Trail
        locale={locale}
        path="/examples"
        label={de ? "Beispiele" : "Examples"}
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
