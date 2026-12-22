"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BudgetBar } from "@/components/Budget";
import { AddRecipientForm } from "@/components/Forms";
import { AddGroupForm, ExpandCollapseAll, GroupActions, GroupSection, GroupsProvider } from "@/components/Groups";
import { HolidayBar, HolidayDeadlinesCard } from "@/components/Holidays";
import { TodoSection } from "@/components/Todos";
import type { GiftOption, Group, Holiday, RecipientSummary, Todo } from "@/lib/data";
import { daysUntil, formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export function DashboardWorkspace({
  firstName,
  holidays,
  recipients,
  groups,
  todos,
  allGifts,
}: {
  firstName: string;
  holidays: Holiday[];
  recipients: RecipientSummary[];
  groups: Group[];
  todos: Todo[];
  allGifts: GiftOption[];
}) {
  const [selectedHolidayId, setSelectedHolidayId] = useState<string | null>(null);
  const [openForm, setOpenForm] = useState<"person" | "group" | null>(
    recipients.length === 0 ? "person" : null,
  );

  const selectedHoliday = holidays.find((h) => h.id === selectedHolidayId) ?? null;

  const filteredGifts = useMemo(
    () => (selectedHolidayId ? allGifts.filter((g) => g.holiday_id === selectedHolidayId) : allGifts),
    [allGifts, selectedHolidayId],
  );

  const displayRecipients = useMemo(() => {
    if (!selectedHolidayId) return recipients;
    const byPerson = new Map<string, { spent: number; planned: number; count: number }>();
    for (const g of filteredGifts) {
      const cur = byPerson.get(g.recipient_id) ?? { spent: 0, planned: 0, count: 0 };
      cur.count += 1;
      if (g.status === "idea") cur.planned += g.price_cents;
      else cur.spent += g.price_cents;
      byPerson.set(g.recipient_id, cur);
    }
    return recipients.map((r) => {
      const stats = byPerson.get(r.id);
      return {
        ...r,
        spent_cents: stats?.spent ?? 0,
        planned_cents: stats?.planned ?? 0,
        gift_count: stats?.count ?? 0,
      };
    });
  }, [recipients, filteredGifts, selectedHolidayId]);

  const filteredTodos = useMemo(
    () =>
      selectedHolidayId
        ? todos.filter((t) => t.holiday_id === selectedHolidayId)
        : todos,
    [todos, selectedHolidayId],
  );

  const spent = displayRecipients.reduce((s, r) => s + r.spent_cents, 0);
  const planned = displayRecipients.reduce((s, r) => s + r.planned_cents, 0);
  const budget = displayRecipients.reduce((s, r) => s + (r.budget_cents ?? 0), 0);
  const giftCount = displayRecipients.reduce((s, r) => s + r.gift_count, 0);

  const nextHoliday = useMemo(() => {
    const upcoming = holidays
      .filter((h): h is Holiday & { gift_exchange_date: string } => Boolean(h.gift_exchange_date))
      .map((h) => ({ holiday: h, days: daysUntil(h.gift_exchange_date) }))
      .filter((item) => item.days >= 0)
      .sort((a, b) => a.days - b.days);
    return upcoming[0] ?? null;
  }, [holidays]);

  const sections = useMemo(() => {
    const list: { id: string; name: string; group: Group | null; people: RecipientSummary[] }[] =
      groups.map((g) => ({
        id: g.id,
        name: g.name,
        group: g,
        people: displayRecipients.filter((r) => r.group_id === g.id),
      }));
    const ungrouped = displayRecipients.filter(
      (r) => !r.group_id || !groups.some((g) => g.id === r.group_id),
    );
    if (ungrouped.length > 0) {
      list.push({ id: "ungrouped", name: "No group", group: null, people: ungrouped });
    }
    return list;
  }, [groups, displayRecipients]);

  const personHrefSuffix = selectedHolidayId ? `?holiday=${selectedHolidayId}` : "";

  return (
    <>
      <div className="dashboard-head animate-in">
        <div>
          <h1>Hi {firstName} 👋</h1>
          <p className="muted">
            {nextHoliday
              ? nextHoliday.days === 0
                ? `${nextHoliday.holiday.name} is today!`
                : `${nextHoliday.holiday.name} in ${nextHoliday.days} day${nextHoliday.days === 1 ? "" : "s"} (${formatDate(nextHoliday.holiday.gift_exchange_date)})`
              : "Track gifts, deadlines, and budgets across every holiday"}
          </p>
        </div>
      </div>

      <HolidayBar
        holidays={holidays}
        selectedHolidayId={selectedHolidayId}
        onSelect={setSelectedHolidayId}
        totalGiftCount={allGifts.length}
      />

      <div className="stats animate-in">
        <div className="card stat">
          <span className="muted small">
            {selectedHoliday ? `${selectedHoliday.name} spent` : "Total spent"}
          </span>
          <strong>{formatMoney(spent)}</strong>
        </div>
        <div className="card stat">
          <span className="muted small">Ideas (not bought)</span>
          <strong>{formatMoney(planned)}</strong>
        </div>
        <div className="card stat">
          <span className="muted small">Combined budget</span>
          <strong>{budget ? formatMoney(budget) : "—"}</strong>
        </div>
        <div className="card stat">
          <span className="muted small">People · Gifts</span>
          <strong>{recipients.length} · {giftCount}</strong>
        </div>
      </div>

      <div className="workspace-grid">
        <div className="workspace-main">
          <div className="row between section-toolbar">
            <div className="row toolbar-title">
              <h2>People</h2>
              {selectedHoliday && (
                <span className="tag tag-holiday">🗓️ {selectedHoliday.name}</span>
              )}
            </div>
            <div className="row">
              <button
                type="button"
                className={`btn small${openForm === "person" ? " primary" : ""}`}
                aria-expanded={openForm === "person"}
                onClick={() => setOpenForm(openForm === "person" ? null : "person")}
              >
                {openForm === "person" ? "Close" : "+ Person"}
              </button>
              <button
                type="button"
                className={`btn small${openForm === "group" ? " primary" : " ghost"}`}
                aria-expanded={openForm === "group"}
                onClick={() => setOpenForm(openForm === "group" ? null : "group")}
              >
                {openForm === "group" ? "Close" : "+ Group"}
              </button>
            </div>
          </div>

          {openForm === "person" && (
            <AddRecipientForm
              groups={groups}
              onSuccess={() => setOpenForm(null)}
            />
          )}
          {openForm === "group" && (
            <AddGroupForm onSuccess={() => setOpenForm(null)} />
          )}

          {recipients.length === 0 && groups.length === 0 ? (
            <div className="card empty animate-in">
              <p>Your list is empty. Add the first person you&apos;re shopping for above.</p>
            </div>
          ) : groups.length === 0 ? (
            <PeopleGrid people={displayRecipients} hrefSuffix={personHrefSuffix} />
          ) : (
            <GroupsProvider>
              <div className="row end">
                <ExpandCollapseAll ids={sections.map((s) => s.id)} />
              </div>
              {sections.map((section) => (
                <GroupSection
                  key={section.id}
                  id={section.id}
                  title={section.name}
                  summary={groupSummary(section.people)}
                  actions={
                    section.group && (
                      <GroupActions id={section.group.id} name={section.group.name} />
                    )
                  }
                >
                  {section.people.length === 0 ? (
                    <p className="muted small">
                      No one in this group yet. Choose this group when adding or editing a person.
                    </p>
                  ) : (
                    <PeopleGrid people={section.people} hrefSuffix={personHrefSuffix} />
                  )}
                </GroupSection>
              ))}
            </GroupsProvider>
          )}
        </div>

        <aside className="workspace-side">
          <HolidayDeadlinesCard
            holidays={holidays}
            selectedHolidayId={selectedHolidayId}
            onSelect={setSelectedHolidayId}
          />
          <TodoSection
            title={selectedHoliday ? `${selectedHoliday.name} to-dos` : "To-do list"}
            todos={filteredTodos}
            recipients={recipients}
            gifts={allGifts}
            holidays={holidays}
            defaultHolidayId={selectedHolidayId}
          />
        </aside>
      </div>
    </>
  );
}

function groupSummary(people: RecipientSummary[]) {
  const spent = people.reduce((s, r) => s + r.spent_cents, 0);
  const budget = people.reduce((s, r) => s + (r.budget_cents ?? 0), 0);
  const count = `${people.length} ${people.length === 1 ? "person" : "people"}`;
  return `${count} · ${formatMoney(spent)} spent${budget ? ` of ${formatMoney(budget)}` : ""}`;
}

function PeopleGrid({
  people,
  hrefSuffix,
}: {
  people: RecipientSummary[];
  hrefSuffix: string;
}) {
  return (
    <ul className="grid">
      {people.map((r) => (
        <li key={r.id}>
          <Link href={`/recipients/${r.id}${hrefSuffix}`} className="card person">
            <div className="person-head">
              <h3>{r.name}</h3>
              <span className="pill">
                {r.gift_count} gift{r.gift_count === 1 ? "" : "s"}
              </span>
            </div>
            <p className="spent">
              {formatMoney(r.spent_cents)} <span className="muted small">spent</span>
            </p>
            {r.planned_cents > 0 && (
              <p className="muted small">+ {formatMoney(r.planned_cents)} in ideas</p>
            )}
            <BudgetBar spent={r.spent_cents} budget={r.budget_cents} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
