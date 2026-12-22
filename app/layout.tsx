import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { signOut } from "@/app/actions";
import { UpdateNotice } from "@/components/UpdateNotice";
import { getUser } from "@/lib/auth";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sleigh List – Holiday gift tracker",
  description: "Track presents across every holiday: who they're for, deadlines, to-dos, and spending.",
};

export const viewport: Viewport = {
  themeColor: "#1e6b45",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <Link href={user ? "/dashboard" : "/"} className="brand">
            <span aria-hidden>🎄</span> Sleigh List
          </Link>
          <nav>
            {user ? (
              <>
                <span className="muted small hide-sm">{user.email}</span>
                <form action={signOut}>
                  <button className="btn ghost">Sign out</button>
                </form>
              </>
            ) : (
              <>
                <Link href="/auth/sign-in" className="btn ghost">Sign in</Link>
                <Link href="/auth/sign-up" className="btn primary">Sign up</Link>
              </>
            )}
          </nav>
        </header>
        <main className="container">{children}</main>
        <UpdateNotice />
      </body>
    </html>
  );
}
