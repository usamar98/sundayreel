"use client";
import {
  availableMarkets,
  price,
  quote,
  type Market,
  type Tier,
} from "@/lib/catalog";
import { useLocale } from "./locale";

export function Billing({
  tier,
  market = "US",
  disabled = false,
  onChange,
}: {
  tier: Tier;
  market?: Market;
  disabled?: boolean;
  onChange: (market: Market) => void;
}) {
  const { locale, t } = useLocale();
  const regions = availableMarkets(tier);
  if (regions.length < 2 && regions.includes(market)) return null;
  const names = new Intl.DisplayNames([locale], { type: "region" });
  return (
    <label>
      {t("Billing region and currency", "Rechnungsland und Währung")}
      <select
        value={market}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as Market)}
      >
        {!regions.includes(market)&&<option value={market} disabled>{t("Choose an available billing region", "Wähle ein verfügbares Rechnungsland")}</option>}
        {regions.map((value) => (
          <option value={value} key={value}>
            {names.of(value)} · {price(tier, value, locale)}{" "}
            {quote({ tier, market: value }).currency.toUpperCase()}
          </option>
        ))}
      </select>
    </label>
  );
}
