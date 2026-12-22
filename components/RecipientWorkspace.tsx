"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { deleteRecipient } from "@/app/actions";
import { BudgetBar } from "@/components/Budget";
import { AddGiftForm, EditRecipientForm } from "@/components/Forms";
import { GiftItem } from "@/components/GiftItem";
import { TodoSection } from "@/components/Todos";
import type { Gift, Group, Holiday, Todo } from "@/lib/data";
import { formatDate, relativeDateLabel } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export function RecipientWorkspace({
  recipient,
  gifts,
  groups,
  holidays,
  todos,
  initialHolidayId,
}: {
  recipient: {
    id: string;
    name: string;
    budget_cents: number | null;
    group_id: string | null;
  };
  gifts: Gift[];
  groups: Group[];
  holidays: Holiday[];
  todos: Todo[];
  initialHolidayId: string | null;
}) {
  const validInitial =
    initialHolidayId && holidays.some((h) => h.id === initialHolidayId)
      ? initialHolidayId
      : null;
  const [selectedHolidayId, setSelectedHolidayId] = useState<string | null>(validInitial);
  const [editingDetails, setEditingDetails] = useState(false);

  const group = groups.find((g) => g.id === recipient.group_id);
  const selectedHoliday = holidays.find((h) => h.id === selectedHolidayId) ?? null;

  const filteredGifts = useMemo(
    () =>
      selectedHolidayId
        ? gifts.filter((g) => g.holiday_id === selectedHolidayId)
        : gifts,
    [gifts, selectedHolidayId],
  );

  const filteredTodos = useMemo(
    () =>
      selectedHolidayId
        ? todos.filter((t) => t.holiday_id === selectedHolidayId)
        : todos,
    [todos, selectedHolidayId],
  );

  const spent = filteredGifts
    .filter((g) => g.status !== "idea")
    .reduce((s, g) => s + g.price_cents, 0);
  const planned = filteredGifts
    .filter((g) => g.status === "idea")
    .reduce((s, g) => s + g.price_cents, 0);

  const giftOptions = useMemo(
    () =>
      gifts.map((g) => ({
        id: g.id,
        title: g.title,
        price_cents: g.price_cents,
        status: g.status,
        recipient_id: recipient.id,
        recipient_name: recipient.name,
        holiday_id: g.holiday_id,
        holiday_name: g.holiday_name,
      })),
    [gifts, recipient.id, recipient.name],
  );

  const holidayCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const g of gifts) {
      if (g.holiday_id) counts.set(g.holiday_id, (counts.get(g.holiday_id) ?? 0) + 1);
    }
    return counts;
  }, [gifts]);

  const selectedHolidayDeadline = selectedHoliday?.gift_exchange_date
    ? relativeDateLabel(selectedHoliday.gift_exchange_date, "ago")
    : null;

  return (
    <>
      <Link href="/dashboard" className="back">← Dashboard</Link>

      <section className="card person-header-card animate-in">
        <div className="row between">
          <div className="page-head">
            <div className="row meta-row">
              <h1>🎁 {recipient.name}</h1>
              {group && <span className="tag tag-person">{group.name}</span>}
            </div>
            <p className="spent">
              {formatMoney(spent)}{" "}
              <span className="muted small">
                spent{selectedHoliday ? ` (${selectedHoliday.name})` : ""}
              </span>
              {planned > 0 && (
                <span className="muted small"> · {formatMoney(planned)} in ideas</span>
              )}
            </p>
          </div>
          <button
            type="button"
            className="btn ghost small"
            aria-expanded={editingDetails}
            onClick={() => setEditingDetails((v) => !v)}
          >
            {editingDetails ? "Done" : "Edit details"}
          </button>
        </div>

        <BudgetBar spent={spent} budget={recipient.budget_cents} />

        {editingDetails && (
          <div className="person-edit-panel animate-in">
            <EditRecipientForm
              key={`${recipient.name}|${recipient.budget_cents}|${recipient.group_id}`}
              id={recipient.id}
              name={recipient.name}
              groupId={recipient.group_id}
              groups={groups}
              budget={
                recipient.budget_cents != null
                  ? (recipient.budget_cents / 100).toFixed(2)
                  : ""
              }
              onSuccess={() => setEditingDetails(false)}
            />
            <form
              action={deleteRecipient}
              className="row end"
              onSubmit={(e) => {
                if (!confirm(`Remove ${recipient.name} and all of their gifts?`)) {
                  e.preventDefault();
                }
              }}
            >
              <input type="hidden" name="id" value={recipient.id} />
              <button className="btn danger small">
                Remove {recipient.name} and their gifts
              </button>
            </form>
          </div>
        )}
      </section>

      {holidays.length > 0 && (
        <div className="holiday-pills animate-in" role="tablist" aria-label="Filter gifts by holiday">
          <button
            type="button"
            role="tab"
            aria-selected={selectedHolidayId === null}
            className={`holiday-pill${selectedHolidayId === null ? " active" : ""}`}
            onClick={() => setSelectedHolidayId(null)}
          >
            <span>All holidays</span>
            <span className="pill-count">{gifts.length}</span>
          </button>
          {holidays.map((h) => {
            const active = selectedHolidayId === h.id;
            const count = holidayCounts.get(h.id) ?? 0;
            return (
              <button
                key={h.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`holiday-pill${active ? " active" : ""}`}
                onClick={() => setSelectedHolidayId(active ? null : h.id)}
              >
                <span>{h.name}</span>
                {h.gift_exchange_date && (
                  <span className="pill-date">{formatDate(h.gift_exchange_date)}</span>
                )}
                <span className="pill-count">{count}</span>
              </button>
            );
          })}
        </div>
      )}

      {selectedHoliday && selectedHoliday.gift_exchange_date && selectedHolidayDeadline && (
        <div className="row meta-row animate-in">
          <span className={`tag tag-date urgency-${selectedHolidayDeadline.urgency}`}>
            📅 {selectedHoliday.name} deadline: {formatDate(selectedHoliday.gift_exchange_date)} ·{" "}
            {selectedHolidayDeadline.label}
          </span>
        </div>
      )}

      <div className="workspace-grid">
        <div className="workspace-main">
          <section className="card animate-in">
            <div className="row between">
              <h2>{selectedHoliday ? `${selectedHoliday.name} gifts` : "Gifts"}</h2>
              <span className="pill">
                {filteredGifts.length} gift{filteredGifts.length === 1 ? "" : "s"}
              </span>
            </div>
            {filteredGifts.length === 0 ? (
              <p className="muted small">
                {selectedHoliday
                  ? `No gifts for ${recipient.name} assigned to ${selectedHoliday.name} yet.`
                  : "No gifts yet. Add an idea or something you've already bought below."}
              </p>
            ) : (
              <ul className="gift-list">
                {filteredGifts.map((g) => (
                  <GiftItem key={g.id} gift={g} holidays={holidays} />
                ))}
              </ul>
            )}
          </section>

          <AddGiftForm
            recipientId={recipient.id}
            holidays={holidays}
            defaultHolidayId={selectedHolidayId ?? ""}
          />
        </div>

        <aside className="workspace-side">
          <TodoSection
            title={
              selectedHoliday
                ? `${selectedHoliday.name} to-dos`
                : `To-dos for ${recipient.name}`
            }
            todos={filteredTodos}
            recipients={[recipient]}
            gifts={giftOptions}
            holidays={holidays}
            fixedRecipient={recipient}
            defaultHolidayId={selectedHolidayId}
          />
        </aside>
      </div>
    </>
  );
}
