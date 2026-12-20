import Link from "next/link";
import { BudgetBar } from "@/components/Budget";
import { AddRecipientForm } from "@/components/Forms";
import { AddGroupForm, ExpandCollapseAll, GroupActions, GroupSection, GroupsProvider } from "@/components/Groups";
import { TodoSection } from "@/components/Todos";
import { requireUser } from "@/lib/auth";
import {
  listAllGifts,
  listGroups,
  listRecipients,
  listTodos,
  type Group,
  type RecipientSummary,
} from "@/lib/data";
import { formatDate, relativeDateLabel } from "@/lib/dates";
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
  const [recipients, groups, todos, allGifts] = await Promise.all([
    listRecipients(user.id),
    listGroups(user.id),
    listTodos(user.id),
    listAllGifts(user.id),
  ]);
  const sections: { id: string; name: string; group: Group | null; people: RecipientSummary[] }[] = groups.map((g) => ({
    id: g.id,
    name: g.name,
    group: g,
    people: recipients.filter((r) => r.group_id === g.id),
  }));
  const ungrouped = recipients.filter((r) => !r.group_id || !groups.some((g) => g.id === r.group_id));
  if (ungrouped.length > 0) sections.push({ id: "ungrouped", name: "No group", group: null, people: ungrouped });
  const spent = recipients.reduce((s, r) => s + r.spent_cents, 0);
  const planned = recipients.reduce((s, r) => s + r.planned_cents, 0);
  const budget = recipients.reduce((s, r) => s + (r.budget_cents ?? 0), 0);
  const gifts = recipients.reduce((s, r) => s + r.gift_count, 0);
  const days = daysUntilChristmas();

  const exchangeDates = recipients
    .filter((r): r is RecipientSummary & { gift_exchange_date: string } => Boolean(r.gift_exchange_date))
    .sort((a, b) => a.gift_exchange_date.localeCompare(b.gift_exchange_date) || a.name.localeCompare(b.name));

  return (
    <>
      <div className="page-head animate-in">
        <h1>Hi {user.name?.split(" ")[0] || "there"} 👋</h1>
        <p className="muted">{days === 0 ? "It's Christmas Day! 🎅" : `${days} day${days === 1 ? "" : "s"} until Christmas`}</p>
      </div>

      <div className="stats animate-in">
        <div className="card stat"><span className="muted small">Spent</span><strong>{formatMoney(spent)}</strong></div>
        <div className="card stat"><span className="muted small">Ideas (not bought)</span><strong>{formatMoney(planned)}</strong></div>
        <div className="card stat"><span className="muted small">Total budget</span><strong>{budget ? formatMoney(budget) : "—"}</strong></div>
        <div className="card stat"><span className="muted small">People · Gifts</span><strong>{recipients.length} · {gifts}</strong></div>
      </div>

      <section className="card exchange-dates animate-in">
        <div className="row between">
          <h2>Gift exchange dates</h2>
          <span className="pill">{exchangeDates.length} scheduled</span>
        </div>
        {exchangeDates.length === 0 ? (
          <p className="muted small">
            No gift exchange dates set yet. Add a date when creating or editing a person.
          </p>
        ) : (
          <ul className="exchange-list">
            {exchangeDates.map((r) => {
              const rel = relativeDateLabel(r.gift_exchange_date, "ago");
              return (
                <li key={r.id}>
                  <Link href={`/recipients/${r.id}`} className="exchange-item">
                    <span className="exchange-name">{r.name}</span>
                    <span className="muted small">
                      {r.gift_count} gift{r.gift_count === 1 ? "" : "s"}
                    </span>
                    <span className={`tag tag-date urgency-${rel.urgency}`}>
                      📅 {formatDate(r.gift_exchange_date)} · {rel.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <TodoSection todos={todos} recipients={recipients} gifts={allGifts} />

      <div className="forms-row animate-in">
        <AddRecipientForm groups={groups} />
        <AddGroupForm />
      </div>

      {recipients.length === 0 && groups.length === 0 ? (
        <div className="card empty animate-in">
          <p>Your list is empty. Add the first person you&apos;re shopping for above.</p>
        </div>
      ) : groups.length === 0 ? (
        <PeopleGrid people={recipients} />
      ) : (
        <GroupsProvider>
          <div className="row between">
            <h2>Groups</h2>
            <ExpandCollapseAll ids={sections.map((s) => s.id)} />
          </div>
          {sections.map((section) => (
            <GroupSection
              key={section.id}
              id={section.id}
              title={section.name}
              summary={groupSummary(section.people)}
              actions={section.group && <GroupActions id={section.group.id} name={section.group.name} />}
            >
              {section.people.length === 0 ? (
                <p className="muted small">No one in this group yet. Choose this group when adding or editing a person.</p>
              ) : (
                <PeopleGrid people={section.people} />
              )}
            </GroupSection>
          ))}
        </GroupsProvider>
      )}
    </>
  );
}

function groupSummary(people: RecipientSummary[]) {
  const spent = people.reduce((s, r) => s + r.spent_cents, 0);
  const budget = people.reduce((s, r) => s + (r.budget_cents ?? 0), 0);
  const count = `${people.length} ${people.length === 1 ? "person" : "people"}`;
  return `${count} · ${formatMoney(spent)} spent${budget ? ` of ${formatMoney(budget)}` : ""}`;
}

function PeopleGrid({ people }: { people: RecipientSummary[] }) {
  return (
    <ul className="grid">
      {people.map((r) => (
        <li key={r.id}>
          <Link href={`/recipients/${r.id}`} className="card person">
            <div className="person-head">
              <h3>{r.name}</h3>
              <span className="pill">{r.gift_count} gift{r.gift_count === 1 ? "" : "s"}</span>
            </div>
            {r.gift_exchange_date && (
              <p className="muted small">📅 Exchange: {formatDate(r.gift_exchange_date)}</p>
            )}
            <p className="spent">{formatMoney(r.spent_cents)} <span className="muted small">spent</span></p>
            {r.planned_cents > 0 && <p className="muted small">+ {formatMoney(r.planned_cents)} in ideas</p>}
            <BudgetBar spent={r.spent_cents} budget={r.budget_cents} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
