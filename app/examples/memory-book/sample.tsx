"use client";
import { useCallback, useState, useEffect, useRef } from "react";
import { Globe2 } from "lucide-react";
import { Reader } from "@/app/book";
import { Logo } from "@/app/ui";
import { useLocale } from "@/app/locale";
import { films, storyData, shot } from "@/lib/films";
import type { ReaderData } from "@/lib/book";
import { measure, trackPublicPage } from "@/lib/client";

function album(dance: boolean, de: boolean): ReaderData {
  const t = (en: string, ge: string) => (de ? ge : en);
  const f = storyData(films[dance ? 2 : 1], de);
  const [photo, middle, pair] = [0, 1, 2].map((i) => shot(f.slug, i));
  return {
    version: 1,
    download: true,
    lang: de ? "de" : "en",
    pages: dance
      ? [
          {
            mode: "film",
            photo,
            film: f.video,
            captions: f.captions,
            signature: "",
            alt: t(
              "A kiss outside the registry office",
              "Ein Kuss vor dem Standesamt",
            ),
            caption: t("Just married, 1976", "Frisch verheiratet, 1976"),
            label: t("For Grandma & Grandpa", "Für Oma und Opa"),
            title: t("The kitchen", "Der Tanz"),
            emphasis: t("dance", "in der Küche"),
            note: t(
              "We asked for the name of your wedding song. That’s when we found out you’d never had a first dance.",
              "Wir wollten wissen, wie euer Hochzeitslied hieß. Da haben wir erfahren, dass ihr nie einen ersten Tanz hattet.",
            ),
          },
          {
            mode: "note",
            photo: middle,
            signature: "",
            alt: t(
              "Two cousins moving the wooden table",
              "Zwei Cousins rücken den Holztisch weg",
            ),
            caption: t(
              "Five minutes before the dance",
              "Fünf Minuten vor dem Tanz",
            ),
            label: t("The plan", "Der Plan"),
            title: t("A little", "Ein bisschen"),
            emphasis: t("more room", "mehr Platz"),
            note: t(
              "It took three cousins to move the table and one very patient aunt to keep you on the porch. We put your old record on and opened the door.",
              "Drei von uns mussten den Tisch wegrücken. Eine sehr geduldige Tante hielt euch auf der Veranda auf. Wir legten eure alte Platte auf und öffneten die Tür.",
            ),
            back: t(
              "Move the table.\nPut the needle on track two.\nSave a seat for Aunt June.\n— The cousins",
              "Tisch wegrücken.\nNadel aufs zweite Lied setzen.\nTante June einen Platz freihalten.\n— Die Cousinen und Cousins",
            ),
          },
          {
            mode: "pair",
            photo,
            pair,
            caption: t("The first dance, 2026", "Der erste Tanz, 2026"),
            alt: t(
              "The couple dancing in their kitchen",
              "Das Paar tanzt in seiner Küche",
            ),
            label: t("Your golden anniversary", "Zur goldenen Hochzeit"),
            title: t("Fifty years,", "Fünfzig Jahre,"),
            emphasis: t("one dance.", "ein Tanz."),
            note: t(
              "Grandma, you had your slippers on. Grandpa, you still counted out loud. When the song ended, you asked us to play it again.",
              "Oma, du hattest deine Hausschuhe an. Opa, du hast immer noch laut mitgezählt. Als das Lied zu Ende war, wolltet ihr es gleich noch mal hören.",
            ),
            signature: t(
              "With love, all six grandchildren",
              "In Liebe, eure sechs Enkel",
            ),
          },
        ]
      : [
          {
            mode: "film",
            photo,
            film: f.video,
            captions: f.captions,
            signature: "",
            alt: t(
              "Mom hands Ellie the blue-rimmed plate",
              "Mama reicht Ellie den Teller mit dem blauen Rand",
            ),
            caption: t("Sunday mornings, 1996", "Sonntagmorgen, 1996"),
            label: t("For Mom, on your 60th", "Für Mama zum 60."),
            title: t("The first", "Der erste"),
            emphasis: t("pancake", "Pfannkuchen"),
            note: t(
              "You always said the first one came out funny.\nI thought it was perfect.",
              "Du hast immer gesagt, der erste wird nie so richtig was.\nIch fand ihn perfekt.",
            ),
          },
          {
            mode: "note",
            photo: middle,
            signature: "",
            alt: t(
              "A pancake in Mom’s cast-iron pan",
              "Ein Pfannkuchen in Mamas gusseiserner Pfanne",
            ),
            caption: t(
              "Before anyone else was awake",
              "Bevor die anderen wach waren",
            ),
            label: t("The part you can’t see", "Was du nicht siehst"),
            title: t("Your blue", "Dein blauer"),
            emphasis: t("plate", "Teller"),
            note: t(
              "I brought my own plate downstairs so you’d know I was ready. You kept it all these years. Yesterday I found a note in the cupboard behind it.",
              "Ich brachte meinen Teller mit nach unten, damit du wusstest, dass ich bereit war. Du hast ihn all die Jahre aufgehoben. Gestern habe ich im Schrank dahinter einen Zettel gefunden.",
            ),
            back: t(
              "Ellie likes hers a little pale.\nNo syrup. A squeeze of lemon.\nLet her do it herself.\n— Mom, 1996",
              "Ellie mag ihn lieber hell.\nKein Sirup. Ein Spritzer Zitrone.\nLass sie das selbst machen.\n— Mama, 1996",
            ),
          },
          {
            mode: "pair",
            photo,
            pair,
            caption: t(
              "Same plate, same kitchen",
              "Derselbe Teller, dieselbe Küche",
            ),
            alt: t(
              "Ellie serves breakfast to her mother",
              "Ellie macht ihrer Mutter Frühstück",
            ),
            label: t("Thirty years later", "Dreißig Jahre später"),
            title: t("Your turn,", "Jetzt bist du dran,"),
            emphasis: t("Mom.", "Mama."),
            note: t(
              "I set my alarm for half past five. You were already up, but I heard you tiptoe back upstairs to let me surprise you.",
              "Ich hatte den Wecker auf halb sechs gestellt. Du warst schon auf, aber ich hörte, wie du wieder nach oben geschlichen bist, damit ich dich überraschen konnte.",
            ),
            signature: t("Love, Ellie", "In Liebe, Ellie"),
          },
        ],
  };
}
export function Demo({ dance, initial }: { dance: boolean; initial: number }) {
  const { de, switchTo, href } = useLocale(),
    [second, set] = useState(dance);
  const measured = useRef<boolean | undefined>(undefined);
  useEffect(() => {
    if (measured.current === second) return;
    measured.current = second;
    trackPublicPage();
    measure("book_open");
  }, [second]);
  const page = useCallback((i: number) => {
    const url = new URL(location.href);
    url.searchParams.set("page", String(i + 1));
    history.replaceState(history.state, "", url);
    measure("book_turn");
  }, []);
  const f = storyData(films[second ? 2 : 1], de);
  return (
    <main className="albumStage">
      <div className="albumWrap">
        <header className="albumTop">
          <Logo />
          <div className="albumTabs">
            {[
              de ? "Mamas 60." : "Mom’s 60th",
              de ? "Goldene Hochzeit" : "Grandparents’ 50th",
            ].map((label, i) => (
              <button
                key={i}
                aria-pressed={second === !!i}
                onClick={() => {
                  if (second === !!i) return;
                  set(!!i);
                  const url = new URL(location.href);
                  url.searchParams.delete("page");
                  url.searchParams.set("story", films[i + 1].slug);
                  history.replaceState(history.state, "", url);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="albumLanguage">
            <Globe2 size={17} />
            <select
              aria-label={de ? "Sprache" : "Language"}
              value={de ? "de" : "en"}
              onChange={(e) =>
                switchTo(e.target.value === "de" ? "de-DE" : "en-US")
              }
            >
              <option value="en">English</option>
              <option value="de">Deutsch</option>
            </select>
          </label>
        </header>
        <h1 className="sr-only">{f.title}</h1>
        <Reader
          key={f.slug}
          data={album(second, de)}
          initial={second === dance ? initial : 0}
          onPage={page}
        />
        <div className="albumEnd">
          <a href={href(f.template)}>
            {de ? "Kostenlos ausprobieren" : "Create my free preview"} →
          </a>
          <small>
            {de
              ? "Fiktive Familie · KI-generierte Fotos · Originalmusik"
              : "Fictional family · AI-generated photos · Original music"}
          </small>
        </div>
      </div>
    </main>
  );
}
