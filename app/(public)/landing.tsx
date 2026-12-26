import QRCode from "qrcode";
import { ArrowUpRight, Check, LockKeyhole, Mic, Sun } from "lucide-react";
import { serverLocale } from "@/lib/server-locale";
import {
  directorEnabled,
  motionOptions,
  narrationEnabled,
} from "@/lib/film-ai";
import {
  enabled,
  offers,
  origin,
  planName,
  limits,
  clock,
} from "@/lib/catalog";
import { Opening } from "./opening";
import { StripGallery, StartPreview } from "./screening";
import {
  Album,
  GiftSample,
  MobileAction,
  Transformation,
} from "./landing-demos";
import { Plans } from "./plans";
import "./landing.css";

export async function Landing() {
  const { t, href, de, locale } = await serverLocale();
  const checkout =
    process.env.ENABLE_LIVE === "1" &&
    process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_");
  const director = enabled.filter(
    (k) => checkout && directorEnabled(offers[k].from),
  );
  const motion = checkout && motionOptions().length > 0;
  const voice = checkout && narrationEnabled();
  const card = await QRCode.toString(origin + href("/") + "#gift", {
    type: "svg",
    margin: 3,
    errorCorrectionLevel: "M",
    color: { dark: "#24231d", light: "#fffdf8" },
  });
  const qr =
    "data:image/svg+xml;base64," + Buffer.from(card).toString("base64");
  const bookEditions = enabled
    .filter((k) => offers[k].book)
    .map((k) => planName(offers[k].name, locale))
    .join(de ? " und " : " and ");
  return (
    <div className="landing">
      <Opening />
      <Transformation />
      <StripGallery />
      <Album />
      <section className="wrap familyTake">
        <div className="familyPhotos">
          <img
            width={506}
            height={335}
            loading="lazy"
            src="/films/the-old-bicycle-2.webp"
            alt={t(
              "A grandfather helping a child ride a bicycle",
              "Opa hilft einem Kind beim Radfahren",
            )}
          />
          <figure>
            <img
              width={506}
              height={335}
              loading="lazy"
              src="/films/the-old-bicycle-3.webp"
              alt={t(
                "The next generation learning to ride",
                "Die nächste Generation lernt Rad fahren",
              )}
            />
            <figcaption>
              {t("Now it’s my turn.", "Jetzt bin ich dran.")}
            </figcaption>
          </figure>
        </div>
        <article>
          <div className="eyebrow">
            <Mic size={16} />
            {t("Family contributions", "Beiträge der Familie")}
          </div>
          <h2>
            {t("Ask who else", "Frag, wer sich")}{" "}
            <em>{t("remembers.", "noch erinnert.")}</em>
          </h2>
          <p>
            {t(
              "After your preview, send relatives a private invitation. They can add photos, memories and voice notes without an account. You decide what goes in.",
              "Verschick nach der Vorschau eine private Einladung. Deine Familie kann ohne Konto Fotos, Erinnerungen und Sprachnachrichten beisteuern. Du entscheidest, was in den Film kommt.",
            )}
          </p>
          <a className="inlineLink" href={href("/examples/the-old-bicycle")}>
            {t("Watch The Old Bicycle", "Das alte Fahrrad ansehen")}{" "}
            <ArrowUpRight size={16} />
          </a>
        </article>
      </section>
      <GiftSample qr={qr} />
      <div className="editionBand">
        <div className="wrap">
          <Plans home guided />
        </div>
      </div>
      <section className="wrap answers" id="faq">
        <article>
          <div className="eyebrow">
            <LockKeyhole size={16} />
            {t("Private by default", "Von Anfang an privat")}
          </div>
          <h2>
            {t("For your family.", "Für deine Familie.")}{" "}
            <em>{t("In your hands.", "In deiner Hand.")}</em>
          </h2>
          <ul>
            {[
              t(
                "Only share the gift when you’re ready.",
                "Teile das Geschenk erst, wenn du bereit bist.",
              ),
              t(
                "Set a PIN, limit downloads or revoke the link.",
                "Lege eine PIN fest, beschränke Downloads oder widerrufe den Link.",
              ),
              t(
                "Keep your originals and delete the project from Studio.",
                "Behalte deine Originale und lösche das Projekt im Studio.",
              ),
            ].map((line) => (
              <li key={line}>
                <Check size={17} />
                {line}
              </li>
            ))}
          </ul>
          <a className="inlineLink" href={href("/privacy")}>
            {t(
              "Privacy, storage and deletion",
              "Datenschutz, Speicherung und Löschung",
            )}{" "}
            ↗
          </a>
        </article>
        <div className="questions">
          <h2>
            {t("A few questions", "Noch Fragen")}
            <em>?</em>
          </h2>
          <details id="first-memory">
            <summary>
              {t("What if I only have one photo?", "Reicht ein einziges Foto?")}
            </summary>
            <p>
              {t(
                "One photo and one memory are enough for your free opening. For a finished film, start with",
                "Ein Foto und eine Erinnerung genügen für die kostenlose Vorschau. Für den fertigen Film brauchst du mindestens",
              )}{" "}
              {offers.short.min} {t("photos.", "Fotos.")}{" "}
              <a href={href("/tools/birthday-video-planner")}>
                {t("Plan your running time", "Filmlänge planen")} ↗
              </a>
            </p>
          </details>
          <details>
            <summary>
              {t(
                "Does the free preview use AI video?",
                "Ist die kostenlose Vorschau ein KI-Video?",
              )}
            </summary>
            <p>
              {t(
                "The free opening uses your photo, your words and music. It keeps the people in your photo as they are.",
                "Die kostenlose Vorschau kombiniert dein Foto mit deinen Worten und Musik. Die Personen auf deinem Foto bleiben unverändert.",
              )}{" "}
              {director.length
                ? t(
                    "For eligible paid films, you can give separate permission to generate moving scenes and review them before sharing.",
                    "Bei geeigneten gekauften Filmen kannst du der Erstellung bewegter Szenen gesondert zustimmen und sie vor dem Teilen prüfen.",
                  )
                : t(
                    "Fully AI-generated films are currently unavailable.",
                    "Vollständig KI-generierte Filme sind derzeit nicht verfügbar.",
                  )}
            </p>
          </details>
          <details>
            <summary>
              {t(
                "What will my film look and sound like?",
                "Wie wird mein Film aussehen und klingen?",
              )}
            </summary>
            <div className="editOptions">
              <article>
                <h3>{t("The photo film", "Der Fotofilm")}</h3>
                <p>
                  {t(
                    "A slow pan across a family portrait. A pause for the punchline. Set your photos to music, edit the captions and record your own voice.",
                    "Ein sanfter Schwenk über das Familienfoto. Eine Pause vor der Pointe. Unterlege deine Fotos mit Musik, passe die Untertitel an und sprich deinen Text selbst ein.",
                  )}
                </p>
                <a
                  className="inlineLink"
                  href={href("/examples/the-saturday-bus")}
                >
                  {t(
                    "Watch a complete film · 1:32",
                    "Ganzen Film ansehen · 1:32",
                  )}{" "}
                  <ArrowUpRight size={16} />
                </a>
              </article>
              <article>
                <h3>
                  {director.length
                    ? t(
                        "A fully AI-generated film",
                        "Ein vollständig KI-generierter Film",
                      )
                    : motion
                      ? t("A photo in motion", "Ein Foto in Bewegung")
                      : t("A voice you know", "Eine vertraute Stimme")}
                </h3>
                {director.length || motion ? (
                  <>
                    <p>
                      {director.length
                        ? t(
                            "After payment, opt in to create moving scenes from your photos. Faces and gestures can change. Review the result in private and keep the photo film if you prefer.",
                            "Nach dem Kauf kannst du aus deinen Fotos bewegte Szenen erstellen lassen. Gesichter und Gesten können sich verändern. Prüfe das Ergebnis in Ruhe oder bleib beim Fotofilm.",
                          )
                        : t(
                            "After payment, choose a photo and give permission to animate it. Check faces and gestures before adding the five-second clip.",
                            "Wähle nach dem Kauf ein Foto aus und stimme der Animation zu. Prüfe Gesichter und Gesten, bevor du den fünfsekündigen Clip übernimmst.",
                          )}
                    </p>
                    <small>
                      {t("Optional after checkout", "Optional nach dem Kauf")}
                      {director.length > 0 &&
                        " · " +
                          director
                            .map((k) => clock(offers[k].from))
                            .join(" / ")}
                    </small>
                  </>
                ) : (
                  <>
                    <p>
                      {t(
                        "Add the way Dad says your name or the laugh at the end of a voice note. Keep the original recording, or let the words appear on screen.",
                        "Nimm auf, wie Papa deinen Namen sagt, oder das Lachen am Ende einer Sprachnachricht. Verwende den Originalton oder zeig die Worte als Text.",
                      )}
                    </p>
                    <a
                      className="inlineLink"
                      href={href("/guides/what-to-say-in-a-birthday-video")}
                    >
                      {t("Find the first words", "Ideen für die ersten Worte")}{" "}
                      <ArrowUpRight size={16} />
                    </a>
                  </>
                )}
              </article>
            </div>
            {voice && (
              <p>
                {t(
                  "Prefer a narrator? Where available, you can opt in to a synthetic voice in English or German after purchase.",
                  "Du möchtest den Text vorlesen lassen? Je nach Verfügbarkeit kannst du nach dem Kauf eine synthetische Stimme auf Deutsch oder Englisch wählen.",
                )}
              </p>
            )}
          </details>
          <details id="solo">
            <summary>
              {t(
                "Can I make it on my own?",
                "Kann ich den Film allein gestalten?",
              )}
            </summary>
            <p>
              {t(
                "Yes. Invitations and voice recordings are optional. Use captions and music to tell the story in English or German.",
                "Ja. Einladungen und Sprachaufnahmen sind freiwillig. Mit Untertiteln und Musik kannst du deine Geschichte auf Deutsch oder Englisch erzählen.",
              )}
            </p>
          </details>
          <details id="changes">
            <summary>
              {t(
                "Can I edit the film before paying?",
                "Kann ich den Film vor dem Kauf bearbeiten?",
              )}
            </summary>
            <p>
              {t(
                "Yes. Edit names, crop photos and review the full storyboard. Pay once when you’re happy with the story.",
                "Ja. Du kannst Namen ändern, Bilder zuschneiden und das ganze Storyboard prüfen. Erst wenn alles passt, bezahlst du einmalig.",
              )}
            </p>
          </details>
          <details>
            <summary>
              {t(
                "Which films come with a book?",
                "Bei welchen Filmen ist das Buch dabei?",
              )}
            </summary>
            <p>
              {bookEditions}.{" "}
              {t(
                "Both include an interactive book, a printable QR card and private replies.",
                "Beide enthalten ein interaktives Buch, eine QR-Karte zum Ausdrucken und private Antworten.",
              )}{" "}
              <a href={href("/digital-memory-book")}>
                {t("Explore the book", "Buch entdecken")} ↗
              </a>
            </p>
          </details>
          <details id="who">
            <summary>
              {t(
                "How long can we keep it?",
                "Wie lange bleibt der Film verfügbar?",
              )}
            </summary>
            <p>
              {t("Guest drafts last", "Gastentwürfe bleiben")}{" "}
              {limits.guestDays}{" "}
              {t(
                "days. Paid projects are stored for",
                "Tage gespeichert, bezahlte Projekte",
              )}{" "}
              {limits.paidDays}{" "}
              {t(
                "days. Download the MP4 to keep a copy. Deleting a project can’t recall downloads.",
                "Tage. Lade die MP4-Datei herunter, um sie zu behalten. Bereits geladene Kopien lassen sich durch Löschen nicht zurückholen.",
              )}
            </p>
          </details>
        </div>
      </section>
      <section className="closing">
        <div className="wrap">
          <Sun size={22} />
          <h2>
            {t("There’s a film", "In euren Fotos steckt")}{" "}
            <em>{t("in your camera roll.", "ein ganzer Film.")}</em>
          </h2>
          <StartPreview />
          <small>
            {t(
              "One photo. One memory. No card needed.",
              "Ein Foto. Eine Erinnerung. Ohne Kreditkarte.",
            )}
          </small>
        </div>
      </section>
      <MobileAction />
    </div>
  );
}
