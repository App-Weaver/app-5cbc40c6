import type { NextRequest, NextResponse } from "next/server";
import { getAuth } from "@/lib/auth";

let guard: ((request: NextRequest) => Promise<NextResponse>) | null = null;

export default function proxy(request: NextRequest) {
  guard ??= getAuth().middleware({ loginUrl: "/auth/sign-in" });
  return guard(request);
}

export const config = {
  matcher: ["/dashboard/:path*", "/recipients/:path*"],
};
