// Historical event keys remain stable for the existing funnel. Platform names
// are defined here only. Financial and delivery events never come from a page.
// These public interactions stay in first-party reports only.
export const landingEvents = {
  story_selected: "StorySelected",
  scene_play: "PhotoDemoPlayed",
  album_demo: "AlbumDemoOpened",
  album_turn: "AlbumDemoTurned",
  reveal_demo: "GiftDemoOpened",
  landing_start: "HomepageStart",
  edition_start: "EditionSelected",
  sticky_start: "MobileStart",
} as const;
export const names = {
  ...landingEvents,
  public_visit: "PageView",
  view_content: "ViewContent",
  sample_play: "ExamplePlayed",
  sample_complete: "ExampleCompleted",
  book_open: "MemoryBookOpened",
  book_turn: "MemoryBookPageTurned",
  start: "StartFilm",
  first_upload: "FirstPhotoUploaded",
  photo_uploaded: "PhotoUploaded",
  memory_added: "MemoryAdded",
  preview_ready: "PreviewGenerated",
  preview_played: "PreviewPlayed",
  chapter_approved: "ChapterApproved",
  storyboard_completed: "StoryboardCompleted",
  family_invite: "FamilyInviteCreated",
  checkout: "InitiateCheckout",
  payment: "Purchase",
  delivery: "FilmDelivered",
  gift_opened: "GiftOpened",
  first_playback: "FirstGiftPlayback",
  recipient_reply: "RecipientReplyCreated",
  refund: "Refund",
  technical_failure: "TechnicalFailure",
} as const;
export type EventKey = keyof typeof names;
export const analyticsEvents = Object.keys(names);
export const publicEvents = [
  ...Object.keys(landingEvents),
  "public_visit",
  "view_content",
  "sample_play",
  "sample_complete",
  "book_open",
  "book_turn",
];
export const campaigns = ["long-way", "one-organizer", "party"];
const sources = [
  "facebook",
  "instagram",
  "threads",
  "meta",
  "snapchat",
  "tiktok",
  "google",
  "fb",
  "ig",
  "snap",
];
const channels = [
  "cpc",
  "ppc",
  "display",
  "social",
  "paid_social",
  "paid-social",
  "paid",
  "organic",
  "email",
  "referral",
];
export type Attribution = {
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
};
function approved(value: unknown, options: string[]) {
  return typeof value === "string" && options.includes(value)
    ? value
    : undefined;
}
export function attribution(input: unknown): Attribution {
  const raw =
    input && typeof input === "object"
      ? (input as Record<string, unknown>)
      : {};
  return {
    source: approved(raw.source, sources),
    medium: approved(raw.medium, channels),
    campaign: approved(raw.campaign, campaigns),
    content: approved(raw.content, campaigns),
  };
}
export const visitorPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export function safeVisitor(value: unknown) {
  return typeof value === "string" && visitorPattern.test(value)
    ? value
    : undefined;
}
export function consentAllowed(headers: Headers, yes: unknown) {
  return (
    yes === true && headers.get("dnt") !== "1" && headers.get("sec-gpc") !== "1"
  );
}
export function isVisibleEvent(name: string): name is EventKey {
  return publicEvents.includes(name);
}
