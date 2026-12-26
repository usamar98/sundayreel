"use client";
import { planLabel } from "@/lib/translations";
import { useLocale, LanguageSwitch } from "@/app/locale";
import { BookEditor } from "../book";
import { canRead, voiceOf, withReadings } from "@/lib/voiceover";
import { NarrationNotice, VoiceChoice } from "./voice-choice";
import {
  activeTerms,
  defaultMarket,
  availableMarkets,
  quote,
  money,
  planName,
  type Market,
} from "@/lib/catalog";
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
import { api, bindStudio, media, tracking, browserValue } from "@/lib/client";
import {
  question,
  limits,
  occasions,
  enabled,
  editionLocked,
  fulfilled,
  clock,
  type Occasion,
  type Tier,
} from "@/lib/catalog";
import {
  append,
  details,
  projectRequirements,
  fitPace,
  type Draft,
  type Scene,
  type Asset,
} from "@/lib/timeline";
import type { Studio } from "@/lib/model";
import { OpeningGuide } from "./opening-guide";
import { AdminTools } from "./admin";
import { DirectorPanel } from "./director";
import { Logo } from "../ui";
import {
  BrowserCut,
  UploadMeter,
  Movie,
  Photos,
  Voice,
  rightsCopy,
  sendFile,
} from "./inputs";
import { films, storyData, shot } from "@/lib/films";
import { Board, Crop } from "./board";
import { Interview } from "./interview";
import { StoryHelper } from "./story-helper";
import { Share, Guests } from "./sharing";
type Step =
  "start" | "opening" | "board" | "review" | "pay" | "delivery" | "resume";
