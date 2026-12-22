import "server-only";
import { db } from "@/lib/db";

export const STATUSES = ["idea", "bought", "wrapped", "given"] as const;
export type GiftStatus = (typeof STATUSES)[number];

export type Holiday = {
  id: string;
  name: string;
  gift_exchange_date: string | null;
  gift_count: number;
  spent_cents: number;
  planned_cents: number;
};

export type RecipientSummary = {
  id: string;
  name: string;
  budget_cents: number | null;
  group_id: string | null;
  spent_cents: number;
  planned_cents: number;
  gift_count: number;
};

export type Gift = {
  id: string;
  title: string;
  price_cents: number;
  status: GiftStatus;
  notes: string | null;
  holiday_id: string | null;
  holiday_name: string | null;
};

export type GiftOption = {
  id: string;
  title: string;
  price_cents: number;
  status: GiftStatus;
  recipient_id: string;
  recipient_name: string;
  holiday_id: string | null;
  holiday_name: string | null;
};

export type Todo = {
  id: string;
  title: string;
  completed: boolean;
  deadline: string | null;
  recipient_id: string | null;
  recipient_name: string | null;
  gift_id: string | null;
  gift_title: string | null;
  holiday_id: string | null;
  holiday_name: string | null;
};

export async function listHolidays(userId: string): Promise<Holiday[]> {
  const sql = await db();
  const rows = await sql`
    SELECT h.id, h.name,
      to_char(h.gift_exchange_date, 'YYYY-MM-DD') AS gift_exchange_date,
      COUNT(g.id)::int AS gift_count,
      COALESCE(SUM(g.price_cents) FILTER (WHERE g.status <> 'idea'), 0)::int AS spent_cents,
      COALESCE(SUM(g.price_cents) FILTER (WHERE g.status = 'idea'), 0)::int AS planned_cents
    FROM holidays h
    LEFT JOIN gifts g ON g.holiday_id = h.id AND g.user_id = h.user_id
    WHERE h.user_id = ${userId}
    GROUP BY h.id
    ORDER BY h.gift_exchange_date ASC NULLS LAST, lower(h.name), h.created_at`;
  return rows as Holiday[];
}

export async function listRecipients(userId: string): Promise<RecipientSummary[]> {
  const sql = await db();
  const rows = await sql`
    SELECT r.id, r.name, r.budget_cents, r.group_id,
      COALESCE(SUM(g.price_cents) FILTER (WHERE g.status <> 'idea'), 0)::int AS spent_cents,
      COALESCE(SUM(g.price_cents) FILTER (WHERE g.status = 'idea'), 0)::int AS planned_cents,
      COUNT(g.id)::int AS gift_count
    FROM recipients r
    LEFT JOIN gifts g ON g.recipient_id = r.id AND g.user_id = r.user_id
    WHERE r.user_id = ${userId}
    GROUP BY r.id
    ORDER BY lower(r.name)`;
  return rows as RecipientSummary[];
}

export async function getRecipient(userId: string, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const sql = await db();
  const [recipient] = await sql`
    SELECT id, name, budget_cents, group_id
    FROM recipients WHERE id = ${id} AND user_id = ${userId}`;
  if (!recipient) return null;
  const gifts = await sql`
    SELECT g.id, g.title, g.price_cents, g.status, g.notes,
      g.holiday_id, h.name AS holiday_name
    FROM gifts g
    LEFT JOIN holidays h ON h.id = g.holiday_id AND h.user_id = g.user_id
    WHERE g.recipient_id = ${id} AND g.user_id = ${userId}
    ORDER BY g.created_at`;
  return {
    recipient: recipient as {
      id: string;
      name: string;
      budget_cents: number | null;
      group_id: string | null;
    },
    gifts: gifts as Gift[],
  };
}

export type Group = { id: string; name: string };

export async function listGroups(userId: string): Promise<Group[]> {
  const sql = await db();
  const rows = await sql`
    SELECT id, name FROM recipient_groups WHERE user_id = ${userId} ORDER BY lower(name), created_at`;
  return rows as Group[];
}

export async function listAllGifts(userId: string): Promise<GiftOption[]> {
  const sql = await db();
  const rows = await sql`
    SELECT g.id, g.title, g.price_cents, g.status,
      g.recipient_id, r.name AS recipient_name,
      g.holiday_id, h.name AS holiday_name
    FROM gifts g
    JOIN recipients r ON r.id = g.recipient_id AND r.user_id = g.user_id
    LEFT JOIN holidays h ON h.id = g.holiday_id AND h.user_id = g.user_id
    WHERE g.user_id = ${userId}
    ORDER BY lower(r.name), g.created_at`;
  return rows as GiftOption[];
}

export async function listTodos(userId: string): Promise<Todo[]> {
  const sql = await db();
  const rows = await sql`
    SELECT t.id, t.title, t.completed,
      to_char(t.deadline, 'YYYY-MM-DD') AS deadline,
      t.recipient_id,
      r.name AS recipient_name,
      t.gift_id,
      g.title AS gift_title,
      COALESCE(t.holiday_id, g.holiday_id) AS holiday_id,
      h.name AS holiday_name
    FROM todos t
    LEFT JOIN recipients r ON r.id = t.recipient_id AND r.user_id = t.user_id
    LEFT JOIN gifts g ON g.id = t.gift_id AND g.user_id = t.user_id
    LEFT JOIN holidays h ON h.id = COALESCE(t.holiday_id, g.holiday_id) AND h.user_id = t.user_id
    WHERE t.user_id = ${userId}
    ORDER BY t.completed ASC, t.deadline ASC NULLS LAST, t.created_at DESC`;
  return rows as Todo[];
}

export async function listTodosForRecipient(userId: string, recipientId: string): Promise<Todo[]> {
  if (!/^[0-9a-f-]{36}$/i.test(recipientId)) return [];
  const sql = await db();
  const rows = await sql`
    SELECT t.id, t.title, t.completed,
      to_char(t.deadline, 'YYYY-MM-DD') AS deadline,
      t.recipient_id,
      r.name AS recipient_name,
      t.gift_id,
      g.title AS gift_title,
      COALESCE(t.holiday_id, g.holiday_id) AS holiday_id,
      h.name AS holiday_name
    FROM todos t
    LEFT JOIN recipients r ON r.id = t.recipient_id AND r.user_id = t.user_id
    LEFT JOIN gifts g ON g.id = t.gift_id AND g.user_id = t.user_id
    LEFT JOIN holidays h ON h.id = COALESCE(t.holiday_id, g.holiday_id) AND h.user_id = t.user_id
    WHERE t.user_id = ${userId}
      AND (t.recipient_id = ${recipientId} OR g.recipient_id = ${recipientId})
    ORDER BY t.completed ASC, t.deadline ASC NULLS LAST, t.created_at DESC`;
  return rows as Todo[];
}
