import { headers } from "next/headers";
import { isLocale } from "./locales";
import { translator } from "./translations";
export async function serverLocale() {
  const locale = (await headers()).get("x-reel-locale");
  return translator(isLocale(locale) ? locale : "en-US");
}
