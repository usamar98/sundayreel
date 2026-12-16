"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  LockKeyhole,
  Undo2,
  Trash2,
  ChevronLeft,
  Film,
  LoaderCircle,
} from "lucide-react";
import { api, measure, media, tracking, browserValue } from "@/lib/client";
import {
  price,
  question,
  limits,
  occasions,
  sampleLines,
  enabled,
  offers,
  clock,
  type Occasion,
  type Tier,
} from "@/lib/catalog";
import {
  append,
  details,
  requirements,
  type Draft,
  type Scene,
  type Asset,
} from "@/lib/timeline";
import type { Studio } from "@/lib/model";
import { Logo } from "../ui";
import {
  BrowserCut,
  Movie,
  Photos,
  Voice,
  rightsCopy,
  sendFile,
} from "./inputs";
import { Board, Crop } from "./board";
import { StoryHelper } from "./story-helper";
import { Share, Guests } from "./sharing";
type Step =
  "start" | "opening" | "board" | "review" | "pay" | "delivery" | "resume";
export type Run = (work: () => Promise<void>) => void;
const date = (n: number) =>
  new Date(n).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export default function StudioApp() {
  const [p, set] = useState<Studio>(),
    [d, display] = useState<Draft>(),
    [step, go] = useState<Step>("start");
  const [status, say] = useState("Opening your studio…"),
    [busy, task] = useState(false),
    [error, warn] = useState(""),
    [rights, agree] = useState(false),
    [heard, hear] = useState(false);
  const [email, sendTo] = useState(""),
    [link, mailLink] = useState(""),
    [demo, trySample] = useState(false),
    [typed, type] = useState(""),
    [voice, record] = useState<Asset>();
  const [cutPlaying, activity] = useState(false);
  const [confirm, confirmFilm] = useState(false),
    [played, play] = useState(false),
    [destroy, ask] = useState(false),
    [retryFile, retry] = useState<File[]>(),
    [readyAt, mark] = useState(0);
  const latest = useRef<Draft | null>(null),
    saved = useRef<Draft | null>(null),
    rev = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout>>(undefined),
    writing = useRef<Promise<void> | null>(null);
  const unlock = useRef<string>("");
  const update = (v: Studio) => {
    set(v);
    rev.current = v.revision;
  };
  const reset = (v: Studio) => {
    update(v);
    saved.current = latest.current = v.draft;
    display(v.draft);
    say("Saved privately");
  };
  function next(step: Step) {
    activity(false);
    go(step);
    warn("");
    mailLink("");
    window.scrollTo({ top: 0 });
  }
  function fail(e: unknown) {
    warn(e instanceof Error ? e.message : "Please retry.");
  }
  const run: Run = async (work) => {
    task(true);
    warn("");
    try {
      await work();
    } catch (e) {
      fail(e);
    } finally {
      task(false);
    }
  };
  async function flush() {
    clearTimeout(timer.current);
    if (writing.current) await writing.current;
    if (!latest.current || latest.current === saved.current) return;
    const draft = latest.current;
    say("Saving…");
    writing.current = api<Studio>("save", {
      draft,
      revision: rev.current,
      unlock: unlock.current,
    })
      .then((v) => {
        update(v);
        saved.current = draft;
        unlock.current = "";
        say("Saved privately");
      })
      .catch((e) => {
        say("Unsaved changes");
        throw e;
      })
      .finally(() => {
        writing.current = null;
      });
    await writing.current;
    if (latest.current !== draft) await flush();
  }
  function edit(value: Draft, id?: string) {
    if (id) unlock.current = id;
    latest.current = value;
    display(value);
    say("Saving…");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void flush().catch(fail);
    }, 450);
  }
  const refresh = async () => {
    const v = await api<Studio>("state", tracking());
    if (v.revision === rev.current) set(v);
    return v;
  };
  useEffect(() => {
    let active = true;
    const q = new URLSearchParams(location.search),
      hash = location.hash;
    const sample = q.get("sample") === "1";
    const params = tracking();
    api<Studio>("state", { ...params, demo: sample })
      .then((v) => {
        if (!active) return;
        reset(v);
        agree(!!v.rights);
        trySample(sample || v.demo);
        const first = v.draft.scenes[0];
        if (!first) {
          const planned = browserValue("sr-plan");
          const occasion = q.get("occasion") as Occasion;
          const tier = q.get("edition") as Tier;
          const start = {
            ...v.draft,
            occasion: Object.hasOwn(occasions, occasion)
              ? occasion
              : v.draft.occasion,
            tier: enabled.includes(tier) ? tier : v.draft.tier,
            group: q.get("group") === "1",
            plan: planned || v.draft.plan,
          };
          display(start);
          latest.current = start;
          if (sample) {
            start.name = "Dad";
            type(sampleLines.join(" "));
          }
          if (!v.revision) measure("start", undefined, sample || v.demo);
        }
        if (v.email) sendTo(v.email);
        const order = v.orders.find((o) => o.status === "paid");
        const pending = v.orders.find((o) => o.status === "pending");
        go(
          order || (!v.local && pending && hash === "#delivery")
            ? "delivery"
            : hash === "#resume" && !first
              ? "resume"
              : pending && v.local
                ? "pay"
                : v.kept
                  ? (hash === "#review" && !requirements(v.draft).length) ||
                    pending
                    ? "review"
                    : "board"
                  : first
                    ? "opening"
                    : "start",
        );
      })
      .catch(fail);
    const protect = (e: BeforeUnloadEvent) => {
      if (latest.current !== saved.current && latest.current?.scenes.length) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    const persist = () => {
      if (document.hidden && latest.current?.scenes.length)
        void flush().catch(fail);
    };
    window.addEventListener("beforeunload", protect);
    document.addEventListener("visibilitychange", persist);
    return () => {
      active = false;
      clearTimeout(timer.current);
      window.removeEventListener("beforeunload", protect);
      document.removeEventListener("visibilitychange", persist);
    };
    // Both callbacks use refs for the latest draft and revision across the mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const awaitingPayment = !!p?.orders.some((o) => o.status === "pending");
  const working =
    p?.jobs.some((j) => j.status === "running" || j.status === "queued") ||
    (p?.orders.some((o) => o.status === "pending") && !p?.local);
  useEffect(() => {
    if (!working) return;
    const t = setInterval(
      () =>
        void refresh()
          .then((v) => {
            if (
              awaitingPayment &&
              !v.local &&
              step === "review" &&
              v.orders.some((o) => o.status === "paid")
            )
              go("delivery");
            if (
              step === "delivery" &&
              !v.orders.some(
                (o) => o.status === "pending" || o.status === "paid",
              )
            ) {
              go("review");
              warn("Payment did not complete. Your draft is saved.");
            }
          })
          .catch(fail),
      1300,
    );
    return () => clearInterval(t);
  }, [working, step, awaitingPayment]);
  if (!p || !d)
    return (
      <main className="wrap section">
        <Logo />
        <p className="mt-10" role="status">
          {error || status}
        </p>
        {error && (
          <button className="btn" onClick={() => location.reload()}>
            Retry
          </button>
        )}
      </main>
    );
  const first = d.scenes[0],
    o = offers[d.tier],
    stats = details(d),
    needs = requirements(d);
  const paid = p.orders.find((o) => o.status === "paid"),
    pending = p.orders.find((o) => o.status === "pending");
  const finals = p.jobs.filter(
    (j) => j.kind === "final" && j.status !== "cancelled",
  );
  const proof = p.jobs.find((j) => j.hash === p.hash && j.kind === "proof");
  const opening = p.jobs.find(
    (j) => j.hash === p.openingHash && j.kind === "opening",
  );
  const latestJob = finals.at(-1);
  const audio =
    (!first ? voice : undefined) || p.assets.find((a) => first?.voice === a.id);
  const line = first?.line ?? typed;
  const fields = (change: Partial<Draft>) => edit({ ...d, ...change });
  const openingChange = (parts: Partial<Scene>) => {
    const stale =
      parts.line !== undefined &&
      parts.line !== first.line &&
      audio?.kind === "narrator";
    const s = {
      ...first,
      ...parts,
      ...(stale ? { voice: undefined, audioLength: 0, trim: 0 } : {}),
      approved: false,
    };
    fields({
      scenes: [s, ...d.scenes.slice(1)],
      sources: !p.kept
        ? d.sources.map((m) =>
            m.id === first.source
              ? { ...m, text: s.line, photo: s.photo, voice: s.voice }
              : m,
          )
        : d.sources,
    });
  };
  const sampleFiles = async (from = 0, count = 1) =>
    Promise.all(
      Array.from(
        { length: count },
        async (_, i) =>
          new File(
            [
              await (
                await fetch("/stills/" + ((from + i) % 9 || "duffel") + ".webp")
              ).blob(),
            ],
            "sample.webp",
            { type: "image/webp" },
          ),
      ),
    );
  async function add(files: File[]) {
    if (!rights)
      throw Error("Confirm your media permissions before uploading.");
    let current = latest.current!;
    for (const [n, file] of files.entries()) {
      try {
        say("Uploading " + (n + 1) + " of " + files.length);
        const a = await sendFile(file);
        if (a.kind !== "photo") throw Error("Choose a photograph.");
        if (step === "start" && current.scenes.length) {
          const old = current.scenes[0];
          current = {
            ...current,
            scenes: [
              { ...old, photo: a.id, approved: false },
              ...current.scenes.slice(1),
            ],
            sources: current.sources.map((m) =>
              m.id === old.source ? { ...m, photo: a.id } : m,
            ),
          };
        } else
          current = append(
            current,
            a.id,
            current.scenes.length ? "" : typed,
            current.scenes.length ? undefined : voice,
          );
        if (current.scenes.length > 1)
          current.scenes = current.scenes.map((s, i) => ({
            ...s,
            chapter:
              i === 0
                ? "Opening"
                : i === current.scenes.length - 1
                  ? "Dedication"
                  : "Memories",
          }));
        edit(current);
        await flush();
      } catch (e) {
        retry(files.slice(n));
        say("Upload interrupted");
        throw e;
      }
    }
    retry(undefined);
  }
  const files = (f: File[]) => run(() => add(f));
  const preview = async (full: boolean) => {
    const t = performance.now();
    await flush();
    if (!full) {
      mark(t);
      next("opening");
      measure("preview_ready", performance.now() - t, p!.demo);
    } else {
      next("review");
      play(false);
      confirmFilm(false);
    }
    try {
      await api("preview", { full });
      await refresh();
    } catch (e) {
      await refresh();
      throw e;
    }
  };
  function playedOpening() {
    if (!heard) {
      hear(true);
      measure(
        "preview_played",
        readyAt ? performance.now() - readyAt : undefined,
        p!.demo,
      );
      void api("played").catch(fail);
    }
  }
  async function pay() {
    await flush();
    await api("reviewed", { id: proof?.id });
    const res = await api<{ paid?: boolean; url?: string }>("checkout", {
      hash: p!.hash,
    });
    if (res.url) {
      location.assign(res.url);
      return;
    }
    await refresh();
    next(res.paid ? "delivery" : "pay");
  }
  const jobStatus = (j?: Studio["jobs"][number]) =>
    j?.status === "failed" ? (
      <div role="alert">
        Render failed. Your order is safe.
        <button
          className="plain"
          onClick={() =>
            run(async () => update(await api("retry", { id: j.id })))
          }
        >
          Retry without a charge
        </button>
      </div>
    ) : j && j.status !== "ready" ? (
      <div className="progress" role="status">
        <LoaderCircle className="spin" />
        {j.status === "queued"
          ? "Waiting for the media worker"
          : j.done === j.total
            ? "Checking picture and sound"
            : "Rendered " + j.done + " of " + j.total + " scenes"}
      </div>
    ) : null;
  const emailForm = (
    <div className="stack">
      <label>
        Recovery email
        <input
          type="email"
          value={email}
          onChange={(e) => sendTo(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
        />
      </label>
      <button
        className="btn dark small"
        disabled={!email || busy}
        onClick={() =>
          run(async () => {
            await flush();
            const res = await api<{ url?: string }>("mail", {
              email,
              recover: step === "resume",
            });
            mailLink(res.url || "sent");
          })
        }
      >
        {step === "resume" ? "Send recovery link" : "Send verification link"}
      </button>
      {link && (
        <p role="status">
          {link === "sent" ? (
            p.local ? (
              "If a film exists, check the local .private/mail outbox."
            ) : (
              "Check your inbox for a link. It expires in 15 minutes."
            )
          ) : (
            <a href={link}>Open simulated email link</a>
          )}
        </p>
      )}
      <small>
        {p.local ? "Local email simulation. No email is sent. " : ""}Only the
        organizer should use this link. It expires after 15 minutes.
      </small>
    </div>
  );
  const permissions = (
    <>
      <small>
        Private guest drafts expire after {limits.guestDays} days.{" "}
        <a href="/privacy">Storage & deletion</a>
      </small>
      <label className="check">
        <input
          type="checkbox"
          checked={rights}
          onChange={(e) => agree(e.target.checked)}
        />
        {rightsCopy}
      </label>
    </>
  );
  return (
    <div className="studio">
      <header className="mast wrap">
        <Logo />
        <div className="row">
          <span className="save" role="status">
            <LockKeyhole size={14} />
            {status}
          </span>
          {p.canUndo && step === "board" && (
            <button
              className="plain"
              onClick={() =>
                run(async () => {
                  await flush();
                  reset(await api("undo"));
                })
              }
            >
              <Undo2 size={18} />
              Undo
            </button>
          )}
        </div>
      </header>
      <main className="work wrap">
        {error && (
          <div role="alert" className="alert">
            {error}
            <button
              className="plain"
              onClick={() =>
                run(async () => {
                  if (retryFile) await add(retryFile);
                  else {
                    await flush();
                    await refresh();
                  }
                })
              }
            >
              Retry save
            </button>
          </div>
        )}
        {step === "start" && (
          <section className="workGrid">
            <article>
              <div className="eyebrow">
                <Film size={18} />
                Your free opening
              </div>
              <h1>
                One photo.
                <br />
                <em>One little story.</em>
              </h1>
              <p>Make the first 15 seconds. No account or card needed.</p>
              {d.plan && <p>Your plan · {d.plan}</p>}
              {first ? (
                <img
                  className="chosen"
                  src={media(first.photo)}
                  alt="Your opening"
                />
              ) : (
                <div className="choice">
                  <img
                    alt="Example of the photo you can start with"
                    src={
                      demo ? "/stills/duffel.webp" : "/stills/cover-720.webp"
                    }
                  />
                  <span>Fictional example</span>
                </div>
              )}
            </article>
            <fieldset className="sheet stack" disabled={busy}>
              <label>
                Who is the film for?
                <input
                  placeholder="Dad, Mom, or a name"
                  maxLength={48}
                  value={d.name}
                  onChange={(e) => fields({ name: e.target.value })}
                />
              </label>
              <label>
                Occasion
                <select
                  value={d.occasion}
                  onChange={(e) =>
                    fields({ occasion: e.target.value as Occasion })
                  }
                >
                  {Object.entries(occasions).map(([k, v]) => (
                    <option value={k} key={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <div>
                {permissions}
                <Photos
                  label={first ? "Change photo" : "Choose one photo"}
                  disabled={!rights}
                  add={files}
                />
                {!first && (
                  <button
                    className="plain"
                    disabled={!rights}
                    onClick={() =>
                      run(async () => {
                        trySample(true);
                        await api("demo");
                        await add(await sampleFiles());
                      })
                    }
                  >
                    Try with sample photos
                  </button>
                )}
              </div>
              <label>
                {question}
                <textarea
                  maxLength={160}
                  value={line}
                  onChange={(e) =>
                    first
                      ? openingChange({ line: e.target.value })
                      : type(e.target.value)
                  }
                  placeholder="He’d drive a few extra blocks so…"
                />
              </label>
              <Voice
                disabled={!rights}
                max={15}
                onFile={(file) =>
                  run(async () => {
                    const a = await sendFile(file);
                    if (a.kind !== "audio") throw Error("Use an audio file.");
                    record(a);
                    if (first)
                      openingChange({
                        voice: a.id,
                        audioLength: Math.min(15, a.seconds),
                        trim: 0,
                      });
                  })
                }
              />
              {audio && (
                <>
                  <audio src={media(audio.id)} controls />
                  <small>
                    Up to 15 seconds of this recording will play. Type the
                    spoken words above to caption it.
                  </small>
                </>
              )}
              <button
                className="btn"
                disabled={
                  !rights ||
                  !d.name.trim() ||
                  !first ||
                  (!line.trim() && !audio)
                }
                onClick={() =>
                  run(async () => {
                    if (!line.trim()) openingChange({ line: d.name });
                    await preview(false);
                  })
                }
              >
                Preview my film free <ArrowRight size={19} />
              </button>
            </fieldset>
          </section>
        )}
        {step === "opening" && first && (
          <section className="workGrid">
            <article>
              <div className="eyebrow">Your first 15 seconds</div>
              <h1>
                For <em>{d.name}</em>
              </h1>
              {opening?.output &&
              !cutPlaying &&
              status === "Saved privately" ? (
                <Movie
                  output={opening.output}
                  vtt={opening.vtt}
                  burn={d.captions === "burn"}
                  played={playedOpening}
                />
              ) : (
                <BrowserCut
                  d={{ ...d, scenes: [first] }}
                  played={playedOpening}
                  activity={activity}
                />
              )}
              {jobStatus(opening)}
              <small>
                Play your opening, then keep it or adjust the details. The quick
                preview plays your voice and photos. The rendered MP4 includes
                your final sound mix.
              </small>
            </article>
            <fieldset className="sheet stack" disabled={busy}>
              <label>
                Opening line
                <textarea
                  maxLength={160}
                  value={line}
                  onChange={(e) => openingChange({ line: e.target.value })}
                />
              </label>
              {p.narrator &&
                !first.locked &&
                (!audio || audio.kind === "narrator") && (
                  <div className="stack">
                    {audio && (
                      <audio
                        controls
                        src={media(audio.id)}
                        aria-label="AI narration"
                      />
                    )}
                    <button
                      className="plain"
                      disabled={!line.trim()}
                      onClick={() =>
                        run(async () => {
                          await flush();
                          const result = await api<{
                            id: string;
                            seconds: number;
                          }>("ai", {
                            id: first.id,
                            operation: "narrate",
                            permission: true,
                          });
                          await refresh();
                          openingChange({
                            voice: result.id,
                            trim: 0,
                            audioLength: Math.min(15, result.seconds),
                            muted: false,
                          });
                          hear(false);
                          await preview(false);
                        })
                      }
                    >
                      {audio ? "Update AI narration" : "Add AI narration"}{" "}
                      {p.local ? "on this computer" : "using ElevenLabs"}
                    </button>
                    <small>
                      Only the opening line is read. Listen to the first 15
                      seconds and check names before keeping it.
                    </small>
                    {audio && (
                      <button
                        className="plain"
                        onClick={() =>
                          run(async () => {
                            openingChange({
                              voice: undefined,
                              audioLength: 0,
                              trim: 0,
                            });
                            hear(false);
                            await preview(false);
                          })
                        }
                      >
                        Remove narration
                      </button>
                    )}
                  </div>
                )}
              <Crop s={first} change={openingChange} />
              <button
                className="plain"
                onClick={() => run(() => preview(false))}
              >
                Render these changes
              </button>
              <button
                className="btn"
                disabled={!heard || !line.trim()}
                onClick={() =>
                  run(async () => {
                    await flush();
                    await api("played");
                    reset(await api("keep"));
                    next("board");
                  })
                }
              >
                Keep this opening <ArrowRight size={18} />
              </button>
              <button className="plain" onClick={() => next("start")}>
                <ChevronLeft size={16} />
                Change photo or name
              </button>
            </fieldset>
          </section>
        )}
        {step === "board" && (
          <>
            <div className="summary">
              <div>
                <div className="eyebrow">
                  {occasions[d.occasion]} · Your storyboard
                </div>
                <h1>
                  For <em>{d.name}</em>
                </h1>
              </div>
              <div>
                <strong>
                  {stats.photos} of {o.min}–{o.max} photos ·{" "}
                  {clock(stats.seconds)} · {paid ? "Paid" : price(d.tier)}
                </strong>
                <p>
                  {o.name} · {stats.notes} of {o.notes} recordings
                </p>
              </div>
            </div>
            <Board
              {...{ d, p, edit, run, files, flush, refresh, busy }}
              samples={
                demo
                  ? () =>
                      run(async () =>
                        add(
                          await sampleFiles(
                            d.scenes.length,
                            Math.max(1, o.min - stats.photos),
                          ),
                        ),
                      )
                  : undefined
              }
            />
            <StoryHelper {...{ d, p, run, edit, flush, refresh }} />
            <Guests {...{ d, p, run, edit, flush, refresh }} />
            <section className="sheet finish">
              <div>
                <h3>Final review</h3>
                {needs.length ? (
                  <ul>
                    {needs.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                ) : (
                  <p>
                    Your scenes are ready. Watch the whole film before deciding.
                  </p>
                )}
              </div>
              <button
                className="btn"
                disabled={busy || !!needs.length}
                onClick={() => run(() => preview(true))}
              >
                Watch full storyboard <ArrowRight size={18} />
              </button>
            </section>
            {paid && (
              <button className="plain" onClick={() => next("delivery")}>
                Return to your finished film
              </button>
            )}
          </>
        )}
        {step === "review" && (
          <section className="workGrid">
            <article>
              <button className="plain" onClick={() => next("board")}>
                <ChevronLeft size={16} />
                Back to storyboard
              </button>
              <h1>
                One last <em>look.</em>
              </h1>
              {proof?.output && !cutPlaying ? (
                <Movie
                  output={proof.output}
                  vtt={proof.vtt}
                  burn={d.captions === "burn"}
                  played={() => play(true)}
                />
              ) : (
                <>
                  <BrowserCut
                    d={d}
                    played={() => play(true)}
                    activity={activity}
                  />
                  {jobStatus(proof)}
                  {!proof && (
                    <button
                      className="plain"
                      disabled={!!needs.length}
                      onClick={() => run(() => preview(true))}
                    >
                      Render full preview
                    </button>
                  )}
                </>
              )}
              <p>
                Low-resolution review · {clock(stats.seconds)} · {stats.photos}{" "}
                photos
              </p>
              {!p.email ? (
                emailForm
              ) : (
                <p>
                  <Check size={16} className="inline" /> Recovery confirmed for{" "}
                  {p.email}
                </p>
              )}
            </article>
            <fieldset disabled={busy} className="sheet stack">
              <h2>{o.name}</h2>
              <p>
                {o.height}p MP4 · {o.revisions} revised export
                {o.revisions === 1 ? "" : "s"} · Digital delivery
              </p>
              <label>
                Keep the paid project for
                <select
                  value={d.days}
                  onChange={(e) =>
                    fields({ days: Number(e.target.value) as 30 | 90 })
                  }
                >
                  <option value="90">90 days</option>
                  <option value="30">30 days</option>
                </select>
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={confirm}
                  onChange={(e) => confirmFilm(e.target.checked)}
                />
                I’ve reviewed every line and recording, confirmed my email and
                approve this version.
              </label>
              <small>
                {p.local
                  ? "Simulated payment. No card or real charges."
                  : "Checkout opens securely with Stripe."}{" "}
                {paid
                  ? "This uses one included revision when the film changes."
                  : "One payment. No subscription."}
              </small>
              <button
                className="btn"
                disabled={
                  !proof?.output ||
                  !played ||
                  !p.email ||
                  !confirm ||
                  busy ||
                  status !== "Saved privately"
                }
                onClick={() => run(pay)}
              >
                {paid ? "Export revision" : "Checkout · " + price(d.tier)}
                <ArrowRight size={16} />
              </button>
              {!played && <small>Play your storyboard to continue.</small>}
              {pending && (
                <button
                  className="plain"
                  onClick={() =>
                    run(async () => {
                      await api("cancel", { id: pending.id });
                      await refresh();
                    })
                  }
                >
                  Cancel pending checkout
                </button>
              )}
            </fieldset>
          </section>
        )}
        {step === "pay" && pending && (
          <section className="sheet stack centered">
            <div className="eyebrow">Simulated checkout</div>
            <h2>{offers[pending.tier].name}</h2>
            <p>{price(pending.tier)} USD · Once · No money will be taken.</p>
            <button
              disabled={busy}
              className="btn"
              onClick={() =>
                run(async () => {
                  await api("pay", { id: pending.id });
                  await refresh();
                  next("delivery");
                })
              }
            >
              Pay {price(pending.tier)} in test mode
            </button>
            <button className="plain" onClick={() => next("review")}>
              Go back
            </button>
          </section>
        )}
        {step === "delivery" && (
          <section>
            <div className="eyebrow">Your private screening</div>
            <h1>
              {!paid
                ? "Confirming payment…"
                : latestJob?.output
                  ? "Ready to give."
                  : "Your film is in the works."}
            </h1>
            {!paid && (
              <button
                className="plain"
                onClick={() =>
                  run(async () => {
                    await refresh();
                  })
                }
              >
                Check payment confirmation
              </button>
            )}
            {jobStatus(latestJob)}
            {latestJob && !latestJob.output && (
              <p>You can close this page and return through My films.</p>
            )}
            {finals
              .filter((j) => !!j.output)
              .reverse()
              .map((j, n) => (
                <div className="workGrid" key={j.id}>
                  <article>
                    <h3>{n ? "Earlier cut" : "Your finished film"}</h3>
                    <Movie output={j.output!} vtt={j.vtt} burn={j.burn} />
                    <div className="row">
                      <a className="btn" href={media(j.output!, true)} download>
                        Download MP4
                      </a>
                      <a href={media(j.vtt!, true)} download>
                        Captions
                      </a>
                      {j.vertical && (
                        <a href={media(j.vertical, true)} download>
                          30s vertical cut
                        </a>
                      )}
                    </div>
                  </article>
                  {paid && offers[paid.tier].gift && (
                    <Share {...{ j, p, run, refresh }} />
                  )}
                </div>
              ))}
            {paid && (
              <button className="plain" onClick={() => next("board")}>
                Open storyboard & messages ·{" "}
                {Math.max(0, offers[paid.tier].revisions + 1 - finals.length)}{" "}
                revisions left
              </button>
            )}
          </section>
        )}
        {step === "resume" && (
          <section className="sheet centered stack">
            <h2>Find your film.</h2>
            {emailForm}
            <button className="plain" onClick={() => next("start")}>
              Start with one photo
            </button>
          </section>
        )}
        {step === "board" && !p.email && (
          <details className="mt-8" id="save">
            <summary>Save a recovery link for another device</summary>
            {emailForm}
          </details>
        )}
        <div className="bottomBar">
          <small>
            Private until {date(p.expires)} ·{" "}
            {p.local ? "Local mode · Literal story adapter" : "Private studio"}
          </small>
          {step === "start" && !first && (
            <button className="plain" onClick={() => next("resume")}>
              Find a saved film
            </button>
          )}
          {destroy ? (
            <div className="row">
              <button className="plain" onClick={() => ask(false)}>
                Keep film
              </button>
              <button
                className="btn small"
                onClick={() =>
                  run(async () => {
                    clearTimeout(timer.current);
                    await api("delete", { confirm: true });
                    latest.current = saved.current;
                    location.replace("/studio");
                  })
                }
              >
                Permanently delete film & links
              </button>
            </div>
          ) : (
            <button className="plain danger" onClick={() => ask(true)}>
              <Trash2 size={15} />
              {paid ? "Delete project" : "Start over"}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
