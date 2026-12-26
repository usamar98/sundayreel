"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Cake,
  Camera,
  Gift,
  Heart,
  HeartHandshake,
  PawPrint,
  PartyPopper,
  Sun,
  Flower2,
  House,
  Users,
  LockKeyhole,
  type LucideIcon,
} from "lucide-react";
import { useLocale } from "../locale";
import { StoryCard, StoryPreview } from "../story-preview";
import { occasions, type Occasion } from "@/lib/catalog";
import { films, storyData, type Story } from "@/lib/films";
import type { Draft } from "@/lib/timeline";
import "./opening-guide.css";

const reasons: [Occasion, LucideIcon][] = [
  ["birthday", Cake],
  ["sixty", Gift],
  ["anniversary", Heart],
  ["wedding", HeartHandshake],
  ["family", House],
  ["retirement", Sun],
  ["friendship", PartyPopper],
  ["memorial", Flower2],
  ["pet", PawPrint],
];

function suggestions(draft: Draft) {
  const score = (f: Story) => {
    if (f.slug === draft.template) return 20;
    const sameRecipient = f.recipient.some(
      (name) => name.toLowerCase() === draft.name.trim().toLowerCase(),
    );
    const birthday =
      ["sixty", "birthday"].includes(f.occasion) &&
      ["sixty", "birthday"].includes(draft.occasion);
    return (
      (sameRecipient ? 4 : 0) +
      (f.occasion === draft.occasion ? 6 : birthday ? 3 : 0)
    );
  };
  return [...films].sort((a, b) => score(b) - score(a));
}

