"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { addTodo, deleteTodo, toggleTodo, updateTodo } from "@/app/actions";
import type { GiftOption, Holiday, Todo } from "@/lib/data";
import { formatDate, relativeDateLabel } from "@/lib/dates";

export type TodoRecipientOption = {
  id: string;
  name: string;
};

export function TodoSection({
  todos,
  recipients,
  gifts,
  holidays,
  fixedRecipient,
  defaultHolidayId,
  title = "To-dos",
}: {
  todos: Todo[];
  recipients: TodoRecipientOption[];
  gifts: GiftOption[];
  holidays: Holiday[];
  fixedRecipient?: TodoRecipientOption;
  defaultHolidayId?: string | null;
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
        holidays={holidays}
        fixedRecipient={fixedRecipient}
        defaultHolidayId={defaultHolidayId}
      />

      {todos.length === 0 ? (
        <p className="muted small todo-empty">
          {fixedRecipient
            ? `No to-dos for ${fixedRecipient.name} yet.`
            : "No to-dos yet. Add a wrapping, shipping, or shopping reminder above."}
        </p>
      ) : (
        <ul className="todo-list">
          {todos.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              recipients={recipients}
              gifts={gifts}
              holidays={holidays}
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
  holidays,
  fixedRecipient,
  defaultHolidayId,
}: {
  recipients: TodoRecipientOption[];
  gifts: GiftOption[];
  holidays: Holiday[];
  fixedRecipient?: TodoRecipientOption;
  defaultHolidayId?: string | null;
}) {
  const [state, action, pending] = useActionState(addTodo, undefined);
  const initialHoliday = holidays.find((h) => h.id === defaultHolidayId) ?? null;
  const [title, setTitle] = useState("");
  const [recipientId, setRecipientId] = useState(fixedRecipient?.id ?? "");
  const [holidayId, setHolidayId] = useState(initialHoliday?.id ?? "");
  const [giftId, setGiftId] = useState("");
  const [deadline, setDeadline] = useState(initialHoliday?.gift_exchange_date ?? "");
  const [deadlineTouched, setDeadlineTouched] = useState(false);
  const [showOptions, setShowOptions] = useState(Boolean(defaultHolidayId || fixedRecipient));

  // Sync default holiday & deadline when parent holiday filter changes
  useEffect(() => {
    const h = holidays.find((item) => item.id === defaultHolidayId) ?? null;
    setHolidayId(h?.id ?? "");
    if (!deadlineTouched) {
      setDeadline(h?.gift_exchange_date ?? "");
    }
  }, [defaultHolidayId, holidays, deadlineTouched]);

  useEffect(() => {
    if (state?.ok) {
      const h = holidays.find((item) => item.id === defaultHolidayId) ?? null;
      setTitle("");
      setGiftId("");
      setDeadlineTouched(false);
      setHolidayId(h?.id ?? "");
      setDeadline(h?.gift_exchange_date ?? "");
      if (!fixedRecipient) setRecipientId("");
    }
  }, [state?.ok, fixedRecipient, defaultHolidayId, holidays]);

  const effectiveRecipientId = fixedRecipient ? fixedRecipient.id : recipientId;
  const availableGifts = gifts.filter((g) => {
    if (effectiveRecipientId && g.recipient_id !== effectiveRecipientId) return false;
    if (holidayId && g.holiday_id && g.holiday_id !== holidayId) return false;
    return true;
  });

  const selectedHoliday = holidays.find((h) => h.id === holidayId) ?? null;

  function handleHolidayChange(nextId: string) {
    setHolidayId(nextId);
    if (!deadlineTouched) {
      const nextHoliday = holidays.find((h) => h.id === nextId);
      setDeadline(nextHoliday?.gift_exchange_date ?? "");
    }
  }

  function handleRecipientChange(nextId: string) {
    setRecipientId(nextId);
    if (giftId) {
      const g = gifts.find((item) => item.id === giftId);
      if (!g || g.recipient_id !== nextId) setGiftId("");
    }
  }

  function handleGiftChange(nextGiftId: string) {
    setGiftId(nextGiftId);
    if (nextGiftId) {
      const g = gifts.find((item) => item.id === nextGiftId);
      if (g) {
        if (!fixedRecipient) setRecipientId(g.recipient_id);
        if (g.holiday_id) {
          setHolidayId(g.holiday_id);
          if (!deadlineTouched) {
            const h = holidays.find((item) => item.id === g.holiday_id);
            setDeadline(h?.gift_exchange_date ?? "");
          }
        }
      }
    }
  }

  const autoMatchedDate =
    !deadlineTouched &&
    selectedHoliday?.gift_exchange_date &&
    deadline === selectedHoliday.gift_exchange_date;

  return (
    <form action={action} className="inline-form todo-add-form">
      {fixedRecipient && <input type="hidden" name="recipientId" value={fixedRecipient.id} />}
      <div className="row todo-primary-row">
        <input
          name="title"
          className="grow"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onFocus={() => setShowOptions(true)}
          placeholder={
            fixedRecipient
              ? `Add a to-do for ${fixedRecipient.name}…`
              : "Add a to-do…"
          }
          aria-label="New to-do"
          required
          maxLength={200}
        />
        <button
          type="button"
          className="btn ghost small"
          onClick={() => setShowOptions((v) => !v)}
          aria-expanded={showOptions}
        >
          {showOptions ? "Hide options" : "Options"}
        </button>
        <button className="btn primary" disabled={pending}>
          {pending ? "Adding…" : "Add"}
        </button>
      </div>

      {showOptions && (
        <div className="todo-options-grid animate-in">
          {holidays.length > 0 && (
            <label>
              Holiday
              <select
                name="holidayId"
                value={holidayId}
                onChange={(e) => handleHolidayChange(e.target.value)}
              >
                <option value="">No holiday</option>
                {holidays.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                    {h.gift_exchange_date ? ` (${formatDate(h.gift_exchange_date)})` : ""}
                  </option>
                ))}
              </select>
            </label>
          )}

          {!fixedRecipient && recipients.length > 0 && (
            <label>
              Person
              <select
                name="recipientId"
                value={recipientId}
                onChange={(e) => handleRecipientChange(e.target.value)}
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
        </div>
      )}

      {!showOptions && (
        <>
          {holidayId && <input type="hidden" name="holidayId" value={holidayId} />}
          {deadline && <input type="hidden" name="deadline" value={deadline} />}
        </>
      )}

      {showOptions && autoMatchedDate && (
        <p className="muted small">
          Deadline matches {selectedHoliday.name}&apos;s deadline ({formatDate(selectedHoliday.gift_exchange_date)}).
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
  holidays,
  fixedRecipient,
}: {
  todo: Todo;
  recipients: TodoRecipientOption[];
  gifts: GiftOption[];
  holidays: Holiday[];
  fixedRecipient?: TodoRecipientOption;
}) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(updateTodo, undefined);
  const [editRecipientId, setEditRecipientId] = useState(todo.recipient_id ?? "");
  const [editHolidayId, setEditHolidayId] = useState(todo.holiday_id ?? "");
  const [editGiftId, setEditGiftId] = useState(todo.gift_id ?? "");
  const [editDeadline, setEditDeadline] = useState(todo.deadline ?? "");
  const [editDeadlineTouched, setEditDeadlineTouched] = useState(false);

  useEffect(() => {
    if (state?.ok) setEditing(false);
  }, [state?.ok]);

  function startEdit() {
    setEditRecipientId(fixedRecipient ? fixedRecipient.id : (todo.recipient_id ?? ""));
    setEditHolidayId(todo.holiday_id ?? "");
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
          <label>
            To-do
            <input name="title" defaultValue={todo.title} required maxLength={200} autoFocus />
          </label>
          <div className="todo-options-grid">
            {holidays.length > 0 && (
              <label>
                Holiday
                <select
                  name="holidayId"
                  value={editHolidayId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setEditHolidayId(nextId);
                    if (!editDeadlineTouched) {
                      const h = holidays.find((item) => item.id === nextId);
                      if (h?.gift_exchange_date) setEditDeadline(h.gift_exchange_date);
                    }
                  }}
                >
                  <option value="">No holiday</option>
                  {holidays.map((h) => (
                    <option key={h.id} value={h.id}>{h.name}</option>
                  ))}
                </select>
              </label>
            )}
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
                    if (nextGiftId) {
                      const g = gifts.find((item) => item.id === nextGiftId);
                      if (g) {
                        if (!fixedRecipient) setEditRecipientId(g.recipient_id);
                        if (g.holiday_id) {
                          setEditHolidayId(g.holiday_id);
                          if (!editDeadlineTouched) {
                            const h = holidays.find((item) => item.id === g.holiday_id);
                            if (h?.gift_exchange_date) setEditDeadline(h.gift_exchange_date);
                          }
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
          {todo.holiday_name && (
            <span className="tag tag-holiday">🗓️ {todo.holiday_name}</span>
          )}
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
