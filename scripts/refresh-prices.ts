// Run explicitly before a release. Customer requests and builds never depend
// on the availability of the ECB feed, and prices are reviewable in git.
import { writeFile } from "node:fs/promises";
import current from "../lib/price-rates.json";

const url = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml";

export function readRates(xml: string) {
  const dates = [
    ...xml.matchAll(/<Cube\s+time=['"](\d{4}-\d\d-\d\d)['"]\s*>/g),
  ];
  const date = dates[0]?.[1];
  if (
    dates.length !== 1 ||
    !date ||
    date < current.date ||
    date > new Date().toISOString().slice(0, 10) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    throw Error("Invalid or older ECB date. Keeping the published rates.");

  function units(code: "USD" | "CAD") {
    const rows = [
      ...xml.matchAll(
        /<Cube\s+currency=['"]([A-Z]{3})['"]\s+rate=['"](\d+(?:\.\d{1,4})?)['"]\s*\/>/g,
      ),
    ].filter((row) => row[1] === code);
    const value = Math.round(Number(rows[0]?.[2]) * 10_000);
    if (rows.length !== 1 || !Number.isSafeInteger(value) || value <= 0)
      throw Error("Invalid ECB rate for " + code);
    return value;
  }
  return {
    date,
    per10000EUR: { usd: units("USD"), cad: units("CAD"), eur: 10_000 },
  };
}

async function refresh() {
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw Error("ECB feed returned " + response.status);
  const next = readRates(await response.text());
  console.log("ECB reference amounts per EUR 10,000", next);
  if (JSON.stringify(next) === JSON.stringify(current)) return;
  if (process.argv.includes("--check")) {
    console.log("A different snapshot is available. No files changed.");
    return;
  }
  await writeFile("lib/price-rates.json", JSON.stringify(next, null, 2) + "\n");
  console.log(
    "Review the snapshot, run the pricing tests and publish together.",
  );
}

if (require.main === module) {
  refresh().catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}
