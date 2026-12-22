"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addHoliday, deleteHoliday, updateHoliday } from "@/app/actions";
import type { Holiday } from "@/lib/data";
import { formatDate, relativeDateLabel } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export function HolidayBar({
  holidays,
  selectedHolidayId,
  onSelect,
  totalGiftCount,
}: {
  holidays: Holiday[];
  selectedHolidayId: string | null;
  onSelect: (id: string | null) => void;
  totalGiftCount: number;
}) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const selectedHoliday = holidays.find((h) => h.id === selectedHolidayId) ?? null;

  useEffect(() => {
    if (selectedHolidayId && !holidays.some((h) => h.id === selectedHolidayId)) {
      onSelect(null);
    }
  }, [holidays, selectedHolidayId, onSelect]);

  return (
    <section className="holiday-bar-wrap animate-in" aria-label="Holidays">
      <div className="holiday-pills" role="tablist" aria-label="Filter by holiday">
        <button
          type="button"
          role="tab"
          aria-selected={selectedHolidayId === null}
          className={`holiday-pill${selectedHolidayId === null ? " active" : ""}`}
          onClick={() => {
            onSelect(null);
            setEditingId(null);
          }}
        >
          <span>All holidays</span>
          <span className="pill-count">{totalGiftCount}</span>
        </button>

        {holidays.map((h) => {
          const active = selectedHolidayId === h.id;
          return (
            <button
              key={h.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`holiday-pill${active ? " active" : ""}`}
              onClick={() => {
                onSelect(active ? null : h.id);
                setEditingId(null);
              }}
            >
              <span>{h.name}</span>
              {h.gift_exchange_date && (
                <span className="pill-date">{formatDate(h.gift_exchange_date)}</span>
              )}
              <span className="pill-count">{h.gift_count}</span>
            </button>
          );
        })}

        <button
          type="button"
          className="holiday-pill add-pill"
          aria-expanded={adding}
          onClick={() => {
            setAdding((v) => !v);
            setEditingId(null);
          }}
        >
          {adding ? "Cancel" : "+ Holiday"}
        </button>
      </div>

      {adding && (
        <AddHolidayForm onDone={() => setAdding(false)} />
      )}

      {selectedHoliday && !adding && (
        <div className="card holiday-detail-strip animate-in">
          {editingId === selectedHoliday.id ? (
            <EditHolidayForm
              holiday={selectedHoliday}
              onDone={() => setEditingId(null)}
            />
          ) : (
            <div className="row between">
              <div className="holiday-detail-meta">
                <strong>{selectedHoliday.name}</strong>
                {selectedHoliday.gift_exchange_date ? (
                  <HolidayDeadlineTag date={selectedHoliday.gift_exchange_date} />
                ) : (
                  <span className="muted small">No deadline set</span>
                )}
                <span className="muted small">
                  {selectedHoliday.gift_count} gift{selectedHoliday.gift_count === 1 ? "" : "s"} ·{" "}
                  {formatMoney(selectedHoliday.spent_cents)} spent
                </span>
              </div>
              <div className="row">
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => setEditingId(selectedHoliday.id)}
                >
                  Edit holiday
                </button>
                <form
                  action={deleteHoliday}
                  onSubmit={(e) => {
                    if (
                      !confirm(
                        `Delete "${selectedHoliday.name}"? Gifts assigned to it will be kept without a holiday.`,
                      )
                    ) {
                      e.preventDefault();
                    }
                  }}
                >
                  <input type="hidden" name="id" value={selectedHoliday.id} />
                  <button className="btn ghost danger small">Delete</button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function HolidayDeadlineTag({ date }: { date: string }) {
  const rel = relativeDateLabel(date, "ago");
  return (
    <span className={`tag tag-date urgency-${rel.urgency}`}>
      📅 {formatDate(date)} · {rel.label}
    </span>
  );
}

function AddHolidayForm({ onDone }: { onDone: () => void }) {
  const [state, action, pending] = useActionState(addHoliday, undefined);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      onDone();
    }
  }, [state?.ok, onDone]);

  return (
    <form ref={ref} action={action} className="card inline-form animate-in">
      <div className="row">
        <label className="grow">
          Holiday name
          <input
            name="name"
            placeholder="e.g. Christmas, Mom's Birthday, Anniversary"
            required
            maxLength={100}
            autoFocus
          />
        </label>
        <label>
          Gift giving deadline
          <input name="giftExchangeDate" type="date" />
        </label>
        <button className="btn primary" disabled={pending}>
          {pending ? "Adding…" : "Add holiday"}
        </button>
      </div>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}

function EditHolidayForm({ holiday, onDone }: { holiday: Holiday; onDone: () => void }) {
  const [state, action, pending] = useActionState(updateHoliday, undefined);

  useEffect(() => {
    if (state?.ok) onDone();
  }, [state?.ok, onDone]);

  return (
    <form action={action} className="inline-form">
      <input type="hidden" name="id" value={holiday.id} />
      <div className="row">
        <label className="grow">
          Holiday name
          <input name="name" defaultValue={holiday.name} required maxLength={100} autoFocus />
        </label>
        <label>
          Gift giving deadline
          <input name="giftExchangeDate" type="date" defaultValue={holiday.gift_exchange_date ?? ""} />
        </label>
        <button type="button" className="btn ghost" onClick={onDone} disabled={pending}>
          Cancel
        </button>
        <button className="btn primary" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}

export function HolidayDeadlinesCard({
  holidays,
  selectedHolidayId,
  onSelect,
}: {
  holidays: Holiday[];
  selectedHolidayId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const scheduled = holidays.filter(
    (h): h is Holiday & { gift_exchange_date: string } => Boolean(h.gift_exchange_date),
  );

  return (
    <section className="card exchange-dates animate-in">
      <div className="row between">
        <h2>Gift deadlines</h2>
        <span className="pill">{scheduled.length} scheduled</span>
      </div>
      {scheduled.length === 0 ? (
        <p className="muted small">
          No holiday deadlines yet. Add a holiday with a gift giving deadline above.
        </p>
      ) : (
        <ul className="exchange-list">
          {scheduled.map((h) => {
            const rel = relativeDateLabel(h.gift_exchange_date, "ago");
            const active = selectedHolidayId === h.id;
            return (
              <li key={h.id}>
                <button
                  type="button"
                  className={`exchange-item${active ? " active" : ""}`}
                  onClick={() => onSelect(active ? null : h.id)}
                >
                  <span className="exchange-name">{h.name}</span>
                  <span className={`tag tag-date urgency-${rel.urgency}`}>
                    📅 {formatDate(h.gift_exchange_date)} · {rel.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
