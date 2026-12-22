import { NextResponse, type NextRequest } from "next/server";
import { erhvervRoute, hasSubdomains, isErhvervHost, rootHost } from "./lib/site-host";
import { isSkoleHost, skoleRoute } from "./lib/skole-host";

// 1. Pre-launch gate: while SITE_PASSWORD is set, every request (pages, the app, API, files) needs HTTP Basic Auth
//    with that password. Any user name is accepted. Unset = open (local dev).
// 2. budgetpro Skole's subdomain (lib/skole-host.ts): on skole.<domain> the pages come from /skole and the rest of
//    the site is blocked.
// 3. Erhverv's subdomain (lib/site-host.ts): on erhverv.<domain> "/" is the Erhverv page; other pages are sent on to
//    the main site.
export function proxy(request: NextRequest) {
  const locked = siteGate(request);
  if (locked) return locked;

  // The demo overview is handed out as /DEMODASHBOARD too; the page lives at /demodashboard.
  const path = request.nextUrl.pathname;
  if (path !== "/demodashboard" && path.toLowerCase().replace(/\/$/, "") === "/demodashboard") {
    const url = request.nextUrl.clone();
    url.pathname = "/demodashboard";
    return NextResponse.redirect(url);
  }

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  if (isSkoleHost(host)) {
    const r = skoleRoute(request.nextUrl.pathname);
    if (r.kind === "block") {
      return new NextResponse("Siden findes ikke.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
    if (r.kind === "rewrite") {
      const url = request.nextUrl.clone();
      url.pathname = r.path;
      return NextResponse.rewrite(url);
    }
  }
  // One address for Erhverv: /erhverv on the main site goes to the subdomain where there is one.
  if (!isSkoleHost(host) && !isErhvervHost(host) && request.nextUrl.pathname === "/erhverv" && hasSubdomains(rootHost(host))) {
    const proto = request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
    return NextResponse.redirect(`${proto}://erhverv.${rootHost(host)}/${request.nextUrl.search}`);
  }
  if (isErhvervHost(host)) {
    const r = erhvervRoute(request.nextUrl.pathname);
    if (r.kind === "rewrite") {
      const url = request.nextUrl.clone();
      url.pathname = r.path;
      return NextResponse.rewrite(url);
    }
    if (r.kind === "main") {
      const proto = request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
      return NextResponse.redirect(`${proto}://${rootHost(host)}${request.nextUrl.pathname}${request.nextUrl.search}`);
    }
  }
  return NextResponse.next();
}

function siteGate(request: NextRequest): NextResponse | null {
  const password = process.env.SITE_PASSWORD?.trim();
  if (!password) return null;
  // The logo in mails (public/mail/): mail clients can't send a password.
  if (/^\/mail\/[\w.-]+\.png$/.test(request.nextUrl.pathname)) return null;
  // The page-view beacon (components/Track.tsx): sendBeacon may go without the typed password, and the route only
  // counts and answers empty, so it shows nothing behind the gate.
  if (request.method === "POST" && request.nextUrl.pathname === "/api/besoeg") return null;
  // Vercel Cron sends its own Bearer secret, which the route checks (app/api/cron/*); it answers 404 without it.
  if (request.method === "GET" && request.nextUrl.pathname.startsWith("/api/cron/")) return null;
  // Public pages before launch, and the files they need: the build's own JS/CSS/fonts (code only, no data) and the icon.
  if (isPublicPath(request.nextUrl.pathname)) return null;

  const header = request.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    let decoded = "";
    try {
      decoded = atob(header.slice(6));
    } catch {}
    const given = decoded.slice(decoded.indexOf(":") + 1);
    if (safeEqual(given, password)) return null;
  }

  return new NextResponse("Siden er ikke åben endnu.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="budgetpro", charset="UTF-8"',
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

/** Pages open to everyone while the pre-launch gate is on. */
const PUBLIC_PAGES = ["/julegave"];

function isPublicPath(path: string): boolean {
  const p = path.replace(/\/$/, "");
  if (PUBLIC_PAGES.includes(p)) return true;
  if (path === "/julegave/julegavekort.mp4") return true;
  return path.startsWith("/_next/static/") || path === "/icon.svg" || path === "/favicon.ico";
}

function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}
