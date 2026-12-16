import { Start } from "../ui";
import { Planner, Practice } from "./planner";
import { Player } from "./interactive";
import {
  claims,
  enabled,
  limits,
  main,
  offers,
  price,
  sampleLines,
  samplePath,
  sampleTitle,
  support,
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
function Q({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <details id={id} open>
      <summary>{title}</summary>
      <p>
        {children}{" "}
        <a aria-label={"Link to " + title} href={"#" + id}>
          #
        </a>
      </p>
    </details>
  );
}
function PlannerPage() {
  return (
    <>
      <div className="eyebrow">Free tool · No signup</div>
      <h1>
        How long will your <em>birthday film</em> be?
      </h1>
      <p className="intro">
        Count each photo once. A voice playing over a picture takes whichever is
        longer, the picture hold or the recording. A separate message adds its
        full duration.
      </p>
      <Planner />
      <div className="copy">
        <h2 id="two-minutes">How many photos for two minutes?</h2>
        <p>
          Try 12 photos. Give the first and last 15 seconds each. Hold ten
          middle pictures for six seconds each. That’s 90 seconds. Extend two
          middle pictures to 12 seconds for voices and add one separate
          18-second message. You now have 120 seconds.
        </p>
        <p>
          The calculator starts with six seconds per middle photo and rounds
          each recording up to a full second, just like the export timeline. The
          first and last holds replace the ordinary six seconds. A zero hold
          returns that picture to the middle. Separate messages can reuse a
          photo. Only a summary moves to the studio. Set your actual scene times
          there.
        </p>
        <a href={guide} className="inlineLink">
          Get ideas for the recordings →
        </a>
      </div>
    </>
  );
}
function Example() {
  return (
    <>
      <div className="eyebrow">Fictional example · 15 seconds</div>
      <h1>{sampleTitle}</h1>
      <Player full />
      <p className="mt-4">
        An opening from a daughter to her dad for his 60th. A synthetic narrator
        reads her words over an original piano and cello score. The photographs
        and animated drive are fictional.{" "}
        <a href="/long-way.vtt">Download English captions</a>
      </p>
      <div className="row">
        <Start label="Use this story structure" path="/studio?occasion=sixty" />
        <a href="/studio?sample=1">Try editing a copy</a>
      </div>
      <div className="two mt-14">
        <article>
          <img
            className="feature"
            src="/stills/duffel.webp"
            alt="A worn canvas sports bag on a car seat"
          />
          <h3>The original memory</h3>
          <p>
            Dad took the long way home after practice. Years later his daughter
            asked why. His exact answer was {sampleLines[2]}
          </p>
        </article>
        <article>
          <h2>Timed transcript</h2>
          {sampleLines.map((l, i) => (
            <div className="listRow" key={l}>
              <a href={"#t" + [0, 5, 9][i]}>{clock([0, 5, 9][i])}</a>
              <p>{l}</p>
            </div>
          ))}
          <p className="mt-4">
            The daughter pauses after the question. Her dad’s answer stays on
            screen for six seconds, long enough for the last piano notes to
            fade.
          </p>
        </article>
      </div>
      <h2>How the film continues</h2>
      <p>
        Begin with one detail, bring in photographs and voices that explain it,
        and end with a message for the person watching. The full{" "}
        {main.name.toLowerCase()} runs {main.from}–{main.to} seconds for{" "}
        {price()}.
      </p>
      <a className="inlineLink" href={planner}>
        Plan the three chapters →
      </a>
    </>
  );
}
function Maker() {
  return (
    <>
      <h1>
        Make a birthday video <em>from pictures.</em>
      </h1>
      <p className="intro">
        Start alone with a photograph and one memory. Record a voice note, type
        a caption or invite family after your free 15-second preview. The{" "}
        {main.name.toLowerCase()} costs {price()} once.
      </p>
      <div className="two">
        <article>
          <img
            className="feature"
            src="/stills/1.webp"
            alt="Illustration of a father teaching his daughter to cycle"
          />
          <h3>Just you</h3>
          <p>
            Choose the moments you remember firsthand. Hold a first bike ride on
            screen while you tell them what it felt like when they let go.
          </p>
          <Start label="Start a solo film" path="/studio?occasion=birthday" />
        </article>
        <article>
          <img
            className="feature"
            src="/stills/6.webp"
            alt="Two siblings sitting side by side"
          />
          <h3>With the family</h3>
          <p>
            Ask everyone the same small question by private link. Review each
            reply yourself. If a sibling forgets, finish without them.
          </p>
          <Start
            label="Plan a group film"
            path="/studio?occasion=birthday&group=1"
          />
        </article>
      </div>
      <h2>Start with an occasion</h2>
      <div className="row">
        <a href="/60th-birthday-video">A parent’s 60th</a>
        <a href="/studio?occasion=anniversary">Anniversary</a>
        <a href="/studio?occasion=retirement">Retirement</a>
        <a href="/studio?occasion=family">Family story</a>
      </div>
      <a className="inlineLink" href={samplePath}>
        Watch the fictional birthday example →
      </a>
    </>
  );
}
function Pricing() {
  return (
    <>
      <h1>
        One film. <em>One payment.</em>
      </h1>
      <p className="intro">
        The {main.name.toLowerCase()} is {price()} USD, paid once. There’s no
        subscription. Your first {claims.opening} seconds with one photo and one
        memory are free. No card or signup required.
      </p>
      <div className="offerList">
        {enabled.map((k) => {
          const o = offers[k];
          return (
            <article className="sheet stack" key={k}>
              <h3>{o.name}</h3>
              <strong className="price">{price(k)}</strong>
              <p>
                {o.min}–{o.max} photos · {o.from}–{o.to} seconds · Up to{" "}
                {o.notes} voice {o.notes === 1 ? "note" : "notes"}
              </p>
              <p>
                {o.height}p {claims.format} download with captions.{" "}
                {o.gift && "Private reveal and printable QR gift card. "}
                {o.vertical && "A vertical 30-second cut. "}
                {o.revisions} revised export{o.revisions === 1 ? "" : "s"}.
              </p>
              <Start path={"/studio?edition=" + k} />
            </article>
          );
        })}
      </div>
      <Q id="revisions" title="When does an edit count as a revision?">
        Before paying, fix as many lines as you need. After delivery, exporting
        a changed cut uses a revision. A technical retry uses none. Keep the
        original download.
      </Q>
      <Q id="before" title="What do I review before checkout?">
        Review a low-resolution version of the entire storyboard. Add enough
        photos for your edition, a middle memory and a personal closing line.
        Verify your email to recover the film later.
      </Q>
      <h2>See a free opening</h2>
      <Player full />
      <a href={samplePath} className="inlineLink">
        Read the transcript →
      </a>
    </>
  );
}
function Help() {
  return (
    <>
      <h1>Film help</h1>
      <p className="intro">
        Return to your film on the original browser, or request a link using the
        email you verified. An unverified draft stays on its original browser
        for {limits.guestDays} days.
      </p>
      <Start label="Find my film" path="/studio#resume" />
      <h2>Before the party</h2>
      <Q id="offline" title="Can I play it without Wi-Fi?">
        Yes. Download the finished MP4 before the party and test it on the
        screen you’ll use. Opening the private streaming link requires internet
        access.
      </Q>
      <Q id="audio" title="Can I use my own voice or go without narration?">
        {claims.voice}. Choose Record or upload an audio file. If a browser
        denies microphone access, type the memory instead. Mute recordings and
        switch off music for a silent film. The interface and captions are
        designed for {claims.language}.
      </Q>
      <Q id="photos" title="Why won’t a photo upload?">
        Try one file at a time, under 20 MB. If a phone’s HEIC file fails,
        export a JPEG. Use JPG, WebP or PNG for a handwritten note.
      </Q>
      <Q id="late" title="What if a message comes in late?">
        Review it in the storyboard. Add the words as a private bonus or use an
        included revision to make another cut. An invitation never holds up the
        first export.
      </Q>
      <Q id="stalled" title="The player stopped. What can I do?">
        Reload the private link for a fresh connection. Open it directly in
        Safari or Chrome if you came from an in-app browser. Ask the organizer
        for the latest link and PIN. Check the scheduled reveal time.
      </Q>
      <Q id="retry" title="My export failed. Do I pay again?">
        No. Use Retry in My films. The worker uses the same paid order. If a
        payment is pending, wait for confirmation before retrying.
      </Q>
      <Contact />
    </>
  );
}
function Contact() {
  return (
    <>
      <h3>Need more help?</h3>
      <p>
        {support ? (
          <a href={"mailto:" + support}>{support}</a>
        ) : (
          "This local edition has no monitored support inbox. Contact the person running this installation."
        )}{" "}
        Keep private photos and gift links out of support messages.{" "}
        <a href="/privacy">Storage and access</a>
      </p>
    </>
  );
}
function Privacy() {
  return (
    <>
      <h1>
        Who can see <em>your film?</em>
      </h1>
      <p className="intro">
        Your draft is private to your browser session and verified organizer. A
        contributor can answer a question but can’t browse the film. Anyone with
        the current gift link and any required PIN can watch after release.
      </p>
      <Q id="delete" title="How do I permanently remove a film?">
        Open My films, select Delete project (or Start over) and confirm. This
        removes active storage, transcripts, revisions and links, and cancels
        queued work. If storage is offline, deletion retries in the worker. We
        keep transaction amounts, dates, payment references and refund status
        for accounting. Provider backups may remain until their own rotation
        completes.
      </Q>
      <Q id="retention" title="How long are files kept?">
        Unverified drafts expire {limits.guestDays} days after creation.
        Verifying your email gives you {limits.savedDays} days from
        verification. Choose 30 or {limits.paidDays} days from payment at
        checkout. Access ends at expiry. The worker cleans up expired media on
        its next maintenance pass. Download what you want to keep before then.
      </Q>
      <Q id="revoke" title="What happens when I replace or revoke a link?">
        New requests using that grant stop. Previously signed cloud media
        requests can remain valid for {limits.linkSeconds} seconds. Buffered
        video may continue. A downloaded or recorded copy cannot be recalled.
        Send the PIN separately.
      </Q>
      <h3>Consent and processing</h3>
      <p>
        Only adults should organize films. Get permission for every photo, voice
        and guest contribution, including a guardian’s permission for children.
        Keep originals private. Public examples are fictional. We don’t train on
        or advertise with your media.
      </p>
      <p>
        When enabled, optional suggestions send only the selected text, page or
        recording to OpenAI. Licensed AI speech sends the selected line to
        ElevenLabs. Check the result before approval. You can type every line
        yourself.
      </p>
      <h3>Measurement choices</h3>
      <p>
        Essential cookies keep private sessions working. The optional control in
        the footer allows campaign and conversion measurement. When advertising
        measurement is configured, this includes a hashed organizer email and
        purchase value sent to Meta for eligible sales. No family content or
        recipient identifier is included. Turn it off here to stop future
        measurement. Operational usage and payment records are separate.
      </p>
      <Start label="Open my film" path="/studio#resume" />
      <Contact />
    </>
  );
}
function Guide() {
  return (
    <>
      <h1>
        What to say in a <em>birthday video.</em>
      </h1>
      <p className="intro">
        Describe a small thing they did, say what it meant and wish them a happy
        birthday. Read the words once, put the phone at eye level and tell it
        again without reading.
      </p>
      <div className="copy">
        <h2>Six short example scripts</h2>
        <p>
          These examples are fictional. Swap the objects, places and actions for
          things you actually remember.
        </p>
        {scripts.map(([title, text]) => (
          <article key={title}>
            <h3>{title}</h3>
            <p>“{text}”</p>
          </article>
        ))}
        <h2>Trade praise for a picture</h2>
        <p>
          “You’re always there for me” could come from anyone. “You sat in the
          rain until the last inning” gives them a particular afternoon back.
        </p>
        <Practice />
        <Start
          label="Make your own birthday film"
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