export function OpeningGuide({
  draft,
  page,
  move,
  change,
  photo,
  photoControls,
  memoryControls,
  edition,
  allowed,
  busy,
}: {
  draft: Draft;
  page: number;
  move: (n: number) => void;
  change: (v: Partial<Draft>) => void;
  photo?: string;
  photoControls: ReactNode;
  memoryControls: ReactNode;
  edition: ReactNode;
  allowed: boolean;
  busy: boolean;
}) {
  const { t, de } = useLocale();
  const groupedName =
    draft.name === "Our family" || draft.name === "Unsere Familie";
  const title = useRef<HTMLHeadingElement>(null);
  const [screening, play] = useState<Story>();
  const [more, show] = useState(false);
  const [group, setGroup] = useState<"gift" | "family" | null>(
    groupedName ? "family" : draft.name ? "gift" : null,
  );
  const names = [
    t("Mom", "Mama"),
    t("Dad", "Papa"),
    t("Grandma", "Oma"),
    t("Grandpa", "Opa"),
    t("Mom and Dad", "Mama und Papa"),
    t("Grandma & Grandpa", "Oma und Opa"),
    t("My love", "Mein Schatz"),
    t("My daughter", "Meine Tochter"),
    t("My son", "Mein Sohn"),
    t("My best friend", "Meine beste Freundin"),
  ];
  const family = t("Our family", "Unsere Familie");
  const active = films.find((f) => f.slug === draft.template);
  const ordered = suggestions(draft);
  const [heading, help] = [
    [
      t("Who’s this film for?", "Für wen ist der Film?"),
      t(
        "Use the name you’d like them to see on screen.",
        "Schreib den Namen so, wie er im Film stehen soll.",
      ),
    ],
    [
      t("What’s the occasion?", "Was ist der Anlass?"),
      t(
        "Choose the moment you want to remember.",
        "Wähle den Moment, an den ihr euch erinnern möchtet.",
      ),
    ],
    [
      t("How does your story begin?", "Wie beginnt eure Geschichte?"),
      t(
        "Play a sample or choose a starting question. Your photos and words will make it yours.",
        "Schau dir einen Film an oder wähle eine Einstiegsfrage. Erzähl mit deinen eigenen Fotos und Worten.",
      ),
    ],
    [
      t("Pick a photo you love.", "Wähle ein Lieblingsfoto."),
      t(
        "A candid moment is perfect. You can adjust the crop after your preview.",
        "Ein Schnappschuss genügt. Den Ausschnitt kannst du nach der Vorschau anpassen.",
      ),
    ],
    [
      t("Tell us what we can’t see.", "Was sieht man auf dem Foto nicht?"),
      t(
        "Write a line or record a voice note. Your first 15 seconds are free.",
        "Schreib einen Satz oder nimm eine Sprachnachricht auf. Die ersten 15 Sekunden sind kostenlos.",
      ),
    ],
  ][page - 1];
  function pickTemplate(f?: Story) {
    play(undefined);
    change({ template: f?.slug });
    move(4);
  }
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [page]);
  const next = (disabled = false) => (
    <button
      type="button"
      className="btn guideNext"
      disabled={disabled}
      onClick={() => move(page + 1)}
    >
      {t("Continue", "Weiter")} <ArrowRight size={18} />
    </button>
  );
  return (
    <section className={"openingGuide guidePage" + page}>
      <div className="guideNavigation">
        {page > 1 ? (
          <button
            type="button"
            className="icon"
            disabled={busy}
            aria-label={t("Back", "Zurück")}
            onClick={() => move(page - 1)}
          >
            <ArrowLeft size={20} />
          </button>
        ) : (
          <Gift size={20} aria-hidden />
        )}
        <span>
          {t("Step", "Schritt")} {page} {t("of", "von")} 5
        </span>
        <button type="button" disabled={busy} onClick={() => move(0)}>
          {t("All fields", "Alle Felder")}
        </button>
      </div>
      <progress
        value={page}
        max={5}
        aria-label={t("Progress", "Fortschritt")}
      />
      <h1 ref={title} tabIndex={-1}>
        {heading}
      </h1>
      <p className="guideHelp">{help}</p>
      <fieldset disabled={busy} className="questionsBody">
        {page === 1 && (
          <>
            <div className="guideFor">
              <button
                type="button"
                aria-pressed={group === "gift"}
                onClick={() => {
                  setGroup("gift");
                  if (group === "family" && groupedName) change({ name: "" });
                }}
              >
                <Gift />
                {t("For someone special", "Für einen lieben Menschen")}
              </button>
              <button
                type="button"
                aria-pressed={group === "family"}
                onClick={() => {
                  setGroup("family");
                  if (!draft.name.trim() || names.includes(draft.name))
                    change({ name: family, occasion: "family" });
                }}
              >
                <Users />
                {t("For our family", "Für unsere Familie")}
              </button>
            </div>
            {group === "gift" && (
              <div className="recipientChoices">
                {names.map((name) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={draft.name === name}
                    onClick={() => change({ name })}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
            <label className="recipientField">
              {t("Who is the film for?")}
              <input
                placeholder={t("Dad, Mom, or a name")}
                maxLength={48}
                value={draft.name}
                onChange={(e) => change({ name: e.target.value })}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    draft.name.trim() &&
                    !e.nativeEvent.isComposing
                  )
                    move(2);
                }}
              />
            </label>
            {next(!draft.name.trim())}
          </>
        )}
        {page === 2 && (
          <div className="guideOccasions">
            {reasons.map(([occasion, Icon]) => (
              <button
                key={occasion}
                type="button"
                onClick={() => {
                  change({ occasion });
                  move(3);
                }}
              >
                <Icon size={26} />
                {t(occasions[occasion])}
              </button>
            ))}
          </div>
        )}
        {page === 3 && (
          <>
            <div className="plotActions">
              <button
                type="button"
                className="plain"
                onClick={() => pickTemplate()}
              >
                <Camera size={17} />
                {t("Start without a template", "Ohne Vorlage starten")}
              </button>
              {active && (
                <button
                  className="btn small"
                  type="button"
                  onClick={() => pickTemplate(active)}
                >
                  {t("Keep", "Behalten")} · {storyData(active, de).title}{" "}
                  <ArrowRight size={16} />
                </button>
              )}
            </div>
            <div className="guideStories">
              {ordered.slice(0, more ? ordered.length : 6).map((f) => (
                <StoryCard
                  key={f.slug}
                  film={f}
                  onPlay={() => play(f)}
                  onPick={() => pickTemplate(f)}
                />
              ))}
            </div>
            <button
              type="button"
              className="plain"
              aria-expanded={more}
              onClick={() => show(!more)}
            >
              {more
                ? t("Fewer stories", "Weniger Geschichten")
                : t("See all stories", "Alle Geschichten zeigen")}
            </button>
          </>
        )}
        {page === 4 && (
          <div className="stack sheet">
            {photo && (
              <img className="guidePhoto" src={photo} alt={t("Your opening")} />
            )}
            {photoControls}
            {next(!photo || !allowed)}
          </div>
        )}
        {page === 5 && (
          <div className="stack sheet">
            <div className="guideSummary">
              {photo && <img src={photo} alt={t("Your opening")} />}
              <div>
                <strong>{draft.name}</strong>
                <small>{t(occasions[draft.occasion])}</small>
              </div>
              <button type="button" className="plain" onClick={() => move(4)}>
                {t("Change photo")}
              </button>
            </div>
            {memoryControls}
          </div>
        )}
      </fieldset>
      {page === 1 && (
        <div className="guidePrivacy">
          <LockKeyhole size={14} />
          {t(
            "Private draft · No account or card needed",
            "Privater Entwurf · Ohne Konto oder Karte",
          )}
        </div>
      )}
      {edition}
      {screening && (
        <StoryPreview
          film={screening}
          onDismiss={() => play(undefined)}
          onPick={() => pickTemplate(screening)}
        />
      )}
    </section>
  );
}
