"use client";

import { useActionState, useEffect, useState } from "react";
import { deleteGift, updateGift } from "@/app/actions";
import { HolidaySelect } from "@/components/Forms";
import { StatusSelect } from "@/components/StatusSelect";
import type { Gift, Holiday } from "@/lib/data";
import { formatMoney } from "@/lib/money";

export function GiftItem({ gift, holidays }: { gift: Gift; holidays: Holiday[] }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(updateGift, undefined);

  useEffect(() => {
    if (state?.ok) setEditing(false);
  }, [state?.ok]);

  if (editing) {
    return (
      <li className="gift editing animate-in">
        <form action={action} className="inline-form grow">
          <input type="hidden" name="id" value={gift.id} />
          <div className="row">
            <label className="grow">
              Gift
              <input name="title" defaultValue={gift.title} required maxLength={200} autoFocus />
            </label>
            <HolidaySelect holidays={holidays} defaultValue={gift.holiday_id ?? ""} />
            <label>
              Price
              <input name="price" inputMode="decimal" defaultValue={(gift.price_cents / 100).toFixed(2)} />
            </label>
            <label>
              Status
              <select name="status" defaultValue={gift.status}>
                <option value="idea">Idea</option>
                <option value="bought">Bought</option>
                <option value="wrapped">Wrapped</option>
                <option value="given">Given</option>
              </select>
            </label>
          </div>
          <label>
            Notes
            <input name="notes" defaultValue={gift.notes ?? ""} maxLength={1000} placeholder="Where to buy, size, colour…" />
          </label>
          {state?.error && <p className="error" role="alert">{state.error}</p>}
          <div className="row end">
            <button type="button" className="btn ghost" onClick={() => setEditing(false)} disabled={pending}>
              Cancel
            </button>
            <button className="btn primary" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="gift">
      <div className="grow gift-info">
        <div className="gift-title-row">
          <strong>{gift.title}</strong>
          {gift.holiday_name && <span className="tag tag-holiday">🗓️ {gift.holiday_name}</span>}
        </div>
        {gift.notes && <p className="muted small">{gift.notes}</p>}
      </div>
      <span className="price">{formatMoney(gift.price_cents)}</span>
      <StatusSelect key={`${gift.id}-${gift.status}`} id={gift.id} status={gift.status} />
      <button type="button" className="btn ghost small" onClick={() => setEditing(true)} aria-label={`Edit ${gift.title}`}>
        Edit
      </button>
      <form action={deleteGift}>
        <input type="hidden" name="id" value={gift.id} />
        <button className="btn ghost danger small" aria-label={`Delete ${gift.title}`}>✕</button>
      </form>
    </li>
  );
}
