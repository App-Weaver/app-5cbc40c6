import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  if (await getUser()) redirect("/dashboard");
  return (
    <section className="hero animate-in">
      <h1>Keep every holiday <span className="accent">merry and on budget</span></h1>
      <p className="lead">
        Sleigh List organizes every present across all your holidays — who it&apos;s for, which
        occasion it belongs to, when it&apos;s due, and how much you&apos;ve spent.
      </p>
      <div className="row center">
        <Link href="/auth/sign-up" className="btn primary lg">Start my list</Link>
        <Link href="/auth/sign-in" className="btn lg">I have an account</Link>
      </div>
      <ul className="features">
        <li><strong>🗓️ Holidays &amp; deadlines</strong><span>Track Christmas, birthdays, anniversaries, and more with a deadline for each.</span></li>
        <li><strong>🎁 Person × Holiday gifts</strong><span>Assign every gift to both a person and a holiday, with prices and statuses.</span></li>
        <li><strong>✅ Smart to-dos</strong><span>Link reminders to holidays, people, or gifts with automatic deadlines.</span></li>
        <li><strong>💰 Budgets</strong><span>Monitor spending per person, per holiday, and overall at a glance.</span></li>
      </ul>
    </section>
  );
}
