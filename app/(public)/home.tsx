import {
  LockKeyhole,
  ArrowUpRight,
  Film,
  ImagePlus,
  AudioLines,
  Gift,
} from "lucide-react";
import { main, price, sampleLines, samplePath } from "@/lib/catalog";
import { Player, PlayLink, Print } from "./interactive";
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
              loading={i > 9 ? "lazy" : "eager"}
            />
            <span>{13 + i}A</span>
          </div>
        ))}
      </div>
    </div>
  );
}
export function Home({ sixty = false }: { sixty?: boolean }) {
  const path = sixty ? "/studio?occasion=sixty" : "/studio";
  return (
    <>
      <section className="hero wrap">
        <div className="lead">
          <div className="eyebrow">
            <Film size={17} />
            {sixty ? "A film for their 60th" : "Personalized family films"}
          </div>
          <h1>
            {sixty ? (
              <>
                Their 60th <br />
                birthday, told <br />
                <em>by the people</em> <br />
                they love.
              </>
            ) : (
              <>
                Give them a <br />
                birthday film <br />
                <em>only your family</em> <br />
                could make.
              </>
            )}
          </h1>
          <p>
            Start with one photo and the story behind it. Watch your first 15
            seconds free.
          </p>
        </div>
        <Player />
        <div className="actions">
          <div className="row">
            <Start path={path} />
            <PlayLink />
          </div>
          <div className="fine">
            <LockKeyhole size={15} />
            Private <b>·</b> No card needed <b>·</b> {price()} once for digital
            delivery
          </div>
        </div>
      </section>
      <Strip />
      {sixty && (
        <section className="wrap section two">
          <div>
            <h2>Where to start with Mom or Dad</h2>
            <h3>For Mom</h3>
            <p>
              What could you hear her doing in the kitchen before anyone else
              woke up?
            </p>
            <h3>For Dad</h3>
            <p>
              Which turn on the drive home meant you had extra time together?
            </p>
          </div>
          <div className="paper">
            <h3>60th birthday party checklist</h3>
            {[
              "Pick one photo with a story.",
              "Gather " +
                main.min +
                "–" +
                main.max +
                " pictures. Invite relatives if you like.",
              "Check names, dates, sound and captions.",
              "Download the MP4. Test it on the party screen.",
              "Print the gift card and check the reveal time.",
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
      <section className="wrap section two" id="scene">
        <div className="printPhoto">
          <img
            src="/stills/duffel.webp"
            alt="Worn sports bag on a sunlit car seat"
            loading="lazy"
          />
          <span>After practice, with Dad</span>
        </div>
        <article>
          <div className="eyebrow">From memory to movie</div>
          <h2>
            It started with <em>a car ride.</em>
          </h2>
          <p>
            In this fictional example, a daughter remembered her dad taking the
            long way home after practice. Years later, she asked him why. The
            scene ends with his exact words.
          </p>
          <blockquote>{sampleLines[2]}</blockquote>
          <a className="inlineLink" href={samplePath}>
            See the three cuts and edit a copy <ArrowUpRight size={17} />
          </a>
        </article>
      </section>
      <div className="tint">
        <section className="wrap section" id="how">
          <div className="eyebrow">How it works</div>
          <h2>
            From your camera roll <em>to the big screen.</em>
          </h2>
          <div className="three">
            {[
              [
                ImagePlus,
                "Pick a photograph",
                "Write or record the part we can’t see. You’ll get a 15-second opening before you need to sign up.",
              ],
              [
                AudioLines,
                "Shape the story",
                "Add memories, fix the crop and keep your own voice. Invite relatives after the opening, or make it all yourself.",
              ],
              [
                Gift,
                "Give them the film",
                "Review every scene before paying. Print a gift card, set a reveal time or download the movie for the party.",
              ],
            ].map(([Icon, t, p], i) => (
              <article key={i}>
                <Icon />
                <h3>{String(t)}</h3>
                <p>{String(p)}</p>
              </article>
            ))}
          </div>
          <a className="inlineLink" href="/tools/birthday-video-planner">
            Plan your running time <ArrowUpRight size={17} />
          </a>
        </section>
      </div>
      <section className="wrap section two">
        <article>
          <div className="eyebrow">The private reveal</div>
          <h2>
            Save a seat <em>beside them.</em>
          </h2>
          <p>
            A dedication, a private link and a film to keep. The{" "}
            {main.name.toLowerCase()} includes {main.min}–{main.max} photos, up
            to {main.notes} voice notes and a {main.height}p download for{" "}
            {price()} once.
          </p>
          <div className="row">
            <Start path={path} />
            <a href="/pricing">See what’s included</a>
          </div>
        </article>
        <img
          className="feature"
          src="/stills/8.webp"
          alt="Illustrative portrait of a daughter hugging her father"
          loading="lazy"
        />
      </section>
      <section className="wrap narrow section">
        <h2>Before you begin</h2>
        <details id="solo">
          <summary>Can I make a 60th birthday film without relatives?</summary>
          <p>
            Yes. You can write every line, use your own voice or let the
            captions carry the story. Unanswered invitations never hold up your
            film.
          </p>
        </details>
        <details id="changes">
          <summary>Can I fix a name or a date before I pay?</summary>
          <p>
            Yes. Unlock the scene, correct the text and approve it again. Watch
            the full storyboard before checkout.
          </p>
        </details>
        <details id="who">
          <summary>Who gets to watch?</summary>
          <p>
            Your project is private. Only give the reveal link to people you
            trust. Add a PIN or revoke it in your studio.{" "}
            <a href="/privacy">See privacy and deletion options.</a>
          </p>
        </details>
      </section>
    </>
  );
}
