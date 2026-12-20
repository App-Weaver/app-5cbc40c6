"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { addTodo, deleteTodo, toggleTodo, updateTodo } from "@/app/actions";
import type { GiftOption, Todo } from "@/lib/data";
import { formatDate, relativeDateLabel } from "@/lib/dates";

export type TodoRecipientOption = {
  id: string;
  name: string;
  gift_exchange_date: string | null;
};

export function TodoSection({
  todos,
  recipients,
  gifts,
  fixedRecipient,
  title = "To-do list",
}: {
  todos: Todo[];
  recipients: TodoRecipientOption[];
  gifts: GiftOption[];
  fixedRecipient?: TodoRecipientOption;
  title?: string;
}) {
  const openCount = todos.filter((t) => !t.completed).length;

  return (
    <section className="card todo-section animate-in">
      <div className="row between">
        <h2>{title}</h2>
        <span className="pill">
          {todos.length === 0
            ? "0 items"
            : openCount === 0
              ? "All done"
              : `${openCount} to do`}
        </span>
      </div>

      <AddTodoForm
        recipients={recipients}
        gifts={gifts}
        fixedRecipient={fixedRecipient}
      />

      {todos.length === 0 ? (
        <p className="muted small todo-empty">
          {fixedRecipient
            ? `No to-dos for ${fixedRecipient.name} yet. Add a reminder above.`
            : "No to-dos yet. Add wrapping, shipping, or shopping reminders above."}
        </p>
      ) : (
        <ul className="todo-list">
          {todos.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              recipients={recipients}
              gifts={gifts}
              fixedRecipient={fixedRecipient}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function AddTodoForm({
  recipients,
  gifts,
  fixedRecipient,
}: {
  recipients: TodoRecipientOption[];
  gifts: GiftOption[];
  fixedRecipient?: TodoRecipientOption;
}) {
  const [state, action, pending] = useActionState(addTodo, undefined);
  const [title, setTitle] = useState("");
  const [recipientId, setRecipientId] = useState(fixedRecipient?.id ?? "");
  const [giftId, setGiftId] = useState("");
  const [deadline, setDeadline] = useState(fixedRecipient?.gift_exchange_date ?? "");
  const [deadlineTouched, setDeadlineTouched] = useState(false);

  // Sync default deadline when fixedRecipient's exchange date changes (e.g. after editing recipient details)
  useEffect(() => {
    if (fixedRecipient && !deadlineTouched) {
      setDeadline(fixedRecipient.gift_exchange_date ?? "");
    }
  }, [fixedRecipient, fixedRecipient?.gift_exchange_date, deadlineTouched]);

  useEffect(() => {
    if (state?.ok) {
      setTitle("");
      setGiftId("");
      setDeadlineTouched(false);
      if (fixedRecipient) {
        setRecipientId(fixedRecipient.id);
        setDeadline(fixedRecipient.gift_exchange_date ?? "");
      } else {
        setRecipientId("");
        setDeadline("");
      }
    }
  }, [state?.ok, fixedRecipient]);

  const effectiveRecipientId = fixedRecipient ? fixedRecipient.id : recipientId;
  const availableGifts = effectiveRecipientId
    ? gifts.filter((g) => g.recipient_id === effectiveRecipientId)
    : gifts;

  const selectedRecipient = fixedRecipient
    ?? recipients.find((r) => r.id === effectiveRecipientId)
    ?? null;

  function handleRecipientChange(nextId: string) {
    setRecipientId(nextId);
    if (giftId) {
      const g = gifts.find((item) => item.id === giftId);
      if (!g || g.recipient_id !== nextId) setGiftId("");
    }
    if (!deadlineTouched) {
      const nextRecipient = recipients.find((r) => r.id === nextId);
      setDeadline(nextRecipient?.gift_exchange_date ?? "");
    }
  }

  function handleGiftChange(nextGiftId: string) {
    setGiftId(nextGiftId);
    if (!fixedRecipient && nextGiftId) {
      const g = gifts.find((item) => item.id === nextGiftId);
      if (g) {
        setRecipientId(g.recipient_id);
        if (!deadlineTouched) {
          const r = recipients.find((item) => item.id === g.recipient_id);
          setDeadline(r?.gift_exchange_date ?? "");
        }
      }
    }
  }

  const autoMatchedDate =
    !deadlineTouched &&
    selectedRecipient?.gift_exchange_date &&
    deadline === selectedRecipient.gift_exchange_date;

  return (
    <form action={action} className="inline-form todo-add-form">
      {fixedRecipient && <input type="hidden" name="recipientId" value={fixedRecipient.id} />}
      <div className="row">
        <label className="grow">
          To-do
          <input
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              fixedRecipient
                ? `e.g. Wrap ${fixedRecipient.name}'s gift`
                : "e.g. Order wrapping paper, ship Grandma's parcel"
            }
            required
            maxLength={200}
          />
        </label>

        {!fixedRecipient && recipients.length > 0 && (
          <label>
            Person (optional)
            <select
              name="recipientId"
              value={recipientId}
              onChange={(e) => handleRecipientChange(e.target.value)}
            >
              <option value="">No person</option>
              {recipients.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                  {r.gift_exchange_date ? ` (${formatDate(r.gift_exchange_date)})` : ""}
                </option>
              ))}
            </select>
          </label>
        )}

        {availableGifts.length > 0 && (
          <label>
            Gift (optional)
            <select
              name="giftId"
              value={giftId}
              onChange={(e) => handleGiftChange(e.target.value)}
            >
              <option value="">No gift</option>
              {availableGifts.map((g) => (
                <option key={g.id} value={g.id}>
                  {effectiveRecipientId ? g.title : `${g.title} — ${g.recipient_name}`}
                </option>
              ))}
            </select>
          </label>
        )}

        <label>
          Deadline
          <input
            name="deadline"
            type="date"
            value={deadline}
            onChange={(e) => {
              setDeadline(e.target.value);
              setDeadlineTouched(true);
            }}
          />
        </label>

        <button className="btn primary" disabled={pending}>
          {pending ? "Adding…" : "Add to-do"}
        </button>
      </div>
      {autoMatchedDate && (
        <p className="muted small">
          Deadline defaults to {selectedRecipient.name}&apos;s gift exchange date ({formatDate(selectedRecipient.gift_exchange_date)}).
        </p>
      )}
      {state?.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}

function TodoItem({
  todo,
  recipients,
  gifts,
  fixedRecipient,
}: {
  todo: Todo;
  recipients: TodoRecipientOption[];
  gifts: GiftOption[];
  fixedRecipient?: TodoRecipientOption;
}) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(updateTodo, undefined);
  const [editRecipientId, setEditRecipientId] = useState(todo.recipient_id ?? "");
  const [editGiftId, setEditGiftId] = useState(todo.gift_id ?? "");
  const [editDeadline, setEditDeadline] = useState(todo.deadline ?? "");
  const [editDeadlineTouched, setEditDeadlineTouched] = useState(false);

  useEffect(() => {
    if (state?.ok) setEditing(false);
  }, [state?.ok]);

  function startEdit() {
    setEditRecipientId(fixedRecipient ? fixedRecipient.id : (todo.recipient_id ?? ""));
    setEditGiftId(todo.gift_id ?? "");
    setEditDeadline(todo.deadline ?? "");
    setEditDeadlineTouched(false);
    setEditing(true);
  }

  if (editing) {
    const effectiveRecipientId = fixedRecipient ? fixedRecipient.id : editRecipientId;
    const availableGifts = effectiveRecipientId
      ? gifts.filter((g) => g.recipient_id === effectiveRecipientId)
      : gifts;

    return (
      <li className="todo editing animate-in">
        <form action={action} className="inline-form grow">
          <input type="hidden" name="id" value={todo.id} />
          {fixedRecipient && <input type="hidden" name="recipientId" value={fixedRecipient.id} />}
          <div className="row">
            <label className="grow">
              To-do
              <input name="title" defaultValue={todo.title} required maxLength={200} autoFocus />
            </label>
            {!fixedRecipient && recipients.length > 0 && (
              <label>
                Person
                <select
                  name="recipientId"
                  value={editRecipientId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setEditRecipientId(nextId);
                    if (editGiftId) {
                      const g = gifts.find((item) => item.id === editGiftId);
                      if (!g || g.recipient_id !== nextId) setEditGiftId("");
                    }
                    if (!editDeadlineTouched) {
                      const r = recipients.find((item) => item.id === nextId);
                      if (r?.gift_exchange_date) setEditDeadline(r.gift_exchange_date);
                    }
                  }}
                >
                  <option value="">No person</option>
                  {recipients.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </label>
            )}
            {availableGifts.length > 0 && (
              <label>
                Gift
                <select
                  name="giftId"
                  value={editGiftId}
                  onChange={(e) => {
                    const nextGiftId = e.target.value;
                    setEditGiftId(nextGiftId);
                    if (!fixedRecipient && nextGiftId) {
                      const g = gifts.find((item) => item.id === nextGiftId);
                      if (g) {
                        setEditRecipientId(g.recipient_id);
                        if (!editDeadlineTouched) {
                          const r = recipients.find((item) => item.id === g.recipient_id);
                          if (r?.gift_exchange_date) setEditDeadline(r.gift_exchange_date);
                        }
                      }
                    }
                  }}
                >
                  <option value="">No gift</option>
                  {availableGifts.map((g) => (
                    <option key={g.id} value={g.id}>
                      {effectiveRecipientId ? g.title : `${g.title} — ${g.recipient_name}`}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Deadline
              <input
                name="deadline"
                type="date"
                value={editDeadline}
                onChange={(e) => {
                  setEditDeadline(e.target.value);
                  setEditDeadlineTouched(true);
                }}
              />
            </label>
          </div>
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

  const deadlineInfo = todo.deadline ? relativeDateLabel(todo.deadline, "overdue") : null;

  return (
    <li className={`todo${todo.completed ? " completed" : ""}`}>
      <form action={toggleTodo}>
        <input type="hidden" name="id" value={todo.id} />
        <button
          type="submit"
          className={`todo-check${todo.completed ? " checked" : ""}`}
          aria-label={todo.completed ? `Mark "${todo.title}" incomplete` : `Mark "${todo.title}" complete`}
          aria-pressed={todo.completed}
        >
          {todo.completed && <span aria-hidden>✓</span>}
        </button>
      </form>

      <div className="grow todo-content">
        <span className="todo-title">{todo.title}</span>
        <div className="todo-meta">
          {!fixedRecipient && todo.recipient_id && todo.recipient_name && (
            <Link href={`/recipients/${todo.recipient_id}`} className="tag tag-person">
              👤 {todo.recipient_name}
            </Link>
          )}
          {todo.gift_id && todo.gift_title && (
            <span className="tag tag-gift">🎁 {todo.gift_title}</span>
          )}
          {todo.deadline && deadlineInfo && (
            <span
              className={`tag tag-date${
                todo.completed ? "" : ` urgency-${deadlineInfo.urgency}`
              }`}
            >
              📅 {formatDate(todo.deadline)}
              {!todo.completed && ` · ${deadlineInfo.label}`}
            </span>
          )}
        </div>
      </div>

      <div className="todo-actions">
        <button
          type="button"
          className="btn ghost small"
          onClick={startEdit}
          aria-label={`Edit ${todo.title}`}
        >
          Edit
        </button>
        <form action={deleteTodo}>
          <input type="hidden" name="id" value={todo.id} />
          <button className="btn ghost danger small" aria-label={`Delete ${todo.title}`}>
            ✕
          </button>
        </form>
      </div>
    </li>
  );
}
