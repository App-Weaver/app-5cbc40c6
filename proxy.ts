import { NextResponse, type NextRequest } from "next/server";
import { getAuth } from "@/lib/auth";

let guard: ((request: NextRequest) => Promise<NextResponse>) | null = null;

function isProtectedPath(pathname: string) {
  return (
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname === "/recipients" ||
    pathname.startsWith("/recipients/")
  );
}

export default function proxy(request: NextRequest) {
  const hasVerifier = request.nextUrl.searchParams.has("neon_auth_session_verifier");
  if (hasVerifier || isProtectedPath(request.nextUrl.pathname)) {
    guard ??= getAuth().middleware({ loginUrl: "/auth/sign-in" });
    return guard(request);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api/auth|api/version|_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
