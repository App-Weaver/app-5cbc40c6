import Link from "next/link";
import { BudgetBar } from "@/components/Budget";
import { AddRecipientForm } from "@/components/Forms";
import { AddGroupForm, ExpandCollapseAll, GroupActions, GroupSection, GroupsProvider } from "@/components/Groups";
import { requireUser } from "@/lib/auth";
import { listGroups, listRecipients, type Group, type RecipientSummary } from "@/lib/data";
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
  const [recipients, groups] = await Promise.all([listRecipients(user.id), listGroups(user.id)]);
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

      <div className="forms-row">
        <AddRecipientForm groups={groups} />
        <AddGroupForm />
      </div>

      {recipients.length === 0 && groups.length === 0 ? (
        <div className="card empty">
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
            <p className="spent">{formatMoney(r.spent_cents)} <span className="muted small">spent</span></p>
            {r.planned_cents > 0 && <p className="muted small">+ {formatMoney(r.planned_cents)} in ideas</p>}
            <BudgetBar spent={r.spent_cents} budget={r.budget_cents} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
