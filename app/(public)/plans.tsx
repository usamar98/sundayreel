"use client";
import { useState } from "react";
import { Start } from "../ui";
import { Billing } from "../billing";
import { useLocale } from "../locale";
import {
  main,
  price,
  claims,
  enabled,
  offers,
  proposedPricing,
  planName,
  quote,
  availableMarkets,
  type Market,
} from "@/lib/catalog";

export function Plans() {
  const [market, setMarket] = useState<Market>("US");
  const { locale, t, de } = useLocale();
  const q = quote({ tier: "family", market });
  const cost = price("family", market, locale) + " " + q.currency.toUpperCase();
  return (
    <>
      <p className="intro">
        {de ? (
          <>
            {proposedPricing ? "Das Paket Family" : "Die Familiendokumentation"}{" "}
            kostet einmalig {cost}. Kein Abo. Probiere die ersten{" "}
            {claims.opening} Sekunden mit einem Foto und einer Erinnerung
            kostenlos aus. Du brauchst weder eine Kreditkarte noch ein Konto.
          </>
        ) : (
          <>
            The {main.name.toLowerCase()} is {cost}, paid once. There’s no
            subscription. Your first {claims.opening} seconds with one photo and
            one memory are free. No card or signup required.
          </>
        )}
      </p>
      {proposedPricing && (
        <div className="mt-4">
          <Billing tier="family" market={market} onChange={setMarket} />
          <small>
            {t(
              "Package preview for testing. No real charges.",
              "Paketvorschau zum Testen. Es wird kein Geld abgebucht.",
            )}
          </small>
        </div>
      )}
      <div className="offerList">
        {enabled
          .filter((k) => availableMarkets(k).includes(market))
          .map((k) => {
            const o = offers[k];
            return (
              <article className="sheet stack" key={k}>
                <h3>
                  {planName(o.name, locale)}
                  {proposedPricing && k === "family" && (
                    <small> · {t("Recommended", "Empfohlen")}</small>
                  )}
                </h3>
                <strong className="price">{price(k, market, locale)}</strong>
                <p>
                  {o.min}–{o.max} {t("photos", "Fotos")} ·{" "}
                  {o.from === o.to ? o.to : o.from + "–" + o.to}{" "}
                  {t("seconds", "Sekunden")} · {t("Up to", "Bis zu")} {o.notes}{" "}
                  {o.notes === 1
                    ? t("voice note", "Sprachnachricht")
                    : t("voice notes", "Sprachnachrichten")}
                </p>
                <p>
                  {o.height}p {claims.format}{" "}
                  {t(
                    "download with captions.",
                    "zum Herunterladen mit Untertiteln.",
                  )}{" "}
                  {o.gift &&
                    o.qr &&
                    t(
                      "Private reveal and printable QR gift card. ",
                      "Private Übergabe und QR-Geschenkkarte zum Ausdrucken. ",
                    )}
                  {o.gift &&
                    !o.qr &&
                    t("Private gift link. ", "Privater Geschenklink. ")}
                  {o.vertical &&
                    t(
                      "A vertical 30-second cut. ",
                      "30 Sekunden im Hochformat. ",
                    )}
                  {o.revisions}{" "}
                  {o.revisions === 1
                    ? t("revised export.", "überarbeitete Fassung.")
                    : t("revised exports.", "überarbeitete Fassungen.")}
                </p>
                {(proposedPricing || o.book) && (
                  <p>
                    {t("Family contributions", "Familienbeiträge")} ·{" "}
                    {t("Up to", "Bis zu")} {o.contributions}
                    {o.book && t(" · Interactive book", " · Interaktives Buch")}
                    {o.offline &&
                      t(
                        " · Offline book download",
                        " · Offline-Buch zum Herunterladen",
                      )}
                    {o.timeline &&
                      t(" · Family timeline", " · Familienchronik")}
                    {o.replies &&
                      t(" · Private replies", " · Persönliche Antworten")}
                    {!!o.restorations && (
                      <>
                        {" "}
                        · {o.restorations}{" "}
                        {t("photo restorations", "Fotorestaurierungen")}
                      </>
                    )}
                  </p>
                )}
                <Start
                  path={
                    "/studio?edition=" +
                    k +
                    (proposedPricing ? "&market=" + market : "")
                  }
                />
              </article>
            );
          })}
      </div>
    </>
  );
}
