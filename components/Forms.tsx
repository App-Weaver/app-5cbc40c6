"use client";

import { useActionState, useEffect, useRef } from "react";
import { addGift, addRecipient, updateRecipient, type FormState } from "@/app/actions";

function useResetOnSuccess(state: FormState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state?.ok]);
  return ref;
}

export function AddRecipientForm() {
  const [state, action, pending] = useActionState(addRecipient, undefined);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={action} className="card inline-form">
      <h2>Add a person</h2>
      <div className="row">
        <label className="grow">
          Name
          <input name="name" placeholder="e.g. Grandma" required maxLength={100} />
        </label>
        <label>
          Budget (optional)
          <input name="budget" inputMode="decimal" placeholder="$50" />
        </label>
        <button className="btn primary" disabled={pending}>Add</button>
      </div>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}

export function EditRecipientForm({ id, name, budget }: { id: string; name: string; budget: string }) {
  const [state, action, pending] = useActionState(updateRecipient, undefined);
  return (
    <form action={action} className="card inline-form">
      <h2>Edit details</h2>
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
        <button className="btn" disabled={pending}>Save</button>
      </div>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      {state?.ok && !pending && <p className="success small">Saved.</p>}
    </form>
  );
}

export function AddGiftForm({ recipientId }: { recipientId: string }) {
  const [state, action, pending] = useActionState(addGift, undefined);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={action} className="card inline-form">
      <h2>Add a gift</h2>
      <input type="hidden" name="recipientId" value={recipientId} />
      <div className="row">
        <label className="grow">
          Gift
          <input name="title" placeholder="e.g. Cozy socks" required maxLength={200} />
        </label>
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
      <label>
        Notes (optional)
        <input name="notes" placeholder="Where to buy, size, colour…" maxLength={1000} />
      </label>
      <div className="row end">
        <button className="btn primary" disabled={pending}>Add gift</button>
      </div>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}