type StudioState = Studio & {
  previewService: "ready" | "offline" | "unconfigured";
};
export type Run = (work: () => Promise<void>) => void;
const date = (n: number, locale: string) =>
  new Date(n).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export default function StudioApp({
  hasAdminSession,
}: {
  hasAdminSession: boolean;
}) {
  const { locale, de, t, href } = useLocale();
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
  const [guide, setGuide] = useState(0);
  const [cutPlaying, activity] = useState(false);
  const [service, setService] =
    useState<StudioState["previewService"]>("ready");
  const [confirm, confirmFilm] = useState(false),
    [finishWithAI, chooseFinishing] = useState(false),
    [played, play] = useState(false),
    [destroy, ask] = useState(false),
    [retryFile, retry] = useState<File[]>(),
    [readyAt, mark] = useState(0);
  const latest = useRef<Draft | null>(null),
    saved = useRef<Draft | null>(null),
    dirty = useRef(false),
    saveError = useRef(""),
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
    dirty.current = false;
    saved.current = latest.current = v.draft;
    display(v.draft);
    say("Saved privately");
  };
  function next(step: Step) {
    if (guide && step !== "start") {
      const url = new URL(location.href);
      url.hash = "";
      history.replaceState(history.state, "", url);
      setGuide(0);
    }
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
    // Timers, visibility changes and explicit actions all share one writer.
    // A later edit drains after the previous response supplies its revision.
    if (writing.current) return writing.current;
    if (!latest.current || latest.current === saved.current) return;
    say("Saving…");
    writing.current = (async () => {
      while (latest.current && latest.current !== saved.current) {
        const draft = latest.current;
        const unlocking = unlock.current;
        const v = await api<Studio>("save", {
          draft,
          revision: rev.current,
          unlock: unlocking,
        });
        update(v);
        saved.current = draft;
        if (unlock.current === unlocking) unlock.current = "";
      }
      dirty.current = false;
      const previous = saveError.current;
      if (previous) warn((message) => (message === previous ? "" : message));
      saveError.current = "";
      say("Saved privately");
    })()
      .catch((e) => {
        saveError.current = e instanceof Error ? e.message : "Please retry.";
        say("Unsaved changes");
        throw e;
      })
      .finally(() => {
        writing.current = null;
      });
    await writing.current;
  }
  function edit(value: Draft, id?: string) {
    if (id) unlock.current = id;
    const old = latest.current;
    if (
      old?.book &&
      value.book === old.book &&
      JSON.stringify(old.scenes) !== JSON.stringify(value.scenes)
    ) {
      const spreads = old.book.spreads
        .filter((p) => value.scenes.some((s) => s.id === p.scene))
        .map((p) => {
          const prev = old.scenes.find((s) => s.id === p.scene);
          const next = value.scenes.find((s) => s.id === p.scene);
          // Follow a linked draft. Keep authored pages and approved wording for explicit review.
          if (old.book?.approved || !prev || !next || prev.locked) return p;
          return {
            ...p,
            note: p.note === prev.line ? next.line : p.note,
            title:
              p.title === (prev.milestone || "")
                ? next.milestone || ""
                : p.title,
          };
        })
        .map((p) =>
          p.mode === "pair" && !value.scenes.find((s) => s.id === p.scene)?.pair
            ? { ...p, mode: "note" as const }
            : p,
        );
      value = {
        ...value,
        book: spreads.some((s) => !s.hidden)
          ? { ...old.book, spreads, approved: false }
          : undefined,
      };
    }
    latest.current = value;
    dirty.current = true;
    display(value);
    say("Saving…");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void flush().catch(fail);
    }, 450);
  }
  const refresh = async () => {
    const v = await api<StudioState>("state", tracking());
    setService(v.previewService);
    if (v.revision === rev.current) set(v);
    return v;
  };
  useEffect(() => {
    let active = true;
    const q = new URLSearchParams(location.search),
      hash = location.hash;
    // Explicit owner links (resume, checkout return, review) never switch to an admin session.
    if (hasAdminSession && !location.search && (!hash || hash === "#guide")) {
      location.replace(href("/studio?admin=1" + hash));
      return;
    }
    const sample = q.get("sample") === "1";
    const example =
      films.find((f) => f.slug === q.get("template")) ??
      (sample ? films[0] : undefined);
    const fixture = storyData(example || films[0], de);
    const params = tracking();
    // A development strict-mode remount should not mint a second owner cookie.
    const init = Promise.resolve().then(() => {
      if (!active) return;
      return api<StudioState>("state", { ...params, demo: sample });
    });
    init
      .then((v) => {
        if (!active || !v) return;
        bindStudio(v.id);
        setService(v.previewService);
        reset(v);
        agree(!!v.rights);
        trySample(sample || v.demo);
        const first = v.draft.scenes[0];
        // The fragment carries a step number only. Owner verification and draft
        // recovery always precede any new-project choices.
        const resumeGuide = /^#guide-([1-5])$/.exec(hash);
        const guided =
          !sample &&
          !v.kept &&
          !v.orders.length &&
          v.draft.scenes.length <= 1 &&
          (resumeGuide || (hash === "#guide" && !v.revision && !first));
        if (guided) {
          if (!resumeGuide) history.replaceState(history.state, "", "#guide-1");
          const requested = Number(resumeGuide?.[1] ?? 1);
          setGuide(
            !v.draft.name.trim()
              ? 1
              : Math.min(requested, first && v.rights ? 5 : 4),
          );
        }
        if (!first) {
          record(v.assets.find((a) => a.id === v.draft.openingVoice));
          const planned = v.adminTest ? null : browserValue("sr-plan");
          const occasion = q.get("occasion") as Occasion;
          const tier = q.get("edition") as Tier;
          const returning = hash.startsWith("#guide") && v.revision > 0;
          const selectedTier =
            !returning && enabled.includes(tier) ? tier : v.draft.tier;
          const market = ((!returning && q.get("market")) ||
            v.draft.market ||
            (v.revision ? "US" : defaultMarket(locale))) as Market;
          const start: Draft = {
            ...v.draft,
            language: v.draft.language ?? (de ? "de" : "en"),
            narration:
              v.draft.narration ??
              (v.ai && v.narrator && !v.revision ? "female" : undefined),
            template: v.revision
              ? v.draft.template
              : (v.draft.template ?? example?.slug),
            occasion: v.revision
              ? v.draft.occasion
              : (example?.occasion ??
                (Object.hasOwn(occasions, occasion)
                  ? occasion
                  : v.draft.occasion)),
            tier: selectedTier,
            market: availableMarkets(selectedTier).includes(market)
              ? market
              : "US",
            group: v.revision ? v.draft.group : q.get("group") === "1",
            plan: planned || v.draft.plan,
          };
          display(start);
          latest.current = start;
          if (sample && !v.revision) start.name = fixture.name;
          type(
            v.draft.openingText ??
              (sample ? fixture.lines.join(" ").replaceAll("\n", " ") : ""),
          );
        }
        if (v.email) sendTo(v.email);
        const order = v.orders.find(fulfilled);
        const pending = v.orders.find((o) => o.status === "pending");
        go(
          order || (!v.local && pending && hash === "#delivery")
            ? "delivery"
            : hash === "#resume" && !first && !v.adminTest
              ? "resume"
              : pending && v.local
                ? "pay"
                : v.kept
                  ? (hash === "#review" && !projectRequirements(v).length) ||
                    pending
                    ? "review"
                    : "board"
                  : first && !guided
                    ? "opening"
                    : "start",
        );
      })
      .catch(fail);
    const protect = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    const persist = () => {
      if (document.hidden && dirty.current) void flush().catch(fail);
    };
    window.addEventListener("beforeunload", protect);
    document.addEventListener("visibilitychange", persist);
    return () => {
      active = false;
      bindStudio();
      clearTimeout(timer.current);
      window.removeEventListener("beforeunload", protect);
      document.removeEventListener("visibilitychange", persist);
    };
    // Both callbacks use refs for the latest draft and revision across the mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const awaitingPayment = !!p?.orders.some((o) => o.status === "pending");
  const working =
    p?.motions?.some((m) => m.status === "queued" || m.status === "running") ||
    p?.jobs.some((j) => j.status === "running" || j.status === "queued") ||
    (p?.orders.some((o) => o.status === "pending") && !p?.local);
  useEffect(() => {
    if (!working) return;
    // Only one status request at a time, even on a slow mobile connection.
    const delay = p?.local ? 1300 : 2500;
    let active = true;
    let timer = setTimeout(check, delay);
    async function check() {
      try {
        const v = await refresh();
        if (!active) return;
        if (awaitingPayment && !v.local && step === "review" && v.orders.some(fulfilled))
          go("delivery");
        if (step === "delivery" && !v.orders.some(editionLocked)) {
          go("review");
          warn("Payment did not complete. Your draft is saved.");
        }
      } catch (e) {
        if (active) fail(e);
      } finally {
        if (active) timer = setTimeout(check, document.hidden ? 15000 : delay);
      }
    }
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [working, step, awaitingPayment, p?.local]);
  if (!p || !d)
    return (
      <main className="wrap section">
        <Logo />
        <p className="mt-10" role="status">
          {t(error || status)}
        </p>
        {error && (
          <button className="btn" onClick={() => location.reload()}>
            {t("Retry")}
          </button>
        )}
      </main>
    );
  const first = d.scenes[0],
    o = activeTerms({ draft: d, orders: p.orders }),
    stats = details(d),
    needs = projectRequirements(p, d),
    pace = fitPace(d, o);
  const paid = p.orders.find(fulfilled),
    pending = p.orders.find((o) => o.status === "pending");
  const receipt = paid ?? pending;
  const q = receipt
    ? { currency: receipt.currency ?? "usd", amount: receipt.amount }
    : availableMarkets(d.tier).includes(d.market ?? "US")
      ? quote(d)
      : undefined;
  const due = q
    ? {
        currency: q.currency,
        amount: p.adminTest ? 0 : q.amount - (receipt ? 0 : p.funded),
      }
    : undefined;
  const balance = due
    ? money(due.amount, due.currency, locale)
    : t("Select a billing region", "Wähle ein Rechnungsland");
  const finals = p.jobs.filter(
    (j) => j.kind === "final" && j.status !== "cancelled",
  );
  const proof = p.jobs.find((j) => j.hash === p.hash && j.kind === "proof");
  const opening = p.jobs.find(
    (j) => j.hash === p.openingHash && j.kind === "opening",
  );
  const latestJob = finals.at(-1);
  const finishing = !!paid?.finishWithAI && !latestJob;
  const filming = p.jobs.some(j => j.director && (j.status === "queued" || j.status === "running"));
  const audio =
    (!first ? voice : undefined) || p.assets.find((a) => first?.voice === a.id);
  const line = first?.line ?? typed;
  const voiceAvailable = p.narrator && (p.local ? p.ai : !!p.filmVoice);
  const showVoiceChoice = voiceAvailable || !!voiceOf(d);
  const readOpening =
    p.local && voiceAvailable && !!voiceOf(d) && (first ? canRead(first, p.assets) : !audio);
  const readFull =
    voiceAvailable && !!voiceOf(d) && d.scenes.some((scene) => canRead(scene, p.assets));
  const cut =
    status === "Saved privately" ? withReadings(d, p.readings ?? []) : d;
  const openingTake =
    cut.scenes[0]?.voice && !first?.voice ? cut.scenes[0].voice : undefined;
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
  const example = films.find((f) => f.slug === d.template);
  const sampleFiles = async (from = 0, count = 1) =>
    Promise.all(
      Array.from(
        { length: count },
        async (_, i) =>
          new File(
            [
              await (
                await fetch(
                  example && from + i < 3
                    ? shot(example.slug, from + i)
                    : "/stills/" + ((from + i) % 9 || "duffel") + ".webp",
                )
              ).blob(),
            ],
            "sample.webp",
            { type: "image/webp" },
          ),
      ),
    );
  async function add(files: File[], fromExample = false) {
    if (!rights)
      throw Error("Confirm your media permissions before uploading.");
    let current = latest.current!;
    for (const [n, file] of files.entries()) {
      let attached = false;
      try {
        // Finish pending name, occasion or scene edits before requesting an
        // upload ticket. A failed save leaves the selected files retryable.
        if (n === 0) {
          await flush();
          current = latest.current!;
        }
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
            current.scenes.length
              ? fromExample && example
                ? example.captions[de ? 1 : 0][current.scenes.length] || ""
                : ""
              : typed,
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
        attached = true;
        await flush();
      } catch (e) {
        // The photo may already be stored and only the draft save failed.
        // Never upload it a second time when retrying that save.
        const remaining = files.slice(attached ? n + 1 : n);
        retry(remaining.length ? remaining : undefined);
        if (!attached && !saveError.current) say("Upload interrupted");
        throw e;
      }
    }
    retry(undefined);
  }
  const files = (f: File[]) => run(() => add(f));
  const preview = async (full: boolean, director = false) => {
    const started = performance.now();
    await flush();
    const revision = rev.current;
    // The voice-labelled preview action is the consent boundary. Saving,
    // browsing a draft and playback alone never send text to a provider.
    if (full ? readFull : readOpening) {
      const draft = latest.current!;
      const scenes = draft.scenes.slice(0, full ? undefined : 1);
      const prepared = new Map<string, number>();
      if (p.revision === revision) {
        for (const take of p.readings ?? []) {
          const savedScene = scenes.find((scene) => scene.id === take.scene);
          if (savedScene) prepared.set(savedScene.line, take.seconds);
        }
      }
      try {
        for (const [index, scene] of scenes.entries()) {
          if (
            !canRead(scene, p.assets) ||
            (prepared.get(scene.line) ?? Infinity) <= (index ? scene.hold : 15)
          )
            continue;
          if (latest.current !== draft || rev.current !== revision)
            throw Error(
              t(
                "The script changed. Preview it again.",
                "Der Text hat sich geändert. Starte die Vorschau erneut.",
              ),
            );
          say("Reading scene " + (index + 1) + " of " + scenes.length);
          try {
            const response = await api<{ seconds: number }>("narration", {
              id: scene.id,
              full,
              permission: true,
              revision,
            });
            prepared.set(scene.line, response.seconds);
          } catch (error) {
            window.scrollTo({ top: 0 });
            const message =
              error instanceof Error ? error.message : t("Please retry.");
            throw Error(
              t("Scene", "Szene") + " " + (index + 1) + " · " + message,
            );
          }
        }
        const current = await refresh();
        if (current.revision !== revision || latest.current !== draft)
          throw Error(
            t(
              "The script changed. Preview it again.",
              "Der Text hat sich geändert. Starte die Vorschau erneut.",
            ),
          );
      } finally {
        if (!dirty.current) say("Saved privately");
      }
    }
    if (director) {
      try {
        await api("director", {
          permission: true,
          revision,
          retry: p.jobs.find((j) => j.director && j.status === "failed")?.id,
        });
      } finally {
        await refresh();
      }
      return;
    }
    if (!full) {
      mark(started);
      next("opening");
    } else {
      next("review");
      play(false);
      confirmFilm(false);
    }
    // Playback works without the remote renderer. Recheck on each explicit
    // attempt so a recovered worker can be used without reloading the draft.
    if (service !== "ready" && (await refresh()).previewService !== "ready")
      return;
    try {
      await api("preview", { full, revision });
      await refresh();
    } catch (e) {
      await refresh();
      throw e;
    }
  };
  function playedOpening() {
    if (!heard) {
      hear(true);
      void api("played", {
        ms: readyAt ? performance.now() - readyAt : undefined,
      }).catch(fail);
    }
  }
  async function pay() {
    await flush();
    await api("reviewed", { id: proof?.id });
    const res = await api<{ paid?: boolean; test?: boolean; url?: string }>(
      p!.adminTest ? "admin-export" : "checkout",
      {
        hash: p!.hash,
        locale,
        expected: due,
        finishWithAI: !receipt && p!.offerFilmAI && finishWithAI,
      },
    );
    if (res.url) {
      location.assign(res.url);
      return;
    }
    await refresh();
    next(res.paid || res.test ? "delivery" : "pay");
  }
  const jobStatus = (j?: Studio["jobs"][number]) =>
    step !== "delivery" &&
    service !== "ready" &&
    !j?.output &&
    (!j || j.status === "queued") ? (
      <p role="status">
        {t(
          "MP4 rendering is unavailable. You can keep your opening and edit the storyboard. A rendered preview is required before export.",
          "Der MP4-Export ist zurzeit nicht verfügbar. Du kannst den Anfang behalten und das Storyboard bearbeiten. Für den Export brauchst du eine gerenderte Vorschau.",
        )}
      </p>
    ) : j?.status === "failed" ? (
      <div role="alert">
        {t("Render failed. Your order is safe.")}
        <button
          className="plain"
          onClick={() =>
            run(async () => update(await api("retry", { id: j.id })))
          }
        >
          {t("Retry without a charge")}
        </button>
      </div>
    ) : j && j.status !== "ready" ? (
      <div className="progress" role="status">
        <LoaderCircle className="spin" />
        {j.status === "queued"
          ? t("Waiting for the media worker")
          : j.done === j.total
            ? t("Checking picture and sound")
            : t("Rendered ") +
              j.done +
              t(" of ") +
              j.total +
              t(" scenes", " Szenen")}
      </div>
    ) : null;
  const emailForm = (
    <div className="stack">
      <label>
        {t("Recovery email")}
        <input
          type="email"
          value={email}
          onChange={(e) => sendTo(e.target.value)}
          placeholder={t("you@example.com")}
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
        {step === "resume"
          ? t("Send recovery link")
          : t("Send verification link")}
      </button>
      {link && (
        <p role="status">
          {link === "sent" ? (
            p.local ? (
              t("If a film exists, check the local .private/mail outbox.")
            ) : (
              t("Check your inbox for a link. It expires in 15 minutes.")
            )
          ) : (
            <a href={link}>{t("Open simulated email link")}</a>
          )}
        </p>
      )}
      <small>
        {p.local ? t("Local email simulation. No email is sent. ") : ""}
        {t(
          "Only the organizer should use this link. It expires after 15 minutes.",
        )}
      </small>
    </div>
  );
  const permissions = (
    <>
      <small>
        {p.adminTest ? (
          t("Private admin draft.", "Privater Admin-Entwurf.")
        ) : (
          <>
            {t("Private guest drafts expire after")} {limits.guestDays}{" "}
            {t("days.", "Tagen.")}
          </>
        )}{" "}
        <a href={href("/privacy")}>{t("Storage & deletion")}</a>
        {!p.local && !p.adminTest && service === "ready" && (
          <>{" "}{t(
            "Trigger.dev processes the media you select for your MP4.",
            "Trigger.dev verarbeitet die für deinen Film ausgewählten Medien.",
          )}</>
        )}
      </small>
      <label className="check">
        <input
          type="checkbox"
          checked={rights}
          onChange={(e) => agree(e.target.checked)}
        />
        {t(rightsCopy)}
      </label>
    </>
  );
  const edition = (
    <p className="selectedEdition">
      {planName(o.name, locale)} · {clock(o.to)} · {balance}{" "}
      {q?.currency.toUpperCase()}
      <br />
      <small>
        {t(
          "Change the edition after your free preview.",
          "Nach der kostenlosen Vorschau kannst du das Paket wechseln.",
        )}
      </small>
    </p>
  );
  const photoControls = (
    <div>
      {permissions}
      <Photos
        label={first ? t("Change photo") : t("Choose one photo")}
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
              await add(await sampleFiles(), true);
            })
          }
        >
          {t("Try with sample photos")}
        </button>
      )}
    </div>
  );
  const memoryControls = (
    <>
      <label>
        {example ? example.question[de ? 1 : 0] : t(question)}
        <textarea
          maxLength={160}
          value={line}
          onChange={(e) =>
            first
              ? openingChange({ line: e.target.value })
              : (type(e.target.value), fields({ openingText: e.target.value }))
          }
          placeholder={t("He’d drive a few extra blocks so…")}
        />
      </label>
      <Voice
        disabled={!rights}
        max={15}
        onFile={(file) =>
          run(async () => {
            await flush();
            const a = await sendFile(file);
            if (a.kind !== "audio") throw Error(t("Use an audio file."));
            record(a);
            if (first)
              openingChange({
                voice: a.id,
                audioLength: Math.min(15, a.seconds),
                trim: 0,
              });
            else fields({ openingVoice: a.id });
          })
        }
      />
      {audio && (
        <>
          <audio src={media(audio.id)} controls />
          <button
            type="button"
            className="plain"
            onClick={() => {
              record(undefined);
              if (first)
                openingChange({
                  voice: undefined,
                  trim: 0,
                  audioLength: 0,
                });
              else fields({ openingVoice: undefined });
            }}
          >
            {t("Remove recording", "Aufnahme entfernen")}
          </button>
          <small>
            {t(
              "Up to 15 seconds of this recording will play. Type the spoken words above to caption it.",
            )}
          </small>
        </>
      )}
      {showVoiceChoice && (
        <VoiceChoice
          draft={d}
          available={voiceAvailable}
          recorded={!!audio}
          change={fields}
        />
      )}
      {readOpening && <NarrationNotice full={false} />}
      <button
        className="btn"
        disabled={
          !rights || !d.name.trim() || !first || (!line.trim() && !audio)
        }
        onClick={() =>
          run(async () => {
            if (!line.trim()) openingChange({ line: d.name });
            await preview(false);
          })
        }
      >
        {readOpening
          ? t("Preview free with AI voice", "Kostenlose KI-Vorschau")
          : t("Preview my film free")}{" "}
        <ArrowRight size={19} />
      </button>
    </>
  );
  function moveGuide(page: number) {
    run(async () => {
      await flush();
      const url = new URL(location.href);
      url.hash = page ? "guide-" + page : "";
      history.replaceState(history.state, "", url);
      setGuide(page);
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }
  return (
    <div className="studio">
      <header className="mast wrap">
        <Logo />
        <div className="row">
          <LanguageSwitch />
          <span className="save" role="status">
            <LockKeyhole size={14} />
            {t(status)}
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
              {t("Undo")}
            </button>
          )}
        </div>
      </header>
      <main className="work wrap">
        {hasAdminSession && !p.adminTest && (
          <aside className="adminTools">
            <strong>
              {t(
                "Regular Studio · Standard checkout",
                "Normales Studio · Reguläre Bezahlung",
              )}
            </strong>
            <button
              className="plain"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await flush();
                  location.assign(href("/studio?admin=1"));
                })
              }
            >
              {t("Return to admin test", "Zurück zum Admin-Test")}
            </button>
          </aside>
        )}
        {p.adminTest && (
          <AdminTools
            regular={() =>
              run(async () => {
                await flush();
                location.assign(href("/studio?customer=1"));
              })
            }
            {...{ p, busy, service }}
            tier={d.tier}
            choose={
              step === "start" && !first
                ? (tier) => fields({ tier })
                : undefined
            }
            toggle={(enabled) =>
              run(async () => {
                await flush();
                update(await api<Studio>("admin-ai", { enabled }));
              })
            }
            logout={() =>
              run(async () => {
                await flush();
                await api("admin-logout");
                location.replace(href("/studio?admin=1"));
              })
            }
          />
        )}
        <UploadMeter />
        {busy && status.startsWith("Reading scene ") && (
          <div className="transferProgress" aria-hidden="true">
            {t(status)}
            <progress aria-label={t("AI narration")} />
          </div>
        )}
        {error && (
          <div role="alert" className="alert">
            {t(error)}
            {retryFile || status === "Unsaved changes" ? (
              <button
                className="plain"
                onClick={() =>
                  run(async () => {
                    await flush();
                    if (retryFile) await add(retryFile);
                    else await refresh();
                  })
                }
              >
                {retryFile
                  ? t("Retry upload", "Upload erneut versuchen")
                  : t("Retry save")}
              </button>
            ) : (
              <button className="plain" onClick={() => warn("")}>
                {t("Dismiss", "Schließen")}
              </button>
            )}
          </div>
        )}
        {step === "start" && guide > 0 && (
          <OpeningGuide
            draft={d}
            page={guide}
            move={moveGuide}
            change={fields}
            photo={first ? media(first.photo) : undefined}
            allowed={rights}
            {...{ edition, photoControls, memoryControls, busy }}
          />
        )}
        {step === "start" && !guide && (
          <section className="workGrid">
            <article>
              <div className="eyebrow">
                <Film size={18} />
                {t("Your free opening")}
              </div>
              <h1>
                {t("One photo.")}
                <br />
                <em>{t("One little story.")}</em>
              </h1>
              <p>
                {t("Make the first 15 seconds. No account or card needed.")}
              </p>
              {edition}
              {d.plan && (
                <p>
                  {t("Your plan ·")} {planLabel(d.plan, locale)}
                </p>
              )}
              {first ? (
                <img
                  className="chosen"
                  src={media(first.photo)}
                  alt={t("Your opening")}
                />
              ) : (
                <div className="choice">
                  <img
                    alt={t("Example of the photo you can start with")}
                    src={
                      demo
                        ? shot(example?.slug || films[0].slug, 0)
                        : "/stills/cover-720.webp"
                    }
                  />
                  <span>{t("Fictional example")}</span>
                </div>
              )}
            </article>
            <fieldset className="sheet stack" disabled={busy}>
              <label>
                {t("Who is the film for?")}
                <input
                  placeholder={t("Dad, Mom, or a name")}
                  maxLength={48}
                  value={d.name}
                  onChange={(e) => fields({ name: e.target.value })}
                />
              </label>
              <label>
                {t("Occasion")}
                <select
                  value={d.occasion}
                  onChange={(e) =>
                    fields({ occasion: e.target.value as Occasion })
                  }
                >
                  {Object.entries(occasions).map(([k, v]) => (
                    <option value={k} key={k}>
                      {t(v)}
                    </option>
                  ))}
                </select>
              </label>
              {photoControls}
              {memoryControls}
            </fieldset>
          </section>
        )}
        {step === "opening" && first && (
          <section className="workGrid">
            <article>
              <div className="eyebrow">{t("Your first 15 seconds")}</div>
              <h1>
                {t("For")} <em>{d.name}</em>
              </h1>
              {opening?.output &&
              !cutPlaying &&
              status === "Saved privately" ? (
                <Movie
                  language={d.language}
                  output={opening.output}
                  vtt={opening.vtt}
                  burn={d.captions === "burn"}
                  played={playedOpening}
                />
              ) : (
                <BrowserCut
                  d={{ ...cut, scenes: [cut.scenes[0]] }}
                  played={playedOpening}
                  activity={activity}
                />
              )}
              {jobStatus(opening)}
              <small>
                {t(
                  "Play your opening, then keep it or adjust the details. The quick preview plays your voice and photos. The rendered MP4 includes your final sound mix.",
                )}
              </small>
            </article>
            <fieldset className="sheet stack" disabled={busy}>
              <label>
                {t("Opening line")}
                <textarea
                  maxLength={160}
                  value={line}
                  onChange={(e) => openingChange({ line: e.target.value })}
                />
              </label>
              {showVoiceChoice && (
                <VoiceChoice
                  draft={d}
                  available={voiceAvailable}
                  recorded={!!audio}
                  change={(patch) => {
                    fields(patch);
                    hear(false);
                  }}
                />
              )}
              {openingTake && (
                <audio
                  controls
                  aria-label={t("AI narration")}
                  src={media(openingTake)}
                  onPlaying={playedOpening}
                />
              )}
              {p.narrator &&
                (p.local || audio?.kind === "narrator") &&
                (!p.local || d.language !== "de") &&
                !first.locked &&
                (!audio || audio.kind === "narrator") && (
                  <div className="stack">
                    {audio && (
                      <audio
                        controls
                        src={media(audio.id)}
                        aria-label={t("AI narration")}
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
                      {audio ? t("Update AI narration") : t("Add AI narration")}{" "}
                      {p.local
                        ? t("on this computer")
                        : t("via fal.ai · ElevenLabs")}
                    </button>
                    <small>
                      {t(
                        "Only the opening line is read. Listen to the first 15 seconds and check names before keeping it.",
                      )}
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
                        {t("Remove narration")}
                      </button>
                    )}
                  </div>
                )}
              {!showVoiceChoice && (
                <label>
                  {t("Film language", "Filmsprache")}
                  <select
                    value={d.language || "en"}
                    onChange={(e) =>
                      fields({ language: e.target.value as Draft["language"] })
                    }
                  >
                    <option value="en">English</option>
                    <option value="de">Deutsch</option>
                  </select>
                  <small>
                    {t(
                      "Your words and recordings stay unchanged.",
                      "Deine Texte und Aufnahmen bleiben unverändert.",
                    )}
                  </small>
                </label>
              )}
              {d.language === "de" && (p.local || !p.narrator) && (
                <small>
                  {t(
                    "German narration is unavailable here. Record your voice or keep the captions.",
                    "Die deutsche KI-Stimme ist hier nicht verfügbar. Nimm deine Stimme auf oder bleib bei Untertiteln.",
                  )}
                </small>
              )}
              <Crop s={first} change={openingChange} />
              {readOpening && <NarrationNotice full={false} />}
              <button
                className="plain"
                onClick={() => run(() => preview(false))}
              >
                {readOpening
                  ? t("Preview with AI voice", "Vorschau mit KI-Stimme")
                  : t("Render these changes")}
              </button>
              {!line.trim() ? (
                <small role="status">
                  {t(
                    "Write an opening line to continue.",
                    "Schreib einen ersten Satz, um fortzufahren.",
                  )}
                </small>
              ) : readOpening && !openingTake ? (
                <small role="status">
                  {t(
                    "Preview the updated voice now or keep editing and prepare it during film review.",
                    "Hör dir die neue Stimme jetzt an oder bearbeite den Film weiter und erstelle die Stimme bei der Filmvorschau.",
                  )}
                </small>
              ) : null}
              <button
                className="btn"
                disabled={!line.trim()}
                onClick={() =>
                  run(async () => {
                    await flush();
                    reset(await api("keep", { revision: rev.current }));
                    next("board");
                  })
                }
              >
                {t("Keep this opening")} <ArrowRight size={18} />
              </button>
              <button className="plain" onClick={() => next("start")}>
                <ChevronLeft size={16} />
                {t("Change photo or name")}
              </button>
            </fieldset>
          </section>
        )}
        {step === "board" && (
          <>
            <div className="summary">
              <div>
                <div className="eyebrow">
                  {t(occasions[d.occasion])} {t("· Your storyboard")}
                </div>
                <h1>
                  {t("For")} <em>{d.name}</em>
                </h1>
              </div>
              <div>
                <strong>
                  {stats.photos} {t("of")} {o.min}–{o.max} {t("photos ·")}{" "}
                  {clock(stats.seconds)} ·{" "}
                  {paid && !p.adminTest ? t("Paid") : balance}
                </strong>
                <p>
                  {planName(o.name, locale)} · {stats.notes} {t("of")} {o.notes}{" "}
                  {t("recordings")}
                </p>
              </div>
            </div>
            <Interview {...{ d, p, edit, run, flush, refresh, busy }} />
            <Board
              {...{ d, p, edit, run, files, flush, refresh, busy }}
              samples={
                (demo || p.adminTest) &&
                (!example || example === films[0] || d.scenes.length < 3)
                  ? () =>
                      run(async () =>
                        add(
                          await sampleFiles(
                            d.scenes.length,
                            example && example !== films[0]
                              ? 3 - d.scenes.length
                              : Math.max(1, o.min - stats.photos),
                          ),
                          true,
                        ),
                      )
                  : undefined
              }
            />
            {o.book && (
              <BookEditor
                d={d}
                edit={edit}
                output={p.hash === proof?.hash ? proof?.output : undefined}
                vtt={proof?.vtt}
              />
            )}
            <StoryHelper {...{ d, p, run, edit, flush, refresh }} />
            <Guests {...{ d, p, run, edit, flush, refresh }} />
            <section className="sheet finish">
              <div>
                <h3>{t("Final review")}</h3>
                {pace && (
                  <button
                    className="plain"
                    disabled={busy}
                    onClick={() => edit(pace)}
                  >
                    {t(
                      "Fit unlocked scenes to",
                      "Ungesperrte Szenen anpassen auf",
                    )}{" "}
                    {clock(details(pace).seconds)}
                  </button>
                )}
                {needs.length ? (
                  <ul>
                    {needs.map((n) => (
                      <li key={n}>{t(n)}</li>
                    ))}
                  </ul>
                ) : (
                  <p>
                    {t(
                      "Your scenes are ready. Watch the whole film before deciding.",
                    )}
                  </p>
                )}
              </div>
              <div className="stack">
                {readFull && <NarrationNotice full />}
                <button
                  className="btn"
                  disabled={busy || filming || !!needs.length}
                  onClick={() => run(() => preview(true))}
                >
                  {readFull
                    ? t(
                        "Preview film with AI voice",
                        "Film mit KI-Stimme ansehen",
                      )
                    : p.director ? t("Review the photo film", "Fotofilm prüfen") : t("Watch full storyboard")}{" "}
                  <ArrowRight size={18} />
                </button>
              </div>
            </section>
            <DirectorPanel
              key={p.hash}
              p={p}
              d={d}
              seconds={stats.seconds}
              busy={busy}
              ready={!needs.length && status === "Saved privately"}
              narrated={readFull}
              generate={() => run(() => preview(true, true))}
              approve={(id) => run(async () => {
                await flush();
                await api("accept-director", { id, approved: true });
                await refresh();
                next("delivery");
              })}
            />
            {paid && (
              <button className="plain" onClick={() => next("delivery")}>
                {finishing ? t("Back to export options", "Zurück zum Export") : t("Return to your finished film")}
              </button>
            )}
          </>
        )}
        {step === "review" && (
          <section className="workGrid">
            <article>
              <button className="plain" onClick={() => next("board")}>
                <ChevronLeft size={16} />
                {t("Back to storyboard")}
              </button>
              <h1>
                {t("One last")} <em>{t("look.")}</em>
              </h1>
              {proof?.output && !cutPlaying ? (
                <Movie
                  language={d.language}
                  output={proof.output}
                  vtt={proof.vtt}
                  burn={d.captions === "burn"}
                  played={() => play(true)}
                />
              ) : (
                <>
                  <BrowserCut
                    d={cut}
                    played={() => play(true)}
                    activity={activity}
                  />
                  {jobStatus(proof)}
                  {!proof && readFull && <NarrationNotice full />}
                  {!proof && (
                    <button
                      className="plain"
                      disabled={busy || !!needs.length}
                      onClick={() => run(() => preview(true))}
                    >
                      {readFull
                        ? t(
                            "Preview film with AI voice",
                            "Film mit KI-Stimme ansehen",
                          )
                        : t("Render full preview")}
                    </button>
                  )}
                </>
              )}
              <p>
                {t("Low-resolution review ·")} {clock(stats.seconds)} ·{" "}
                {stats.photos} {t("photos")}
              </p>
              {o.book && (
                <BookEditor
                  d={d}
                  edit={edit}
                  output={proof?.output}
                  vtt={proof?.vtt}
                  previewOnly
                />
              )}
              {!p.email ? (
                emailForm
              ) : (
                <p>
                  <Check size={16} className="inline" />{" "}
                  {t("Recovery confirmed for")} {p.email}
                </p>
              )}
            </article>
            <fieldset disabled={busy} className="sheet stack">
              <h2>{planName(o.name, locale)}</h2>
              {!paid && !!p.funded && q && (
                <p>
                  {t("Family contributions", "Familienbeiträge")} ·{" "}
                  {money(p.funded, q.currency, locale)}.{" "}
                  {t("Your remaining balance", "Dein Restbetrag")} · {balance}
                </p>
              )}
              <p>
                {clock(stats.seconds)} · {o.height}
                {t("p MP4 ·")} {o.revisions} {t("revised export")}
                {o.revisions === 1 ? "" : de ? "en" : "s"}{" "}
                {t("· Digital delivery")}
              </p>
              <label>
                {p.adminTest
                  ? t("Keep this test film for", "Testfilm aufbewahren für")
                  : t("Keep the paid project for")}
                <select
                  value={d.days}
                  onChange={(e) =>
                    fields({ days: Number(e.target.value) as 30 | 90 })
                  }
                >
                  <option value="90">{t("90 days")}</option>
                  <option value="30">{t("30 days")}</option>
                </select>
              </label>
              {p.offerFilmAI && !receipt && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={finishWithAI}
                    onChange={e => chooseFinishing(e.target.checked)}
                  />
                  {p.offerDirector ? t(
                    "Let me create and review a fully AI-generated film after payment. Leave unchecked for automatic delivery of the photo film.",
                    "Ich möchte nach der Zahlung einen vollständigen KI-Film erstellen und vor der Freigabe prüfen können. Für die automatische Lieferung des Fotofilms lass das Feld frei.",
                  ) : t(
                    "Let me add optional AI motion or narration after payment. I’ll review the result before my first export. Leave unchecked for automatic delivery.",
                    "Ich möchte nach der Zahlung auf Wunsch Fotos animieren oder eine KI-Stimme hinzufügen. Vor dem ersten Export prüfe ich den Film noch einmal. Für die automatische Lieferung das Feld frei lassen.",
                  )}
                </label>
              )}
              <label className="check">
                <input
                  type="checkbox"
                  checked={confirm}
                  onChange={(e) => confirmFilm(e.target.checked)}
                />
                {t(
                  "I’ve reviewed every line and recording, confirmed my email and approve this version.",
                )}
              </label>
              <small>
                {p.adminTest
                  ? t(
                      "Admin export. No payment or purchase event.",
                      "Admin-Export ohne Zahlung oder Kaufereignis.",
                    )
                  : p.local
                    ? t("Simulated payment. No card or real charges.")
                    : t("Checkout opens securely with Stripe.")}{" "}
                {finishing
                  ? t("First export included. No additional payment.", "Erster Export inklusive. Keine weitere Zahlung.")
                  : paid
                  ? t("This uses one included revision when the film changes.")
                  : !p.adminTest && t("One payment. No subscription.")}
              </small>
              <button
                className="btn"
                disabled={
                  !proof?.output ||
                  !due ||
                  !played ||
                  !p.email ||
                  !confirm ||
                  busy ||
                  status !== "Saved privately"
                }
                onClick={() => run(pay)}
              >
                {finishing
                  ? t("Export my film", "Film exportieren")
                  : paid
                  ? t("Export revision")
                  : (p.adminTest
                      ? t("Generate as admin · ", "Als Admin erstellen · ")
                      : t("Checkout · ")) + balance}
                <ArrowRight size={16} />
              </button>
              {!played && (
                <small>{t("Play your storyboard to continue.")}</small>
              )}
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
                  {t("Cancel pending checkout")}
                </button>
              )}
            </fieldset>
          </section>
        )}
        {step === "pay" && pending && (
          <section className="sheet stack centered">
            <div className="eyebrow">{t("Simulated checkout")}</div>
            <h2>{planName(o.name, locale)}</h2>
            <p>
              {balance} {(pending.currency ?? "usd").toUpperCase()} ·{" "}
              {t(
                "Once · No money will be taken.",
                "Einmalig · Es wird kein Geld abgebucht.",
              )}
            </p>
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
              {de
                ? balance + " im Testmodus bezahlen"
                : t("Pay ") + balance + t(" in test mode")}
            </button>
            <button className="plain" onClick={() => next("review")}>
              {t("Go back")}
            </button>
          </section>
        )}
        {step === "delivery" && (
          <section>
            <div className="eyebrow">{t("Your private screening")}</div>
            <h1>
              {!paid
                ? t("Confirming payment…")
                : finishing
                  ? t("Make the final cut yours.", "Dein Film, dein Feinschliff.")
                  : latestJob?.output
                  ? t("Ready to give.")
                  : t("Your film is in the works.")}
            </h1>
            {paid && (
              <p>
                {planName(o.name, locale)} ·{" "}
                {p.adminTest
                  ? t("Admin test", "Admin-Test")
                  : t("Paid", "Bezahlt")}{" "}
                {balance} {(paid.currency ?? "usd").toUpperCase()}
                {!!paid.funded && (
                  <>
                    {" "}
                    · {t("Family contributions", "Familienbeiträge")}{" "}
                    {money(paid.funded, paid.currency, locale)}
                  </>
                )}
              </p>
            )}
            {!paid && (
              <button
                className="plain"
                onClick={() =>
                  run(async () => {
                    await refresh();
                  })
                }
              >
                {t("Check payment confirmation")}
              </button>
            )}
            {finishing && (
              <div className="sheet stack">
                <p>{p.director || p.jobs.some(j => j.director) ? t(
                  "Payment confirmed. Open the storyboard to generate or review your full AI film. You can also export the original photo film.",
                  "Zahlung bestätigt. Im Storyboard kannst du deinen KI-Film erstellen oder prüfen. Du kannst auch den ursprünglichen Fotofilm exportieren.",
                ) : p.filmVoice || p.motionEnabled ? t(
                  "Payment confirmed. Open the storyboard to choose a narrator or animate individual photos. Review your changes before exporting. Your original cut is also ready to export.",
                  "Zahlung bestätigt. Im Storyboard kannst du eine Stimme wählen oder einzelne Fotos animieren. Prüfe die Änderungen vor dem Export. Du kannst auch deine ursprüngliche Fassung exportieren.",
                ) : t(
                  "Payment confirmed. AI tools are unavailable right now. You can export your approved film immediately or return later.",
                  "Zahlung bestätigt. Die KI-Funktionen sind gerade nicht verfügbar. Du kannst deinen freigegebenen Film sofort exportieren oder später zurückkommen.",
                )}</p>
                {(p.filmVoice || p.motionEnabled || p.director || p.jobs.some(j => j.director)) && (
                  <button className="btn" disabled={busy} onClick={() => {
                    if (p.filmVoice && !d.narration && !p.jobs.some(j => j.director)) fields({ narration: "female" });
                    next("board");
                  }}>{p.director || p.jobs.some(j => j.director)
                    ? t("Open AI film options", "KI-Filmoptionen öffnen")
                    : t("Choose motion & voice", "Animation und Stimme wählen")}</button>
                )}
                <button className="plain" disabled={busy || filming} onClick={() => run(async () => {
                  await flush();
                  await api("export-original");
                  await refresh();
                })}>{t("Export the version I approved at checkout", "Beim Kauf freigegebene Fassung exportieren")}</button>
              </div>
            )}
            {jobStatus(latestJob)}
            {latestJob && !latestJob.output && (
              <p>
                {p.adminTest
                  ? t(
                      "Return through the admin test link to check your export.",
                      "Öffne den Admin-Testlink erneut, um deinen Export zu prüfen.",
                    )
                  : t("You can close this page and return through My films.")}
              </p>
            )}
            {finals
              .filter((j) => !!j.output)
              .reverse()
              .map((j, n) => (
                <div className="workGrid" key={j.id}>
                  <article>
                    <h3>{n ? t("Earlier cut") : t("Your finished film")}</h3>
                    <Movie
                      language={d.language}
                      output={j.output!}
                      vtt={j.vtt}
                      burn={j.burn}
                    />
                    <div className="row">
                      <a className="btn" href={media(j.output!, true)} download>
                        {t("Download MP4")}
                      </a>
                      <a href={media(j.vtt!, true)} download>
                        {t("Captions")}
                      </a>
                      {j.vertical && (
                        <a href={media(j.vertical, true)} download>
                          {t("30s vertical cut")}
                        </a>
                      )}
                    </div>
                  </article>
                  {paid && o.gift && <Share {...{ j, p, run, refresh }} />}
                </div>
              ))}
            {paid && !finishing && (
              <button className="plain" onClick={() => next("board")}>
                {t("Open storyboard & messages ·")}{" "}
                {Math.max(0, o.revisions + 1 - finals.length)}{" "}
                {t("revisions left")}
              </button>
            )}
          </section>
        )}
        {step === "resume" && (
          <section className="sheet centered stack">
            <h2>{t("Find your film.")}</h2>
            {emailForm}
            <button className="plain" onClick={() => next("start")}>
              {t("Start with one photo")}
            </button>
          </section>
        )}
        {step === "board" && !p.email && (
          <details className="mt-8" id="save">
            <summary>{t("Save a recovery link for another device")}</summary>
            {emailForm}
          </details>
        )}
        <div className="bottomBar">
          <small>
            {t("Private until")} {date(p.expires, locale)} ·{" "}
            {p.local
              ? t("Local mode · Literal story adapter")
              : t("Private studio")}
          </small>
          {step === "start" && !p.adminTest && !first && (
            <button className="plain" onClick={() => next("resume")}>
              {t("Find a saved film")}
            </button>
          )}
          {destroy ? (
            <div className="row">
              <button className="plain" onClick={() => ask(false)}>
                {t("Keep film")}
              </button>
              <button
                className="btn small"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    clearTimeout(timer.current);
                    await writing.current?.catch(() => {});
                    await api("delete", { confirm: true });
                    dirty.current = false;
                    latest.current = saved.current;
                    location.replace(
                      href(p.adminTest ? "/studio?admin=1" : "/studio"),
                    );
                  })
                }
              >
                {t("Permanently delete film & links")}
              </button>
            </div>
          ) : (
            <button
              className="plain danger"
              disabled={busy}
              onClick={() => ask(true)}
            >
              <Trash2 size={15} />
              {paid ? t("Delete project") : t("Start over")}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
