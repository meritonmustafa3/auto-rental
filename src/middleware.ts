import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { getSessionOptions, type AdminSessionData } from "@/lib/session";

const PUBLIC_ADMIN_API = new Set(["/api/admin/login", "/api/admin/logout"]);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const needsAdmin =
    pathname.startsWith("/admin/dashboard") ||
    pathname.startsWith("/admin/contracts") ||
    (pathname.startsWith("/api/admin/") && !PUBLIC_ADMIN_API.has(pathname)) ||
    (pathname === "/api/bookings" && request.method === "GET") ||
    (pathname.startsWith("/api/bookings/") && request.method === "PATCH");

  if (!needsAdmin) {
    return NextResponse.next();
  }

  const response = NextResponse.next();
  const session = await getIronSession<AdminSessionData>(
    request,
    response,
    getSessionOptions()
  );

  if (session.isAdmin !== true) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/admin/dashboard/:path*",
    "/admin/contracts/:path*",
    "/api/admin/:path*",
    "/api/bookings",
    "/api/bookings/:path*",
  ],
};
