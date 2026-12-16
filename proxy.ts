import { NextResponse, type NextRequest } from "next/server";
import { englishPath, localeFor, privatePaths } from "./lib/locales";
export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname,
    route = englishPath(path);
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
