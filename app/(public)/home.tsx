import { serverLocale } from "@/lib/server-locale";
import { ArrowUpRight, Film, ImagePlus, AudioLines, Gift } from "lucide-react";
import { main, price, sampleLines, samplePath } from "@/lib/catalog";
import { Featured, HeroFilm } from "./showcase";
import { Print } from "./interactive";
import { Start } from "../ui";
export function Strip() {
  return (
    <div className="stripWindow" aria-hidden="true">
      <div className="strip">
        {[6, 3, 1, 2, 7, 5, 4, 8, 6, 1, 3, 2, 7].map((n, i) => (
          <div className="still" key={i}>
            <img
              src={"/stills/strip-" + n + ".webp"}
              alt=""
              width={506}
              height={335}
              loading="lazy"
              fetchPriority="low"
            />
            <span>{13 + i}A</span>
          </div>
        ))}
      </div>
    </div>
  );
}
export async function Home({ sixty = false }: { sixty?: boolean }) {
  const { de, t, href, locale } = await serverLocale();
  const path = sixty ? "/studio?occasion=sixty" : "/studio";
  return (
    <>
      <section className="hero wrap">
        <div className="lead">
          <div className="eyebrow">
            <Film size={17} />
            {sixty
              ? t("A film for their 60th")
              : t("Personalized family films")}
          </div>
          <h1>
            {sixty ? (
              <>
                {t("Their 60th")} <br />
                {t("birthday, told")} <br />
                <em>{t("by the people")}</em> <br />
                {t("they love.")}
              </>
            ) : (
              <>
                {t("Give them a")} <br />
                {t("birthday film")}
                {de ? "," : ""} <br />
                <em>{t("only your family")}</em> <br />
                {t("could make.")}
              </>
            )}
          </h1>
          <p>
            {t(
              "Start with one photo and the story behind it. Watch your first 15 seconds free.",
            )}
          </p>
        </div>
        <HeroFilm path={path} />
      </section>
      <Strip />
      {sixty && (
        <section className="wrap section two">
          <div>
            <h2>{t("Where to start with Mom or Dad")}</h2>
            <h3>{t("For Mom")}</h3>
            <p>
              {t(
                "What could you hear her doing in the kitchen before anyone else woke up?",
              )}
            </p>
            <h3>{t("For Dad")}</h3>
            <p>
              {t(
                "Which turn on the drive home meant you had extra time together?",
              )}
            </p>
          </div>
          <div className="paper">
            <h3>{t("60th birthday party checklist")}</h3>
            {[
              t("Pick one photo with a story."),
              t("Gather ") +
                main.min +
                "–" +
                main.max +
                t(" pictures. Invite relatives if you like."),
              t("Check names, dates, sound and captions."),
              t("Download the MP4. Test it on the party screen."),
              t("Print the gift card and check the reveal time."),
            ].map((t) => (
              <label className="check" key={t}>
                <input type="checkbox" />
                {t}
              </label>
            ))}
            <Print />
          </div>
        </section>
      )}
      <Featured>
        <section className="wrap section two" id="scene">
          <div className="printPhoto">
            <img
              src="/stills/duffel.webp"
              alt={t("Worn sports bag on a sunlit car seat")}
              loading="lazy"
              width={1536}
              height={1024}
              fetchPriority="low"
            />
            <span>{t("After practice, with Dad")}</span>
          </div>
          <article>
            <div className="eyebrow">{t("From memory to movie")}</div>
            <h2>
              {t("It started with")} <em>{t("a car ride.")}</em>
            </h2>
            <p>
              {t(
                "In this fictional example, a daughter remembered her dad taking the long way home after practice. Years later, she asked him why. The scene ends with his exact words.",
              )}
            </p>
            <blockquote>{t(sampleLines[2])}</blockquote>
            <a className="inlineLink" href={href(samplePath)}>
              {t("See the three cuts and edit a copy")}{" "}
              <ArrowUpRight size={17} />
            </a>
          </article>
        </section>
      </Featured>
      <div className="tint">
        <section className="wrap section" id="how">
          <div className="eyebrow">{t("How it works")}</div>
          <h2>
            {t("From your camera roll")} <em>{t("to the big screen.")}</em>
          </h2>
          <div className="three">
            {[
              [
                ImagePlus,
                t("Pick a photograph"),
                t(
                  "Write or record the part we can’t see. You’ll get a 15-second opening before you need to sign up.",
                ),
              ],
              [
                AudioLines,
                t("Shape the story"),
                t(
                  "Add memories, fix the crop and keep your own voice. Invite relatives after the opening, or make it all yourself.",
                ),
              ],
              [
                Gift,
                t("Give them the film"),
                t(
                  "Review every scene before paying. Print a gift card, set a reveal time or download the movie for the party.",
                ),
              ],
            ].map(([Icon, t, p], i) => (
              <article key={i}>
                <Icon />
                <h3>{String(t)}</h3>
                <p>{String(p)}</p>
              </article>
            ))}
          </div>
          <a
            className="inlineLink"
            href={href("/tools/birthday-video-planner")}
          >
            {t("Plan your running time")} <ArrowUpRight size={17} />
          </a>
        </section>
      </div>
      <section className="wrap section two">
        <article>
          <div className="eyebrow">{t("The private reveal")}</div>
          <h2>
            {t("Save a seat")} <em>{t("beside them.")}</em>
          </h2>
          <p>
            {main.book
              ? t(
                  "One family story. A movie to watch together and an interactive memory book to keep. The",
                  "Eine Familiengeschichte. Ein Film zum gemeinsamen Anschauen und ein interaktives Erinnerungsbuch zum Aufbewahren. Das Paket",
                )
              : t("A dedication, a private link and a film to keep. The")}{" "}
            {de ? t(main.name) : main.name.toLowerCase()} {t("includes")}{" "}
            {main.min}–{main.max} {t("photos, up to")} {main.notes}{" "}
            {t("voice notes and a")} {main.height}
            {t("p download for")} {price("family", "US", locale)} {t("once.")}
          </p>
          <div className="row">
            <Start path={path} />
            <a href={href("/pricing")}>{t("See what’s included")}</a>
          </div>
        </article>
        <img
          className="feature"
          src="/stills/8.webp"
          alt={t("Illustrative portrait of a daughter hugging her father")}
          loading="lazy"
          width={506}
          height={335}
        />
      </section>
      <section className="wrap narrow section">
        <h2>{t("Before you begin")}</h2>
        <details id="first-memory">
          <summary>
            {sixty
              ? t(
                  "What should I say for a parent’s 60th?",
                  "Was sage ich Mama oder Papa zum 60. Geburtstag?",
                )
              : t(
                  "How do I turn family photos into a documentary?",
                  "Wie wird aus Familienfotos ein Film?",
                )}
          </summary>
          <p>
            {sixty ? (
              <>
                {t(
                  "Start with something you still do the way they taught you. Tell them the first time you noticed it. Try a message for",
                  "Erzähl, was du bis heute genauso machst, wie du es von ihnen gelernt hast. Wann ist dir das zum ersten Mal aufgefallen? Hier findest du Ideen für",
                )}{" "}
                <a href={href("/birthday-video-for-mom")}>
                  {de ? "Mama" : "Mom"}
                </a>{" "}
                {de ? "oder" : "or"}{" "}
                <a href={href("/birthday-video-for-dad")}>
                  {de ? "Papa" : "Dad"}
                </a>
                .
              </>
            ) : (
              <>
                {t(
                  "Choose one memory, then find a photo from before it and one from years later. Tell the story in your own voice or in captions. You can",
                  "Wähle eine Erinnerung und suche dazu ein Bild von früher und eins von heute. Erzähl die Geschichte mit deiner Stimme oder mit Untertiteln. Du kannst",
                )}{" "}
                <a href={href("/family-documentary-maker")}>
                  {de
                    ? "deinen Familienfilm planen"
                    : "plan your family documentary"}
                </a>{" "}
                {de ? "oder" : "or"}{" "}
                <a href={href("/examples/the-saturday-bus")}>
                  {de
                    ? "ein ganzes Beispiel ansehen"
                    : "watch a complete example"}
                </a>
                .
              </>
            )}
          </p>
        </details>
        {main.book && (
          <details>
            <summary>
              {t(
                "What can we put in the memory book?",
                "Was können wir ins Erinnerungsbuch aufnehmen?",
              )}
            </summary>
            <p>
              {t(
                "Use the photos and voices from your film. Turn a photo over to read a hidden letter, slide between two generations or replay the whole film. Your family can open the private link in a browser.",
                "Verwende Fotos und Stimmen aus deinem Film. Hinter einem Foto kann sich ein Brief verstecken. Vergleiche zwei Generationen oder spiele den ganzen Film ab. Deine Familie öffnet den privaten Link einfach im Browser.",
              )}{" "}
              <a href={href("/examples/memory-book")}>
                {t("Explore a memory book", "Erinnerungsbuch entdecken")} ↗
              </a>
              {" · "}
              <a href={href("/digital-memory-book")}>
                {de ? "Ein eigenes Buch planen" : "Plan your own book"}
              </a>
            </p>
          </details>
        )}
        <details id="solo">
          <summary>
            {t("Can I make a 60th birthday film without relatives?")}
          </summary>
          <p>
            {t(
              "Yes. You can write every line, use your own voice or let the captions carry the story. Unanswered invitations never hold up your film.",
            )}
          </p>
        </details>
        <details id="changes">
          <summary>{t("Can I fix a name or a date before I pay?")}</summary>
          <p>
            {t(
              "Yes. Unlock the scene, correct the text and approve it again. Watch the full storyboard before checkout.",
            )}
          </p>
        </details>
        <details id="who">
          <summary>{t("Who gets to watch?")}</summary>
          <p>
            {t(
              "Your project is private. Only give the reveal link to people you trust. Add a PIN or revoke it in your studio.",
            )}{" "}
            <a href={href("/privacy")}>
              {t("See privacy and deletion options.")}
            </a>
          </p>
        </details>
      </section>
    </>
  );
}
