import { NextResponse, type NextRequest } from "next/server";
import { redirectDestination } from "./lib/domain";
import { englishPath, localeFor, privatePaths } from "./lib/locales";
export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname,
    route = englishPath(path);
  // Owners with a draft on an alias need My films to stay on the same
  // host. Presence only suppresses a redirect and never authenticates anyone.
  const owner = request.cookies
    .getAll()
    .some(
      ({ name }) =>
        name === "reel-owner" || name.startsWith("reel-owner-sample-"),
    );
  const target =
    !owner &&
    redirectDestination(
      request.headers.get("host"),
      request.method,
      path,
      request.nextUrl.search,
    );
  if (target) {
    return new NextResponse(null, {
      status: 308,
      headers: {
        Location: target,
        "Referrer-Policy": "no-referrer",
        "Cache-Control": "private, no-store",
      },
    });
  }
  const locale = localeFor(
    path,
    request.cookies.get("reel-region")?.value,
    request.headers.get("accept-language"),
  );
  const headers = new Headers(request.headers);
  headers.set("x-reel-locale", locale);
  const options = { request: { headers } };
  const response = NextResponse.next(options);
  response.headers.set("Content-Language", locale);
  if (privatePaths.includes(route)) {
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return response;
}
export const config = { matcher: "/((?!api/|_next/|.*\\..*).*)" };
