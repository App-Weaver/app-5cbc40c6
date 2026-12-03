import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteRecipient } from "@/app/actions";
import { BudgetBar } from "@/components/Budget";
import { AddGiftForm, EditRecipientForm } from "@/components/Forms";
import { GiftItem } from "@/components/GiftItem";
import { requireUser } from "@/lib/auth";
import { getRecipient, listGroups } from "@/lib/data";
import { formatMoney } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function RecipientPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const [data, groups] = await Promise.all([getRecipient(user.id, id), listGroups(user.id)]);
  if (!data) notFound();
  const { recipient, gifts } = data;
  const group = groups.find((g) => g.id === recipient.group_id);
  const spent = gifts.filter((g) => g.status !== "idea").reduce((s, g) => s + g.price_cents, 0);
  const planned = gifts.filter((g) => g.status === "idea").reduce((s, g) => s + g.price_cents, 0);

  return (
    <>
      <Link href="/dashboard" className="back">← All people</Link>
      <div className="page-head">
        <h1>🎁 {recipient.name}</h1>
        {group && <p className="muted small">Group: {group.name}</p>}
        <p className="spent">
          {formatMoney(spent)} <span className="muted small">spent</span>
          {planned > 0 && <span className="muted small"> · {formatMoney(planned)} in ideas</span>}
        </p>
        <BudgetBar spent={spent} budget={recipient.budget_cents} />
      </div>

      <section className="card">
        <h2>Gifts</h2>
        {gifts.length === 0 ? (
          <p className="muted">No gifts yet. Add an idea or something you&apos;ve already bought below.</p>
        ) : (
          <ul className="gift-list">
            {gifts.map((g) => (
              <GiftItem key={g.id} gift={g} />
            ))}
          </ul>
        )}
      </section>

      <AddGiftForm recipientId={recipient.id} />

      <EditRecipientForm
        key={`${recipient.name}|${recipient.budget_cents}|${recipient.group_id}`}
        id={recipient.id}
        name={recipient.name}
        groupId={recipient.group_id}
        groups={groups}
        budget={recipient.budget_cents != null ? (recipient.budget_cents / 100).toFixed(2) : ""}
      />

      <form action={deleteRecipient} className="row end">
        <input type="hidden" name="id" value={recipient.id} />
        <button className="btn danger">Remove {recipient.name} and their gifts</button>
      </form>
    </>
  );
}
