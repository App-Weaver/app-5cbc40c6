"use client";

import { useActionState, useEffect, useRef } from "react";
import { addGift, addRecipient, updateRecipient, type FormState } from "@/app/actions";
import type { Group, Holiday } from "@/lib/data";
import { formatDate } from "@/lib/dates";

function useResetOnSuccess(state: FormState, onSuccess?: () => void) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      onSuccess?.();
    }
  }, [state?.ok, onSuccess]);
  return ref;
}

function GroupSelect({ groups, defaultValue }: { groups: Group[]; defaultValue?: string }) {
  return (
    <label>
      Group
      <select name="groupId" defaultValue={defaultValue ?? ""}>
        <option value="">No group</option>
        {groups.map((g) => (
          <option key={g.id} value={g.id}>{g.name}</option>
        ))}
      </select>
    </label>
  );
}

export function HolidaySelect({
  holidays,
  defaultValue,
  value,
  onChange,
}: {
  holidays: Holiday[];
  defaultValue?: string;
  value?: string;
  onChange?: (val: string) => void;
}) {
  const selectProps =
    value !== undefined
      ? { value, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => onChange?.(e.target.value) }
      : { defaultValue: defaultValue ?? "" };
  return (
    <label>
      Holiday
      <select name="holidayId" {...selectProps}>
        <option value="">No holiday</option>
        {holidays.map((h) => (
          <option key={h.id} value={h.id}>
            {h.name}
            {h.gift_exchange_date ? ` (${formatDate(h.gift_exchange_date)})` : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

export function AddRecipientForm({
  groups,
  onSuccess,
}: {
  groups: Group[];
  onSuccess?: () => void;
}) {
  const [state, action, pending] = useActionState(addRecipient, undefined);
  const ref = useResetOnSuccess(state, onSuccess);
  return (
    <form ref={ref} action={action} className="card inline-form animate-in">
      <h3>Add a person</h3>
      <div className="row">
        <label className="grow">
          Name
          <input name="name" placeholder="e.g. Grandma" required maxLength={100} autoFocus />
        </label>
        <label>
          Budget (optional)
          <input name="budget" inputMode="decimal" placeholder="$50" />
        </label>
        {groups.length > 0 && <GroupSelect groups={groups} />}
        <button className="btn primary" disabled={pending}>
          {pending ? "Adding…" : "Add"}
        </button>
      </div>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}

export function EditRecipientForm({
  id,
  name,
  budget,
  groupId,
  groups,
  onSuccess,
}: {
  id: string;
  name: string;
  budget: string;
  groupId: string | null;
  groups: Group[];
  onSuccess?: () => void;
}) {
  const [state, action, pending] = useActionState(updateRecipient, undefined);

  useEffect(() => {
    if (state?.ok) onSuccess?.();
  }, [state?.ok, onSuccess]);

  return (
    <form action={action} className="inline-form">
      <input type="hidden" name="id" value={id} />
      <div className="row">
        <label className="grow">
          Name
          <input name="name" defaultValue={name} required maxLength={100} />
        </label>
        <label>
          Budget
          <input name="budget" inputMode="decimal" defaultValue={budget} placeholder="No budget" />
        </label>
        <GroupSelect groups={groups} defaultValue={groupId ?? ""} />
        <button className="btn primary" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      {state?.ok && !pending && <p className="success small">Saved.</p>}
    </form>
  );
}

export function AddGiftForm({
  recipientId,
  holidays,
  defaultHolidayId,
}: {
  recipientId: string;
  holidays: Holiday[];
  defaultHolidayId?: string;
}) {
  const [state, action, pending] = useActionState(addGift, undefined);
  const ref = useResetOnSuccess(state);
  return (
    <form
      key={defaultHolidayId ?? "all"}
      ref={ref}
      action={action}
      className="card inline-form animate-in"
    >
      <h2>Add a gift</h2>
      <input type="hidden" name="recipientId" value={recipientId} />
      <div className="row">
        <label className="grow">
          Gift
          <input name="title" placeholder="e.g. Cozy socks" required maxLength={200} />
        </label>
        <HolidaySelect holidays={holidays} defaultValue={defaultHolidayId ?? ""} />
        <label>
          Price
          <input name="price" inputMode="decimal" placeholder="$0.00" />
        </label>
        <label>
          Status
          <select name="status" defaultValue="idea">
            <option value="idea">Idea</option>
            <option value="bought">Bought</option>
            <option value="wrapped">Wrapped</option>
            <option value="given">Given</option>
          </select>
        </label>
      </div>
      <div className="row">
        <label className="grow">
          Notes (optional)
          <input name="notes" placeholder="Where to buy, size, colour…" maxLength={1000} />
        </label>
        <button className="btn primary" disabled={pending}>
          {pending ? "Adding…" : "Add gift"}
        </button>
      </div>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}
