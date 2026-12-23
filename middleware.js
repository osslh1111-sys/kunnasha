import { NextResponse } from "next/server";
import { isAuthed } from "./lib/auth";

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const open =
    pathname === "/login" ||
    pathname === "/api/login" ||
    pathname === "/recover" ||
    pathname === "/api/recover" ||
    pathname === "/manifest.webmanifest" ||
    pathname.startsWith("/icon") ||
    pathname.startsWith("/apple-touch-icon");
  if (open) return NextResponse.next();

  if (await isAuthed(request)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
