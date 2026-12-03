"use client";

import { setGiftStatus } from "@/app/actions";
import type { GiftStatus } from "@/lib/data";

export function StatusSelect({ id, status }: { id: string; status: GiftStatus }) {
  return (
    <form action={setGiftStatus}>
      <input type="hidden" name="id" value={id} />
      <select
        name="status"
        defaultValue={status}
        aria-label="Gift status"
        className={`status status-${status}`}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
      >
        <option value="idea">Idea</option>
        <option value="bought">Bought</option>
        <option value="wrapped">Wrapped</option>
        <option value="given">Given</option>
      </select>
    </form>
  );
}
