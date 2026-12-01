import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { NextRequest, NextResponse } from "next/server";

const handleI18nRouting = createMiddleware(routing);

const protectedRoutes = ["/dashboard"];
const authRoutes = ["/login", "/register"];

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Extract locale and clean path
  const pathnameSegments = pathname.split("/").filter(Boolean);
  const firstSegment = pathnameSegments[0];
  const isLocaleSegment = routing.locales.includes(
    firstSegment as (typeof routing.locales)[number],
  );

  const locale = isLocaleSegment ? firstSegment : routing.defaultLocale;
  const pathWithoutLocale = isLocaleSegment
    ? "/" + pathnameSegments.slice(1).join("/")
    : pathname;

  // If request has NO locale prefix and is not root '/', redirect immediately to localized URL
  // Example: /login -> /ar/login, /register -> /ar/register, /dashboard -> /ar/dashboard
  if (!isLocaleSegment && pathname !== "/") {
    const localizedUrl = new URL(`/${locale}${pathname}`, request.url);
    localizedUrl.search = request.nextUrl.search;
    return NextResponse.redirect(localizedUrl);
  }

  // If explicit logout is requested -> delete cookies and redirect cleanly to login
  if (request.nextUrl.searchParams.has("logout")) {
    const loginUrl = new URL(`/${locale}/login`, request.url);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete("accessToken");
    response.cookies.delete("refreshToken");
    return response;
  }

  // 2. Check auth cookies (refreshToken or accessToken)
  const hasAuthToken =
    request.cookies.has("refreshToken") || request.cookies.has("accessToken");

  // 3. Match route rules
  const isProtected = protectedRoutes.some(
    (route) =>
      pathWithoutLocale === route || pathWithoutLocale.startsWith(`${route}/`),
  );

  const isAuthRoute = authRoutes.some(
    (route) =>
      pathWithoutLocale === route || pathWithoutLocale.startsWith(`${route}/`),
  );

  // If trying to access protected route without any auth token -> redirect to login
  if (isProtected && !hasAuthToken) {
    const loginUrl = new URL(`/${locale}/login`, request.url);
    return NextResponse.redirect(loginUrl);
  }

  // If already logged in and trying to access login/register -> redirect to dashboard
  if (isAuthRoute && hasAuthToken) {
    const dashboardUrl = new URL(`/${locale}/dashboard`, request.url);
    return NextResponse.redirect(dashboardUrl);
  }

  return handleI18nRouting(request);
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
