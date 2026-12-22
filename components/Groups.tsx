"use client";

import { createContext, useActionState, useCallback, useContext, useEffect, useRef, useState } from "react";
import { addGroup, deleteGroup, renameGroup } from "@/app/actions";

const STORAGE_KEY = "sleigh-list:collapsed-groups";

type Ctx = {
  collapsed: Set<string>;
  toggle: (id: string) => void;
  setAll: (ids: string[], collapse: boolean) => void;
};

const GroupsContext = createContext<Ctx | null>(null);

function useGroups() {
  const ctx = useContext(GroupsContext);
  if (!ctx) throw new Error("GroupsProvider missing");
  return ctx;
}

export function GroupsProvider({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(saved)) setCollapsed(new Set(saved.filter((v) => typeof v === "string")));
    } catch {}
  }, []);

  const update = useCallback((fn: (prev: Set<string>) => Set<string>) => {
    setCollapsed((prev) => {
      const next = fn(prev);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
      } catch {}
      return next;
    });
  }, []);

  const toggle = useCallback(
    (id: string) =>
      update((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
    [update],
  );

  const setAll = useCallback(
    (ids: string[], collapse: boolean) =>
      update((prev) => {
        const next = new Set(prev);
        for (const id of ids) {
          if (collapse) next.add(id);
          else next.delete(id);
        }
        return next;
      }),
    [update],
  );

  return <GroupsContext.Provider value={{ collapsed, toggle, setAll }}>{children}</GroupsContext.Provider>;
}

export function ExpandCollapseAll({ ids }: { ids: string[] }) {
  const { collapsed, setAll } = useGroups();
  if (ids.length < 2) return null;
  const allCollapsed = ids.every((id) => collapsed.has(id));
  return (
    <button type="button" className="btn ghost small" onClick={() => setAll(ids, !allCollapsed)}>
      {allCollapsed ? "Expand all" : "Collapse all"}
    </button>
  );
}

export function GroupSection({
  id,
  title,
  summary,
  actions,
  children,
}: {
  id: string;
  title: string;
  summary: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { collapsed, toggle } = useGroups();
  const open = !collapsed.has(id);
  const bodyId = `group-body-${id}`;
  return (
    <section className={`group${open ? " open" : ""}`}>
      <button
        type="button"
        className="group-head"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => toggle(id)}
      >
        <span className="chevron" aria-hidden>▸</span>
        <span className="group-title">{title}</span>
        <span className="muted small group-summary">{summary}</span>
      </button>
      <div id={bodyId} hidden={!open} className="group-body">
        {children}
        {actions}
      </div>
    </section>
  );
}

export function GroupActions({ id, name }: { id: string; name: string }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(renameGroup, undefined);

  useEffect(() => {
    if (state?.ok) setEditing(false);
  }, [state?.ok]);

  if (editing) {
    return (
      <form action={action} className="row group-actions">
        <input type="hidden" name="groupId" value={id} />
        <label className="grow">
          Group name
          <input name="name" defaultValue={name} required maxLength={100} autoFocus />
        </label>
        <button type="button" className="btn ghost" onClick={() => setEditing(false)} disabled={pending}>
          Cancel
        </button>
        <button className="btn primary" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        {state?.error && <p className="error" role="alert">{state.error}</p>}
      </form>
    );
  }

  return (
    <div className="row end group-actions">
      <button type="button" className="btn ghost small" onClick={() => setEditing(true)}>
        Rename group
      </button>
      <form
        action={deleteGroup}
        onSubmit={(e) => {
          if (!confirm(`Delete the group "${name}"? People in it will be kept and moved to "No group".`)) {
            e.preventDefault();
          }
        }}
      >
        <input type="hidden" name="groupId" value={id} />
        <button className="btn ghost danger small">Delete group</button>
      </form>
    </div>
  );
}

export function AddGroupForm({ onSuccess }: { onSuccess?: () => void } = {}) {
  const [state, action, pending] = useActionState(addGroup, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      onSuccess?.();
    }
  }, [state?.ok, onSuccess]);
  return (
    <form ref={ref} action={action} className="card inline-form animate-in">
      <h3>Add a group</h3>
      <div className="row">
        <label className="grow">
          Group name
          <input name="name" placeholder="e.g. Family, Friends, Coworkers" required maxLength={100} autoFocus />
        </label>
        <button className="btn primary" disabled={pending}>
          {pending ? "Adding…" : "Add group"}
        </button>
      </div>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}
