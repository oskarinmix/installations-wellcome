import { NextRequest, NextResponse } from "next/server";

const publicPaths = ["/login", "/activar", "/api/auth", "/consult"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Self-registration is disabled; accounts are created by invitation only.
  if (pathname === "/signup" || pathname.startsWith("/signup/")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const isPublic = publicPaths.some((p) => pathname.startsWith(p));

  const sessionCookie =
    request.cookies.get("better-auth.session_token") ??
    request.cookies.get("__Secure-better-auth.session_token");
  const hasSession = !!sessionCookie?.value;

  if (!hasSession && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (hasSession && pathname === "/login") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
