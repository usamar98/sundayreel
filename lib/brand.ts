// These values are public. Operational hosts and verified mailboxes live on the server.
const name = "Scenes of Us";
const domain = "scenesofus.com";
export const brandConfig = {
  name,
  shortName: name,
  abbreviation: "SOU",
  domain,
  // Match the final 200 host. The root domain is still the email/DNS domain.
  url: "https://www." + domain,
  slug: "scenes-of-us",
  identifier: "scenesofus",
  codeIdentifier: "scenesOfUs",
  componentIdentifier: "ScenesOfUs",
  filePrefix: name.replaceAll(" ", "-"),
  social: "/brand/scenes-of-us.jpg",
  logo: "/brand/icon-512.png",
} as const;
export const brand = brandConfig.name;
export const canonicalOrigin = brandConfig.url;
export const bridgeSignal = brandConfig.slug + ":ready";
export const filmName = brandConfig.filePrefix + "-Family-Film.mp4";
export const bookName = brandConfig.filePrefix + "-Family-Memory-Book.html";
export function mediaName(type: string, vertical = false) {
  if (type === "text/vtt") return filmName.replace(".mp4", ".vtt");
  if (type === "video/mp4")
    return vertical ? filmName.replace(".mp4", "-Vertical.mp4") : filmName;
  // Names passed to storage should never include a person's name or a private key.
  const suffix = type.split("/")[1]?.split(";")[0];
  return (
    brandConfig.filePrefix +
    "-Memory." +
    (/^[a-z0-9]+$/i.test(suffix) ? suffix : "bin")
  );
}
