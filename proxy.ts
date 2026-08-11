import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import jwt from "jsonwebtoken";

/**
 * Request-time auth guard.
 *
 * - Protected routes (/dashboard, /settings) redirect to /login when the
 *   access token is missing or invalid.
 * - Public auth routes redirect to /dashboard when a valid session exists.
 *
 * The proxy runs on the Node.js runtime, so we can verify the JWT with
 * jsonwebtoken. JWT_SECRET must match the backend's JWT_SECRET.
 */
const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-me-0123456789";
const ACCESS_COOKIE = "mc_access";

const PROTECTED_PREFIXES = ["/dashboard", "/settings", "/templates"];

// Auth pages that a signed-in user should not see.
const AUTH_PAGES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
];

function hasValidSession(token: string | undefined): boolean {
  if (!token) return false;
  try {
    jwt.verify(token, JWT_SECRET);
    return true;
  } catch {
    return false;
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(ACCESS_COOKIE)?.value;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected) {
    if (!hasValidSession(token)) {
      const url = new URL("/login", request.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (AUTH_PAGES.includes(pathname) && hasValidSession(token)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/settings/:path*",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/verify-email",
  ],
};
