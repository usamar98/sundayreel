export function colorizationEnabled() {
  if (
    process.env.ENABLE_COLORIZATION !== "1" ||
    !process.env.COLORIZATION_TOKEN
  )
    return false;
  try {
    const url = new URL(process.env.COLORIZATION_URL || "");
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}
