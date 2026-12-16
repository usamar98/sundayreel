"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { money, type Currency } from "@/lib/catalog";
import { useLocale } from "./locale";
import type { Tools } from "./studio/board";
import type { fundingView } from "@/lib/funding";

export type RoomFunding = ReturnType<typeof fundingView>;
function Status({ value }: { value: string }) {
  const { t } = useLocale();
  return (
    <span>
      {value === "pending"
        ? t("Pending", "Ausstehend")
        : value === "cleared"
          ? t("Confirmed", "Bestätigt")
          : value === "refunded"
            ? t("Refunded", "Erstattet")
            : t("Cancelled", "Storniert")}
    </span>
  );
}

export function GuestFunding({ initial }: { initial: RoomFunding }) {
  const { t, locale } = useLocale();
  const [summary, show] = useState(initial),
    [entry, write] = useState(""),
    [busy, set] = useState(false),
    [error, fail] = useState("");
  const { currency, available, mine, closed } = summary;
  const amount = Math.round(Number(entry.replace(",", ".")) * 100);
  const valid =
    /^\d+([.,]\d{1,2})?$/.test(entry) && amount >= 100 && amount <= available;
  async function action(choice: string) {
    set(true);
    fail("");
    try {
      show(await api<RoomFunding>("fund", { scope: "invite", choice, amount }));
    } catch (e) {
      fail((e as Error).message);
    } finally {
      set(false);
    }
  }
  return (
    <details className="sheet">
      <summary>
        {t(
          "Contribute to this gift · Test mode",
          "Beim Geschenk mitmachen · Testmodus",
        )}
      </summary>
      <div className="stack">
        <small>
          {t(
            "Optional test payment. No money will be collected. Your message can be sent separately.",
            "Freiwillige Testzahlung. Es wird kein Geld abgebucht. Deine Nachricht kannst du unabhängig davon senden.",
          )}
        </small>
        {mine && (
          <p>
            {money(mine.amount, currency, locale)} ·{" "}
            <Status value={mine.state} />
          </p>
        )}
        {closed ? (
          <small>
            {t(
              "The organizer has started checkout.",
              "Die Bestellung wurde gestartet.",
            )}
          </small>
        ) : mine?.state === "pending" ? (
          <>
            <small>
              {t(
                "Reserved for 15 minutes. Confirm now to reduce the organizer’s balance.",
                "Für 15 Minuten reserviert. Mit deiner Bestätigung sinkt der offene Betrag.",
              )}
            </small>
            <div className="row">
              <button
                className="btn small"
                disabled={busy}
                onClick={() => action("confirm")}
              >
                {t("Confirm test contribution", "Testbeitrag bestätigen")}
              </button>
              <button
                className="plain"
                disabled={busy}
                onClick={() => action("cancel")}
              >
                {t("Cancel contribution", "Beitrag stornieren")}
              </button>
            </div>
          </>
        ) : mine?.state === "cleared" ? (
          <>
            <small>
              {t(
                "You can request a test refund here until checkout begins.",
                "Bis zur Bestellung kannst du dir deinen Testbeitrag hier erstatten lassen.",
              )}
            </small>
            <button
              className="plain"
              disabled={busy}
              onClick={() => action("refund")}
            >
              {t("Refund test contribution", "Testbeitrag erstatten")}
            </button>
          </>
        ) : !mine && available >= 100 ? (
          <>
            <label>
              {t("Amount", "Betrag")} ({currency.toUpperCase()})
              <input
                inputMode="decimal"
                maxLength={10}
                value={entry}
                onChange={(e) => write(e.target.value)}
              />
            </label>
            <small>
              {money(100, currency, locale)} –{" "}
              {money(available, currency, locale)}
            </small>
            <button
              className="btn small"
              disabled={!valid || busy}
              onClick={() => action("reserve")}
            >
              {t("Reserve test contribution", "Testbeitrag reservieren")}
            </button>
          </>
        ) : !mine ? (
          <small>
            {t(
              "There is no remaining balance to contribute toward.",
              "Der offene Betrag ist bereits gedeckt.",
            )}
          </small>
        ) : null}
        {error && <p role="alert">{error}</p>}
      </div>
    </details>
  );
}

export function OwnerFunding({
  p,
  run,
  refresh,
}: Pick<Tools, "p" | "run" | "refresh">) {
  const { t, locale } = useLocale();
  const locked = p.orders.some(
    (o) => o.status === "pending" || o.status === "paid",
  );
  if (!p.funds?.length) return null;
  return (
    <details>
      <summary>
        {t("Gift contributions · Test mode", "Geschenkbeiträge · Testmodus")}
      </summary>
      <small>
        {t(
          "Confirmed contributions reduce your balance. Unconfirmed reservations are cancelled at checkout. A full test refund reverses all confirmed contributions.",
          "Bestätigte Beiträge senken deinen offenen Betrag. Beim Bezahlen verfallen offene Reservierungen. Eine vollständige Tester­stattung umfasst auch die bestätigten Beiträge.",
        )}
      </small>
      {p.funds.map((f) => (
        <div className="row" key={f.id}>
          <strong>{money(f.amount, f.currency as Currency, locale)}</strong> ·{" "}
          <Status value={f.state} />
          {!locked &&
            p.fundingEnabled &&
            ["pending", "cleared"].includes(f.state) && (
              <button
                className="plain"
                onClick={() =>
                  run(async () => {
                    await api("fund", {
                      id: f.id,
                      choice: f.state === "pending" ? "cancel" : "refund",
                    });
                    await refresh();
                  })
                }
              >
                {f.state === "pending"
                  ? t("Cancel reservation", "Reservierung stornieren")
                  : t("Refund", "Erstatten")}
              </button>
            )}
        </div>
      ))}
    </details>
  );
}
