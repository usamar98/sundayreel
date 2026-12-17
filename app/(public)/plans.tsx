"use client";
import { useState } from "react";
import { Check, Globe2, ChevronDown, Film } from "lucide-react";
import { Start } from "../ui";
import { useLocale } from "../locale";
import {
  price,
  enabled,
  offers,
  planName,
  quote,
  clock,
  availableMarkets,
  defaultMarket,
  type Market,
  type Tier,
} from "@/lib/catalog";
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
}: {
  home?: boolean;
  sixty?: boolean;
}) {
  const { locale, t, de, href } = useLocale();
  const [market, setMarket] = useState<Market>(defaultMarket(locale));
  const [choice, pick] = useState<Tier>("family");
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
  const path =
    "/studio?edition=" +
    tier +
    (places.length > 1 ? "&market=" + market : "") +
    (sixty ? "&occasion=sixty" : "");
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
    <section className="editions" id="prices" aria-labelledby="editions-title">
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
              "Preview the first 15 seconds free. No card or signup needed.",
              "Die ersten 15 Sekunden sind kostenlos. Ohne Kreditkarte oder Anmeldung.",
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
          return (
            <label className="editionChoice" key={k} data-picked={k === tier}>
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
                  {tier === k && <Check size={14} strokeWidth={3} />}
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
                  {clock(v.from).replace(/^0/, "")}
                  {v.to !== v.from
                    ? "–" + clock(v.to).replace(/^0/, "")
                    : ""}{" "}
                  <small>min</small>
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
            </label>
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
          <Start path={path} />
          <small>
            {t(
              "Pay after you review the film.",
              "Erst nach der Vorschau bezahlen.",
            )}
          </small>
        </div>
      </div>
      {home && (
        <a className="inlineLink" href={href("/pricing")}>
          {t("Pricing and revisions", "Preise und Änderungen")} ↗
        </a>
      )}
    </section>
  );
}
