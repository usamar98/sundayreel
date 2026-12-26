"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Check, Globe2, ChevronDown, Film } from "lucide-react";
import { useLocale } from "../locale";
import {
  price,
  enabled,
  offers,
  planName,
  quote,
  availableMarkets,
  defaultMarket,
  type Market,
  type Tier,
} from "@/lib/catalog";
import { useStory } from "./story-choice";
import { measure } from "@/lib/client";
import "./editions.css";

const frames = {
  short: ["first-pancake-1", "first-pancake-2", "first-pancake-3"],
  family: ["strip-1", "strip-3", "strip-5", "strip-8"],
  extended: [
    "kitchen-dance-1",
    "strip-4",
    "strip-2",
    "strip-7",
    "kitchen-dance-3",
  ],
};

function Reel({ tier }: { tier: Tier }) {
  return (
    <span className="lengthReel" aria-hidden="true">
      {frames[tier].map((src) => (
        <img
          key={src}
          src={
            (src.startsWith("strip") ? "/stills/" : "/films/") + src + ".webp"
          }
          alt=""
          loading="lazy"
          width={156}
          height={140}
        />
      ))}
    </span>
  );
}

export function Plans({
  home = false,
  sixty = false,
  guided = false,
}: {
  home?: boolean;
  sixty?: boolean;
  guided?: boolean;
}) {
  const { locale, t, de, href } = useLocale();
  const guideFragment = guided ? "#guide" : "";
  const chosen = useStory();
  const [ready, mounted] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const [market, setMarket] = useState<Market>(defaultMarket(locale));
  const [choice, pick] = useState<Tier>("family");
  // A visitor may have used the native controls while the scripts loaded.
  // Read their selection once before painting the interactive prices.
  useLayoutEffect(() => {
    if (!form.current) return;
    mounted(true);
    const values = new FormData(form.current);
    const region = values.get("market") as Market;
    const edition = values.get("edition") as Tier;
    if (enabled.includes(edition)) pick(edition);
    if (availableMarkets(edition).includes(region)) setMarket(region);
  }, []);
  const choices = enabled.filter((k) => availableMarkets(k).includes(market));
  const tier = choices.includes(choice) ? choice : "family";
  const o = offers[tier];
  const places = availableMarkets("family");
  const names = new Intl.DisplayNames([locale], { type: "region" });
  const basePrice = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
    currencyDisplay: "code",
    maximumFractionDigits: 0,
  });
  const features = [
    o.height + "p MP4 " + t("with captions", "mit Untertiteln"),
    o.gift && t("Private gift link", "Privater Geschenklink"),
    o.qr && t("Printable QR gift card", "QR-Karte zum Ausdrucken"),
    o.book && t("Interactive memory book", "Interaktives Erinnerungsbuch"),
    o.offline && t("Offline book download", "Buch zum Herunterladen"),
    o.replies && t("Private replies", "Persönliche Antworten"),
    o.timeline && t("Family timeline", "Familienchronik"),
    o.vertical && t("30-second vertical cut", "30 Sekunden im Hochformat"),
    o.restorations > 0 &&
      o.restorations + " " + t("photo restorations", "Fotorestaurierungen"),
    o.revisions > 0 &&
      o.revisions +
        " " +
        (o.revisions === 1
          ? t("revised export", "überarbeitete Fassung")
          : t("revised exports", "überarbeitete Fassungen")),
    o.contributions + " " + t("family contributions", "Familienbeiträge"),
  ].filter(Boolean);
  const Heading = home ? "h2" : "h1";
  return (
    <form
      ref={form}
      className="editions"
      id="prices"
      aria-labelledby="editions-title"
      action={href("/studio" + guideFragment)}
      method="get"
      onSubmit={() => measure("edition_start")}
    >
      <div className="editionHead">
        <div>
          <div className="eyebrow">
            <Film size={16} /> {t("Film editions", "Filmfassungen")}
          </div>
          <Heading id="editions-title">
            {t("pay once.", "Einmal zahlen.")}{" "}
            <em>{t("no subscription", "Kein Abo.")}</em>
          </Heading>
          <p>
            {t(
              "Preview 15 seconds with your photo and words for free. No card or signup needed.",
              "Teste 15 Sekunden mit deinem Foto und deinen Worten kostenlos. Ohne Kreditkarte oder Anmeldung.",
            )}
          </p>
        </div>
        {places.length > 1 && (
          <label className="editionMarket">
            <Globe2 size={16} />
            {names.of(market)} ·{" "}
            {quote({ tier, market }).currency.toUpperCase()}{" "}
            <ChevronDown size={15} />
            <select
              name="market"
              aria-label={t(
                "Billing region and currency",
                "Rechnungsland und Währung",
              )}
              value={market}
              onChange={(e) => setMarket(e.target.value as Market)}
            >
              {places.map((m) => (
                <option key={m} value={m}>
                  {names.of(m)} ·{" "}
                  {quote({ tier: "family", market: m }).currency.toUpperCase()}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <fieldset className="lengths" data-count={choices.length}>
        <legend className="sr-only">
          {t("Choose your film length", "Wähle die Filmlänge")}
        </legend>
        {choices.map((k) => {
          const v = offers[k];
          const minutes = v.to % 60 === 0;
          const amount = minutes ? v.to / 60 : v.to;
          const unit = minutes ? t("min", "Min.") : t("sec", "Sek.");
          return (
            <div className="editionChoice" key={k} data-picked={k === tier}>
              <label className="editionLabel">
                <input
                  type="radio"
                  className="sr-only"
                  name="edition"
                  value={k}
                  checked={k === tier}
                  onChange={() => pick(k)}
                />
                <span className="editionTitle">
                  <span className="pickDot">
                    <Check size={14} strokeWidth={3} />
                  </span>
                  {planName(v.name, locale)}
                  {choices.length > 1 && k === "family" && (
                    <span className="editorsPick">
                      {t("Recommended", "Empfohlen")}
                    </span>
                  )}
                </span>
                <Reel tier={k} />
                <span className="editionFigures">
                  <strong>
                    {amount} <small>{unit}</small>
                  </strong>
                  <span className="editionCost">
                    <b>{price(k, market, locale)}</b>
                    {market !== "US" && (
                      <small>
                        {t("Base", "Basis")} {basePrice.format(v.dollars)}
                      </small>
                    )}
                  </span>
                </span>
                <span className="editionLimits">
                  {v.min}–{v.max} {t("photos", "Fotos")} · {v.notes}{" "}
                  {v.notes === 1
                    ? t("voice note", "Sprachnachricht")
                    : t("voice notes", "Sprachnachrichten")}
                </span>
                <span className="editionBenefit">
                  {v.offline
                    ? t(
                        "Memory book to keep offline, family timeline and vertical film cut",
                        "Buch zum Herunterladen, Familienchronik und Hochformatfilm",
                      )
                    : v.book
                      ? t(
                          "Interactive book, QR gift card and private replies",
                          "Interaktives Buch, QR-Geschenkkarte und private Antworten",
                        )
                      : t(
                          "1080p download and a private link to open your gift",
                          "1080p-Download und privater Link zum Geschenk",
                        )}
                </span>
              </label>
              {ready && (
                <a
                  className="editionStart"
                  href={href(
                    "/studio?" +
                      new URLSearchParams({
                        market,
                        edition: k,
                        ...(chosen
                          ? { occasion: chosen.occasion, template: chosen.slug }
                          : sixty
                            ? { occasion: "sixty" }
                            : {}),
                      }) +
                      guideFragment,
                  )}
                  onClick={() => measure("edition_start")}
                >
                  {de
                    ? `Film starten · ${amount} ${unit}`
                    : `Start a ${amount}-${minutes ? "minute" : "second"} film`}{" "}
                  <ArrowRight size={16} />
                </a>
              )}
            </div>
          );
        })}
      </fieldset>
      <div className="editionDetails">
        <div aria-live="polite">
          <h3>
            {de
              ? "Im Paket „" + planName(o.name, locale) + "“ enthalten"
              : "Included in your " + o.name.toLowerCase()}
          </h3>
          <ul>
            {features.map((item) => (
              <li key={String(item)}>
                <Check size={16} />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="editionAction">
          {chosen ? (
            <>
              <input type="hidden" name="occasion" value={chosen.occasion} />
              <input type="hidden" name="template" value={chosen.slug} />
            </>
          ) : (
            sixty && <input type="hidden" name="occasion" value="sixty" />
          )}
          <button type="submit" className="btn">
            {t("Preview my film free")}
            <ArrowRight size={19} />
          </button>
          <small>
            {t(
              "Review the storyboard before you pay.",
              "Prüfe vor dem Kauf das Storyboard.",
            )}
          </small>
        </div>
      </div>
      {home && (
        <a
          className="inlineLink"
          href={href(chosen ? "/pricing?story=" + chosen.slug : "/pricing")}
        >
          {t("Pricing and revisions", "Preise und Änderungen")} ↗
        </a>
      )}
    </form>
  );
}
