import "server-only";
import { db } from "@/lib/db";

export const STATUSES = ["idea", "bought", "wrapped", "given"] as const;
export type GiftStatus = (typeof STATUSES)[number];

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
};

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
    SELECT id, name, budget_cents, group_id FROM recipients WHERE id = ${id} AND user_id = ${userId}`;
  if (!recipient) return null;
  const gifts = await sql`
    SELECT id, title, price_cents, status, notes FROM gifts
    WHERE recipient_id = ${id} AND user_id = ${userId}
    ORDER BY created_at`;
  return {
    recipient: recipient as { id: string; name: string; budget_cents: number | null; group_id: string | null },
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
