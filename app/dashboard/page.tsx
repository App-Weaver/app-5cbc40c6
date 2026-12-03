import Link from "next/link";
import { BudgetBar } from "@/components/Budget";
import { AddRecipientForm } from "@/components/Forms";
import { requireUser } from "@/lib/auth";
import { listRecipients } from "@/lib/data";
import { formatMoney } from "@/lib/money";

export const dynamic = "force-dynamic";

function daysUntilChristmas() {
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  let xmas = Date.UTC(now.getUTCFullYear(), 11, 25);
  if (today > xmas) xmas = Date.UTC(now.getUTCFullYear() + 1, 11, 25);
  return Math.round((xmas - today) / 86_400_000);
}

export default async function Dashboard() {
  const user = await requireUser();
  const recipients = await listRecipients(user.id);
  const spent = recipients.reduce((s, r) => s + r.spent_cents, 0);
  const planned = recipients.reduce((s, r) => s + r.planned_cents, 0);
  const budget = recipients.reduce((s, r) => s + (r.budget_cents ?? 0), 0);
  const gifts = recipients.reduce((s, r) => s + r.gift_count, 0);
  const days = daysUntilChristmas();

  return (
    <>
      <div className="page-head">
        <h1>Hi {user.name?.split(" ")[0] || "there"} 👋</h1>
        <p className="muted">{days === 0 ? "It's Christmas Day! 🎅" : `${days} day${days === 1 ? "" : "s"} until Christmas`}</p>
      </div>

      <div className="stats">
        <div className="card stat"><span className="muted small">Spent</span><strong>{formatMoney(spent)}</strong></div>
        <div className="card stat"><span className="muted small">Ideas (not bought)</span><strong>{formatMoney(planned)}</strong></div>
        <div className="card stat"><span className="muted small">Total budget</span><strong>{budget ? formatMoney(budget) : "—"}</strong></div>
        <div className="card stat"><span className="muted small">People · Gifts</span><strong>{recipients.length} · {gifts}</strong></div>
      </div>

      <AddRecipientForm />

      {recipients.length === 0 ? (
        <div className="card empty">
          <p>Your list is empty. Add the first person you&apos;re shopping for above.</p>
        </div>
      ) : (
        <ul className="grid">
          {recipients.map((r) => (
            <li key={r.id}>
              <Link href={`/recipients/${r.id}`} className="card person">
                <div className="person-head">
                  <h3>{r.name}</h3>
                  <span className="pill">{r.gift_count} gift{r.gift_count === 1 ? "" : "s"}</span>
                </div>
                <p className="spent">{formatMoney(r.spent_cents)} <span className="muted small">spent</span></p>
                {r.planned_cents > 0 && <p className="muted small">+ {formatMoney(r.planned_cents)} in ideas</p>}
                <BudgetBar spent={r.spent_cents} budget={r.budget_cents} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
