import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  if (await getUser()) redirect("/dashboard");
  return (
    <section className="hero">
      <h1>Keep Christmas merry <span className="accent">and on budget</span></h1>
      <p className="lead">
        Sleigh List keeps track of every present — who it&apos;s for, what it cost, and whether it&apos;s
        bought, wrapped or given — so you always know how much you&apos;ve spent.
      </p>
      <div className="row center">
        <Link href="/auth/sign-up" className="btn primary lg">Start my list</Link>
        <Link href="/auth/sign-in" className="btn lg">I have an account</Link>
      </div>
      <ul className="features">
        <li><strong>👪 People &amp; dates</strong><span>Add everyone on your list with budgets and gift exchange dates.</span></li>
        <li><strong>🎁 Gifts</strong><span>Log ideas and purchases with prices, statuses, and notes.</span></li>
        <li><strong>✅ To-dos</strong><span>Track tasks linked to people or gifts with automatic deadlines.</span></li>
        <li><strong>💰 Spending</strong><span>See totals per person and overall at a glance.</span></li>
      </ul>
    </section>
  );
}
