export const offers = {
  short: {
    name: "Short film",
    dollars: 39,
    min: 4,
    max: 8,
    from: 45,
    to: 60,
    notes: 1,
    height: 720,
    revisions: 0,
    gift: false,
    vertical: false,
  },
  family: {
    name: "Family documentary",
    dollars: 69,
    min: 8,
    max: 15,
    from: 90,
    to: 150,
    notes: 5,
    height: 1080,
    revisions: 1,
    gift: true,
    vertical: false,
  },
  extended: {
    name: "Extended edition",
    dollars: 99,
    min: 15,
    max: 30,
    from: 180,
    to: 300,
    notes: 10,
    height: 1080,
    revisions: 2,
    gift: true,
    vertical: true,
  },
} as const;
export type Tier = keyof typeof offers;
export const enabled: Tier[] = [
  "family",
  ...(process.env.NEXT_PUBLIC_SHORT === "1" ? ["short" as const] : []),
  ...(process.env.NEXT_PUBLIC_EXTENDED === "1" ? ["extended" as const] : []),
];
export const main = offers.family;
export const price = (tier: Tier = "family") => "$" + offers[tier].dollars;
export const brand = process.env.NEXT_PUBLIC_BRAND || "Sunday Reel";
export const origin = (
  process.env.NEXT_PUBLIC_ORIGIN || "http://127.0.0.1:3210"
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
export const claims = {
  language: "US English",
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
export const campaigns = ["long-way", "one-organizer", "party"];
export const analyticsEvents = [
  "public_visit",
  "sample_play",
  "start",
  "first_upload",
  "preview_ready",
  "preview_played",
  "chapter_approved",
  "checkout",
  "payment",
  "delivery",
  "first_playback",
  "refund",
  "technical_failure",
];
