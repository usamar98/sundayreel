import type { Terms } from "./pricing";
export * from "./pricing";
export const brand = process.env.NEXT_PUBLIC_BRAND || "Sunday Reel";
export const origin = (
  process.env.NEXT_PUBLIC_ORIGIN ||
  (process.env.VERCEL &&
  (process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL)
    ? "https://" +
      (process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL)
    : "http://127.0.0.1:3210")
).replace(/\/+$/, "");
export const support = process.env.NEXT_PUBLIC_SUPPORT || "";
export const limits = {
  guestDays: 7,
  savedDays: 30,
  paidDays: 90,
  maxBytes: 20 * 1024 * 1024,
  opening: 15,
  maxAudio: 60,
  maxAssets: 65,
  freeRenders: 12,
  linkSeconds: 120,
};
// Leave room for family submissions alongside a full-length edition.
// Only a recipient grant may use the additional reply slots.
export function assetCapacity(terms: Terms, reply = false) {
  const room = terms.max + terms.notes + terms.contributions;
  return Math.max(limits.maxAssets, room) + (reply && terms.replies ? 3 : 0);
}
export const claims = {
  language: "English and German",
  format: "H.264 MP4",
  voice: "Your own voice or captions only",
  privacy: "Private by default",
  currency: "usd",
  opening: limits.opening,
};
export const occasions = {
  sixty: "60th birthday",
  birthday: "Birthday",
  anniversary: "Anniversary",
  retirement: "Retirement",
  family: "Family story",
  wedding: "Wedding",
  memorial: "In memory",
  friendship: "Friendship",
  pet: "Pet tribute",
};
export type Occasion = keyof typeof occasions;
export const sampleLines = [
  "Dad always took the long way home after practice.",
  "Years later, I asked him why.",
  "“That’s when you’d tell me about your day.”",
];
export const sampleTitle = "The Long Way Home";
export const samplePath = "/examples/the-long-way-home";
export const question =
  "What happened just before or after this photo that nobody else would know?";
export const clock = (seconds: number) =>
  [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
export { campaigns, analyticsEvents } from "./measurement";
