import { mailboxes } from "@/lib/contact";
import { brandConfig } from "@/lib/brand";
import { helpSections } from "@/lib/answers";
import { serverLocale } from "@/lib/server-locale";
import { Start } from "../ui";
import { Plans } from "./plans";
import { Planner, Practice } from "./planner";
import { Player } from "./interactive";
import {
  limits,
  main,
  price,
  defaultMarket,
  durationLabel,
  planName,
  sampleLines,
  samplePath,
  sampleTitle,
  clock,
} from "@/lib/catalog";
import { Structure } from "./structure";
const guide = "/guides/what-to-say-in-a-birthday-video",
  planner = "/tools/birthday-video-planner";
const scripts = [
  [
    "Daughter to Dad · Quiet",
    "You always waited at the end of the driveway until my headlights turned the corner. I used to roll my eyes. Now I do it too. Happy birthday, Dad.",
  ],
  [
    "Son to Mom · Grateful",
    "Mom, I found one of your little lunch notes in a book this week. I’m thirty-eight and you still made my day.",
  ],
  [
    "Sibling · Funny",
    "I checked the photo albums. You were right. I did borrow that sweater for three years. Happy birthday, and please don’t ask for it back.",
  ],
  [
    "Partner · Tender",
    "My favorite part of our day is still the first ten minutes in the kitchen before anyone else gets up. Here’s to more coffee together.",
  ],
  [
    "Friend · Playful",
    "Remember when we got lost on the way to the concert and sang the whole set in the car? It’s still my favorite show.",
  ],
  [
    "Grandchild · Simple",
    "Grandpa, you gave me the first pancake even when it looked like a shoe. I’m making breakfast this time. Happy birthday.",
  ],
];
async function Q({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  const { t } = await serverLocale();
  return (
    <details id={id} open>
      <summary>{title}</summary>
      <p>
        {children}{" "}
        <a aria-label={t("Link to ") + title} href={"#" + id}>
          #
        </a>
      </p>
    </details>
  );
}
async function PlannerPage() {
  const { t, href } = await serverLocale();
  return (
    <>
      <div className="eyebrow">{t("Free tool · No signup")}</div>
      <h1>
        {t("How long will your")} <em>{t("birthday film")}</em> {t("be?")}
      </h1>
      <p className="intro">
        {t(
          "Count each photo once. A voice playing over a picture takes whichever is longer, the picture hold or the recording. A separate message adds its full duration.",
        )}
      </p>
      <Planner />
      <div className="copy">
        <h2 id="two-minutes">{t("How many photos for two minutes?")}</h2>
        <p>
          {t(
            "Try 12 photos. Give the first and last 15 seconds each. Hold ten middle pictures for six seconds each. That’s 90 seconds. Extend two middle pictures to 12 seconds for voices and add one separate 18-second message. You now have 120 seconds.",
          )}
        </p>
        <p>
          {t(
            "The calculator starts with six seconds per middle photo and rounds each recording up to a full second, just like the export timeline. The first and last holds replace the ordinary six seconds. A zero hold returns that picture to the middle. Separate messages can reuse a photo. Only a summary moves to the studio. Set your actual scene times there.",
          )}
        </p>
        <a href={href(guide)} className="inlineLink">
          {t("Get ideas for the recordings →")}
        </a>
      </div>
    </>
  );
}
async function Example() {
  const { t, de, href, locale } = await serverLocale();
  return (
    <>
      <div className="eyebrow">{t("Fictional example · 15 seconds")}</div>
      <h1>{t(sampleTitle)}</h1>
      <Player full />
      <p className="mt-4">
        {t(
          "An opening from a daughter to her dad for his 60th. A synthetic narrator reads her words over an original piano and cello score. The photographs and animated drive are fictional.",
        )}{" "}
        <a
          download={
            brandConfig.filePrefix +
            "-The-Long-Way-Home." +
            (de ? "de" : "en") +
            ".vtt"
          }
          href={de ? "/films/the-long-way-home.de.vtt" : "/long-way.vtt"}
        >
          {t("Download English captions")}
        </a>
      </p>
      <div className="row">
        <Start
          label={t("Use this story structure")}
          path="/studio?occasion=sixty&template=the-long-way-home"
        />
        <a href={href("/studio?sample=1")}>{t("Try editing a copy")}</a>
      </div>
      <div className="row mt-4">
        <a className="inlineLink" href={href("/examples")}>
          {de ? "Alle Beispiele" : "All examples"}
        </a>
        <a className="inlineLink" href={href("/examples/the-saturday-bus")}>
          {de ? "Den ganzen Film ansehen · 1:32" : "Watch a full film · 1:32"}
        </a>
      </div>
      <div className="two mt-14">
        <article>
          <img
            className="feature"
            src="/stills/duffel.webp"
            alt={t("A worn canvas sports bag on a car seat")}
            width={1536}
            height={1024}
            loading="lazy"
            fetchPriority="low"
          />
          <h3>{t("The original memory")}</h3>
          <p>
            {t(
              "Dad took the long way home after practice. Years later his daughter asked why. His exact answer was",
            )}{" "}
            {t(sampleLines[2])}
          </p>
        </article>
        <article>
          <h2>{t("Timed transcript")}</h2>
          {sampleLines.map((l, i) => (
            <div className="listRow" key={l}>
              <a href={"#t" + [0, 5, 9][i]}>{clock([0, 5, 9][i])}</a>
              <p>{t(l)}</p>
            </div>
          ))}
          <p className="mt-4">
            {t(
              "The daughter pauses after the question. Her dad’s answer stays on screen for six seconds, long enough for the last piano notes to fade.",
            )}
          </p>
        </article>
      </div>
      <h2>{t("How the film continues")}</h2>
      <p>
        {t(
          "Begin with one detail, bring in photographs and voices that explain it, and end with a message for the person watching. The full",
        )}{" "}
        {de ? planName(main.name, locale) : main.name.toLowerCase()} {t("runs")}{" "}
        {durationLabel(main)} {t("seconds for")}{" "}
        {price("family", defaultMarket(locale), locale)}.
      </p>
      <a className="inlineLink" href={href(planner)}>
        {t("Plan the three chapters →")}
      </a>
    </>
  );
}
async function Maker() {
  const { t, de, href, locale } = await serverLocale();
  return (
    <>
      <h1>
        {t("Make a birthday video")} <em>{t("from pictures.")}</em>
      </h1>
      <p className="intro">
        {t(
          "Start alone with a photograph and one memory. Record a voice note, type a caption or invite family after your free 15-second preview. The",
        )}{" "}
        {de ? planName(main.name, locale) : main.name.toLowerCase()}{" "}
        {t("costs")} {price("family", defaultMarket(locale), locale)}{" "}
        {t("once.")}
      </p>
      <div className="two">
        <article>
          <img
            className="feature"
            src="/stills/1.webp"
            alt={t("Illustration of a father teaching his daughter to cycle")}
            width={506}
            height={335}
          />
          <h3>{t("Just you")}</h3>
          <p>
            {t(
              "Choose the moments you remember firsthand. Hold a first bike ride on screen while you tell them what it felt like when they let go.",
            )}
          </p>
          <Start
            label={t("Start a solo film")}
            path="/studio?occasion=birthday"
          />
        </article>
        <article>
          <img
            className="feature"
            src="/stills/6.webp"
            alt={t("Two siblings sitting side by side")}
            width={506}
            height={335}
          />
          <h3>{t("With the family")}</h3>
          <p>
            {t(
              "Ask everyone the same small question by private link. Review each reply yourself. If a sibling forgets, finish without them.",
            )}
          </p>
          <Start
            label={t("Plan a group film")}
            path="/studio?occasion=birthday&group=1"
          />
        </article>
      </div>
      <h2>{t("Start with an occasion")}</h2>
      <div className="row">
        <a href={href("/birthday-video-for-mom")}>{t("For Mom")}</a>
        <a href={href("/birthday-video-for-dad")}>{t("For Dad")}</a>
        <a href={href("/60th-birthday-video")}>{t("A parent’s 60th")}</a>
        <a href={href("/studio?occasion=anniversary")}>{t("Anniversary")}</a>
        <a href={href("/studio?occasion=retirement")}>{t("Retirement")}</a>
        <a href={href("/studio?occasion=family")}>{t("Family story")}</a>
      </div>
      <a className="inlineLink" href={href(samplePath)}>
        {t("Watch the fictional birthday example →")}
      </a>
      <h2>
        {de
          ? "Wie plane ich die Länge?"
          : "How long should the birthday video be?"}
      </h2>
      <p className="copy">
        {de
          ? "Für eine Feier reichen oft zwei Minuten. Nimm zwölf Fotos, lass für den ersten und den letzten Satz etwas mehr Zeit und hör dir die Grüße vorab an. Ein Gruß über einem Foto braucht weniger Zeit als ein eigener Abschnitt."
          : "Try two minutes for a party. Start with twelve photos, give the opening and closing lines room to breathe and time the recorded wishes before you edit. A voice over a photo takes less time than a separate message."}{" "}
        <a href={href(planner)}>
          {de ? "Filmlänge berechnen" : "Calculate your running time"}
        </a>
        {" · "}
        <a href={href(guide)}>
          {de ? "Sechs Beispieltexte" : "Six birthday message ideas"}
        </a>
      </p>
    </>
  );
}
async function Pricing() {
  const { t, href } = await serverLocale();
  return (
    <>
      <Plans />
      <Q id="revisions" title={t("When does an edit count as a revision?")}>
        {t(
          "Before paying, fix as many lines as you need. After delivery, exporting a changed cut uses a revision. A technical retry uses none. Keep the original download.",
        )}
      </Q>
      <Q id="before" title={t("What do I review before checkout?")}>
        {t(
          "Review a low-resolution version of the entire storyboard. Add enough photos for your edition, a middle memory and a personal closing line. Verify your email to recover the film later.",
        )}
      </Q>
      <h2>{t("See a free opening")}</h2>
      <Player full />
      <a href={href(samplePath)} className="inlineLink">
        {t("Read the transcript →")}
      </a>
    </>
  );
}
async function Help() {
  const { t, locale, href } = await serverLocale();
  const sections = helpSections(locale);
  return (
    <>
      <h1>{t("Film and memory book help", "Hilfe zu Film und Buch")}</h1>
      <p className="intro">
        {t(
          `Looking for a draft? Open it in the browser you used to start it. Without email verification, it expires after ${limits.guestDays} days. If you verified your email, request a recovery link on your new device.`,
          `Suchst du einen Entwurf? Öffne ihn im Browser, in dem du angefangen hast. Ohne bestätigte E-Mail-Adresse läuft er nach ${limits.guestDays} Tagen ab. Hast du deine Adresse bestätigt, kannst du auf einem anderen Gerät einen Link anfordern.`,
        )}
      </p>
      <div className="row">
        <Start label={t("Find my film")} path="/studio#resume" />
        <a href={href("/examples")}>
          {t("Watch example films", "Beispielfilme ansehen")}
        </a>
      </div>
      <nav className="row mt-6" aria-label={t("Help topics", "Hilfethemen")}>
        {sections.map(({ id, heading }) => (
          <a key={id} href={"#" + id}>
            {heading}
          </a>
        ))}
      </nav>
      {sections.map(({ id, heading, questions }) => (
        <section key={id} aria-labelledby={id}>
          <h2 id={id}>{heading}</h2>
          {questions.map(({ id, title, answer, path, link }) => (
            <Q key={id} id={id} title={title}>
              {answer}
              {path && (
                <>
                  {" "}
                  <a href={href(path)}>{link}</a>
                </>
              )}
            </Q>
          ))}
        </section>
      ))}
      <Contact />
    </>
  );
}
async function Contact({ privacy = false }: { privacy?: boolean }) {
  const addresses = mailboxes();
  const support =
    (privacy && addresses.privacy) || addresses.support || addresses.hello;
  const { t, href } = await serverLocale();
  return (
    <>
      <h3>{t("Need more help?")}</h3>
      <p>
        {support ? (
          <a href={"mailto:" + support}>{support}</a>
        ) : (
          <a href={href("/help#troubleshooting")}>
            {t(
              "Troubleshoot uploads and playback",
              "Hilfe bei Problemen mit Upload und Wiedergabe",
            )}
          </a>
        )}{" "}
        {t("Keep private photos and gift links out of support messages.")}{" "}
        <a href={href("/privacy")}>{t("Storage and access")}</a>
      </p>
    </>
  );
}
async function Privacy() {
  const { t } = await serverLocale();
  return (
    <>
      <h1>
        {t("Who can see")} <em>{t("your film?")}</em>
      </h1>
      <p className="intro">
        {t(
          "Your draft is private to your browser session and verified organizer. A contributor can answer a question but can’t browse the film. Anyone with the current gift link and any required PIN can watch after release.",
        )}
      </p>
      <Q id="delete" title={t("How do I permanently remove a film?")}>
        {t(
          "Open My films, select Delete project (or Start over) and confirm. This removes active storage, transcripts, revisions and links, and cancels queued work. If storage is offline, deletion retries in the worker. We keep transaction amounts, dates, payment references and refund status for accounting. Provider backups may remain until their own rotation completes.",
        )}
      </Q>
      <Q id="retention" title={t("How long are files kept?")}>
        {t("Unverified drafts expire")} {limits.guestDays}{" "}
        {t("days after creation. Verifying your email gives you")}{" "}
        {limits.savedDays} {t("days from verification. Choose 30 or")}{" "}
        {limits.paidDays}{" "}
        {t(
          "days from payment at checkout. Access ends at expiry. The worker cleans up expired media on its next maintenance pass. Download what you want to keep before then.",
        )}
      </Q>
      <Q id="revoke" title={t("What happens when I replace or revoke a link?")}>
        {t(
          "New requests using that grant stop. Previously signed cloud media requests can remain valid for",
        )}{" "}
        {limits.linkSeconds}{" "}
        {t(
          "seconds. Buffered video may continue. A downloaded or recorded copy cannot be recalled. Send the PIN separately.",
        )}
      </Q>
      <h3>{t("Consent and processing")}</h3>
      <p>
        {t(
          "When you request an MP4, our video worker on Trigger.dev processes the selected photos, recordings, clips, captions and editing instructions. Temporary links let it read those files and save the finished video in private storage.",
          "Wenn du eine MP4-Datei anforderst, verarbeitet unser Videodienst auf Trigger.dev die ausgewählten Fotos, Aufnahmen, Clips, Untertitel und Schnittangaben. Über zeitlich begrenzte Links kann er diese Dateien lesen und den fertigen Film im privaten Speicher ablegen.",
        )}
      </p>
      <p>
        {t(
          "Only adults should organize films. Get permission for every photo, voice and guest contribution, including a guardian’s permission for children. Keep originals private. Public examples are fictional. We don’t train on or advertise with your media.",
        )}
      </p>
      <p>
        {t(
          "With your permission, fal.ai and its model providers process the text, page, recording or photo you select. OpenRouter handles story suggestions and handwriting, ElevenLabs handles narration and transcription, Bria adds color and MiniMax or Meta animates your chosen photo. For a full AI film, fal.ai and MiniMax receive up to nine temporary photo copies and the scene texts. Faces and movement can change. Free film previews do not send your media to fal.ai. We ask fal.ai to turn off request history and expire hosted files after one hour. Provider processing and retention terms apply. AI may change details. Review results before use or keep your originals.",
        )}
      </p>
      <h3>{t("Measurement choices")}</h3>
      <p>
        {t(
          "Essential cookies keep private sessions working. If you opt in below, we measure visits and purchases with a random browser identifier. When configured, Meta, Google, Snapchat and TikTok may receive public interactions, purchase values and currency. We keep your photos, words, recordings, email and private links out of ad measurement. Turn it off below to stop future measurement. Payment and operating records are separate.",
          "Notwendige Cookies sichern deine private Sitzung. Wenn du unten zustimmst, messen wir Besuche und Käufe mit einer zufälligen Browserkennung. Je nach Einrichtung können Meta, Google, Snapchat und TikTok öffentliche Interaktionen, Kaufbeträge und Währungen erhalten. Fotos, Texte, Aufnahmen, E-Mail-Adressen und private Links bleiben von der Werbemessung ausgeschlossen. Du kannst sie unten jederzeit ausschalten. Zahlungs- und Betriebsdaten werden getrennt geführt.",
        )}
      </p>
      <Start label={t("Open my film")} path="/studio#resume" />
      <Contact privacy />
    </>
  );
}
async function Guide() {
  const { t, de } = await serverLocale();
  return (
    <>
      <h1>
        {t("What to say in a")} <em>{t("birthday video.")}</em>
      </h1>
      <p className="intro">
        {t(
          "Describe a small thing they did, say what it meant and wish them a happy birthday. Read the words once, put the phone at eye level and tell it again without reading.",
        )}
      </p>
      <div className="copy">
        <h2>{t("Six short example scripts")}</h2>
        <p>
          {t(
            "These examples are fictional. Swap the objects, places and actions for things you actually remember.",
          )}
        </p>
        {scripts.map(([title, text]) => (
          <article key={title}>
            <h3>{t(title)}</h3>
            <p>
              {de ? "„" : "“"}
              {t(text)}
              {de ? "“" : "”"}
            </p>
          </article>
        ))}
        <h2>{t("Trade praise for a picture")}</h2>
        <p>
          {t(
            "“You’re always there for me” could come from anyone. “You sat in the rain until the last inning” gives them a particular afternoon back.",
          )}
        </p>
        <Practice />
        <Start
          label={t("Make your own birthday film")}
          path="/studio?occasion=birthday"
        />
      </div>
    </>
  );
}
const pages: Record<string, () => React.ReactNode> = {
  "/birthday-video-maker": Maker,
  "/pricing": Pricing,
  "/help": Help,
  "/privacy": Privacy,
  [samplePath]: Example,
  [planner]: PlannerPage,
  [guide]: Guide,
};
export function Content({ path }: { path: string }) {
  const Page = pages[path];
  return (
    <>
      <Structure path={path} />
      <section
        className={
          "wrap content " +
          (["/help", "/privacy", guide].includes(path) ? "copy" : "")
        }
      >
        <Page />
      </section>
    </>
  );
}
