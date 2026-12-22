"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { STATUSES, type GiftStatus } from "@/lib/data";
import { parseDate } from "@/lib/dates";
import { parseMoney } from "@/lib/money";

export type FormState = { error?: string; ok?: number } | undefined;

function text(form: FormData, key: string, max: number) {
  const v = String(form.get(key) ?? "").trim();
  return v.slice(0, max);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function uuidOrNull(form: FormData, key: string) {
  const v = String(form.get(key) ?? "");
  return UUID.test(v) ? v : null;
}

function groupId(form: FormData) {
  return uuidOrNull(form, "groupId");
}

function authError(error: unknown) {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

export async function signUp(_prev: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name", 100);
  const email = text(form, "email", 254);
  const password = String(form.get("password") ?? "");
  if (!name || !email || !password) return { error: "Name, email and password are required." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  const { error } = await getAuth().signUp.email({ name, email, password });
  if (error) return { error: authError(error) };
  redirect("/dashboard");
}

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email", 254);
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Email and password are required." };
  const { error } = await getAuth().signIn.email({ email, password });
  if (error) return { error: authError(error) };
  redirect("/dashboard");
}

async function requestOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

export async function signInWithGoogle(): Promise<FormState> {
  const origin = await requestOrigin();
  const { data, error } = await getAuth().signIn.social({
    provider: "google",
    callbackURL: `${origin}/dashboard`,
    errorCallbackURL: `${origin}/auth/sign-in?error=google`,
  });
  if (error || !data?.url) return { error: error ? authError(error) : "Couldn't start Google sign-in. Please try again." };
  redirect(data.url);
}

export async function signOut() {
  await getAuth().signOut();
  redirect("/");
}

export async function addHoliday(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = text(form, "name", 100);
  const exchangeDate = parseDate(form.get("giftExchangeDate"));
  if (!name) return { error: "Please enter a holiday name." };
  if (exchangeDate === "invalid") return { error: "Gift giving deadline must be a valid date." };
  const sql = await db();
  await sql`
    INSERT INTO holidays (user_id, name, gift_exchange_date)
    VALUES (${user.id}, ${name}, ${exchangeDate})`;
  revalidatePath("/dashboard");
  revalidatePath("/recipients/[id]", "page");
  return { ok: Date.now() };
}

export async function updateHoliday(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = uuidOrNull(form, "id");
  const name = text(form, "name", 100);
  const exchangeDate = parseDate(form.get("giftExchangeDate"));
  if (!id) return { error: "Holiday not found." };
  if (!name) return { error: "Please enter a holiday name." };
  if (exchangeDate === "invalid") return { error: "Gift giving deadline must be a valid date." };
  const sql = await db();
  const rows = await sql`
    UPDATE holidays SET name = ${name}, gift_exchange_date = ${exchangeDate}
    WHERE id = ${id} AND user_id = ${user.id}
    RETURNING id`;
  if (rows.length === 0) return { error: "Holiday not found." };
  revalidatePath("/dashboard");
  revalidatePath("/recipients/[id]", "page");
  return { ok: Date.now() };
}

export async function deleteHoliday(form: FormData) {
  const user = await requireUser();
  const id = uuidOrNull(form, "id");
  if (!id) return;
  const sql = await db();
  await sql`DELETE FROM holidays WHERE id = ${id} AND user_id = ${user.id}`;
  revalidatePath("/dashboard");
  revalidatePath("/recipients/[id]", "page");
}

export async function addRecipient(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = text(form, "name", 100);
  const budget = parseMoney(form.get("budget"));
  if (!name) return { error: "Please enter a name." };
  if (Number.isNaN(budget)) return { error: "Budget must be a valid amount, like 50 or 49.99." };
  const group = groupId(form);
  const sql = await db();
  await sql`
    INSERT INTO recipients (user_id, name, budget_cents, group_id)
    VALUES (${user.id}, ${name}, ${budget},
      (SELECT id FROM recipient_groups WHERE id = ${group} AND user_id = ${user.id}))`;
  revalidatePath("/dashboard");
  return { ok: Date.now() };
}

export async function updateRecipient(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const name = text(form, "name", 100);
  const budget = parseMoney(form.get("budget"));
  if (!name) return { error: "Please enter a name." };
  if (Number.isNaN(budget)) return { error: "Budget must be a valid amount, like 50 or 49.99." };
  const group = groupId(form);
  const sql = await db();
  await sql`
    UPDATE recipients SET name = ${name}, budget_cents = ${budget},
      group_id = (SELECT id FROM recipient_groups WHERE id = ${group} AND user_id = ${user.id})
    WHERE id = ${id} AND user_id = ${user.id}`;
  revalidatePath(`/recipients/${id}`);
  revalidatePath("/dashboard");
  return { ok: Date.now() };
}

export async function deleteRecipient(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const sql = await db();
  await sql`DELETE FROM recipients WHERE id = ${id} AND user_id = ${user.id}`;
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function addGift(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const recipientId = String(form.get("recipientId") ?? "");
  const holidayId = uuidOrNull(form, "holidayId");
  const title = text(form, "title", 200);
  const price = parseMoney(form.get("price")) ?? 0;
  const status = String(form.get("status") ?? "idea") as GiftStatus;
  const notes = text(form, "notes", 1000) || null;
  if (!title) return { error: "Please describe the gift." };
  if (Number.isNaN(price)) return { error: "Price must be a valid amount, like 25 or 24.99." };
  if (!STATUSES.includes(status)) return { error: "Invalid status." };
  const sql = await db();
  const rows = await sql`
    INSERT INTO gifts (user_id, recipient_id, holiday_id, title, price_cents, status, notes)
    SELECT ${user.id}, r.id,
      (SELECT id FROM holidays WHERE id = ${holidayId} AND user_id = ${user.id}),
      ${title}, ${price}, ${status}, ${notes}
    FROM recipients r WHERE r.id = ${recipientId} AND r.user_id = ${user.id}
    RETURNING id`;
  if (rows.length === 0) return { error: "Recipient not found." };
  revalidatePath(`/recipients/${recipientId}`);
  revalidatePath("/dashboard");
  return { ok: Date.now() };
}

export async function setGiftStatus(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "") as GiftStatus;
  if (!STATUSES.includes(status)) return;
  const sql = await db();
  const rows = await sql`
    UPDATE gifts SET status = ${status} WHERE id = ${id} AND user_id = ${user.id} RETURNING recipient_id`;
  if (rows[0]) revalidatePath(`/recipients/${rows[0].recipient_id}`);
  revalidatePath("/dashboard");
}

export async function deleteGift(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const sql = await db();
  const rows = await sql`DELETE FROM gifts WHERE id = ${id} AND user_id = ${user.id} RETURNING recipient_id`;
  if (rows[0]) revalidatePath(`/recipients/${rows[0].recipient_id}`);
  revalidatePath("/dashboard");
}

export async function updateGift(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const holidayId = uuidOrNull(form, "holidayId");
  const title = text(form, "title", 200);
  const price = parseMoney(form.get("price")) ?? 0;
  const status = String(form.get("status") ?? "idea") as GiftStatus;
  const notes = text(form, "notes", 1000) || null;
  if (!title) return { error: "Please describe the gift." };
  if (Number.isNaN(price)) return { error: "Price must be a valid amount, like 25 or 24.99." };
  if (!STATUSES.includes(status)) return { error: "Invalid status." };
  const sql = await db();
  const rows = await sql`
    UPDATE gifts
    SET title = ${title}, price_cents = ${price}, status = ${status}, notes = ${notes},
      holiday_id = (SELECT id FROM holidays WHERE id = ${holidayId} AND user_id = ${user.id})
    WHERE id = ${id} AND user_id = ${user.id}
    RETURNING recipient_id`;
  if (rows.length === 0) return { error: "Gift not found." };
  revalidatePath(`/recipients/${rows[0].recipient_id}`);
  revalidatePath("/dashboard");
  return { ok: Date.now() };
}

export async function addGroup(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = text(form, "name", 100);
  if (!name) return { error: "Please enter a group name." };
  const sql = await db();
  await sql`INSERT INTO recipient_groups (user_id, name) VALUES (${user.id}, ${name})`;
  revalidatePath("/dashboard");
  return { ok: Date.now() };
}

export async function renameGroup(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = groupId(form);
  const name = text(form, "name", 100);
  if (!id) return { error: "Group not found." };
  if (!name) return { error: "Please enter a group name." };
  const sql = await db();
  const rows = await sql`
    UPDATE recipient_groups SET name = ${name} WHERE id = ${id} AND user_id = ${user.id} RETURNING id`;
  if (rows.length === 0) return { error: "Group not found." };
  revalidatePath("/dashboard");
  return { ok: Date.now() };
}

export async function deleteGroup(form: FormData) {
  const user = await requireUser();
  const id = groupId(form);
  if (!id) return;
  const sql = await db();
  await sql`DELETE FROM recipient_groups WHERE id = ${id} AND user_id = ${user.id}`;
  revalidatePath("/dashboard");
}

async function resolveTodoLinks(
  userId: string,
  rawRecipientId: string | null,
  rawGiftId: string | null,
  rawHolidayId: string | null,
): Promise<
  | { recipientId: string | null; giftId: string | null; holidayId: string | null; holidayDate: string | null }
  | { error: string }
> {
  const sql = await db();
  let recipientId: string | null = null;
  let giftId: string | null = null;
  let holidayId: string | null = null;
  let holidayDate: string | null = null;

  if (rawGiftId) {
    const [gift] = await sql`
      SELECT g.id, g.recipient_id, g.holiday_id,
        to_char(h.gift_exchange_date, 'YYYY-MM-DD') AS holiday_date
      FROM gifts g
      LEFT JOIN holidays h ON h.id = g.holiday_id AND h.user_id = g.user_id
      WHERE g.id = ${rawGiftId} AND g.user_id = ${userId}`;
    if (!gift) return { error: "Gift not found." };
    giftId = gift.id as string;
    recipientId = gift.recipient_id as string;
    holidayId = (gift.holiday_id as string | null) ?? null;
    holidayDate = (gift.holiday_date as string | null) ?? null;
  } else if (rawRecipientId) {
    const [recipient] = await sql`
      SELECT id FROM recipients WHERE id = ${rawRecipientId} AND user_id = ${userId}`;
    if (!recipient) return { error: "Person not found." };
    recipientId = recipient.id as string;
  }

  if (rawHolidayId && (!giftId || !holidayId)) {
    const [holiday] = await sql`
      SELECT id, to_char(gift_exchange_date, 'YYYY-MM-DD') AS holiday_date
      FROM holidays WHERE id = ${rawHolidayId} AND user_id = ${userId}`;
    if (!holiday) return { error: "Holiday not found." };
    holidayId = holiday.id as string;
    holidayDate = (holiday.holiday_date as string | null) ?? null;
  }

  return { recipientId, giftId, holidayId, holidayDate };
}

export async function addTodo(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const title = text(form, "title", 200);
  if (!title) return { error: "Please enter a to-do." };
  const deadlineRaw = form.get("deadline");
  const parsedDeadline = parseDate(deadlineRaw);
  if (parsedDeadline === "invalid") return { error: "Deadline must be a valid date." };

  const links = await resolveTodoLinks(
    user.id,
    uuidOrNull(form, "recipientId"),
    uuidOrNull(form, "giftId"),
    uuidOrNull(form, "holidayId"),
  );
  if ("error" in links) return { error: links.error };

  const deadline = deadlineRaw === null ? links.holidayDate : parsedDeadline;
  const sql = await db();
  await sql`
    INSERT INTO todos (user_id, title, deadline, recipient_id, gift_id, holiday_id)
    VALUES (${user.id}, ${title}, ${deadline}, ${links.recipientId}, ${links.giftId}, ${links.holidayId})`;
  revalidatePath("/dashboard");
  if (links.recipientId) revalidatePath(`/recipients/${links.recipientId}`);
  return { ok: Date.now() };
}

export async function toggleTodo(form: FormData) {
  const user = await requireUser();
  const id = uuidOrNull(form, "id");
  if (!id) return;
  const sql = await db();
  const rows = await sql`
    UPDATE todos SET completed = NOT completed
    WHERE id = ${id} AND user_id = ${user.id}
    RETURNING recipient_id`;
  if (rows[0]?.recipient_id) revalidatePath(`/recipients/${rows[0].recipient_id}`);
  revalidatePath("/dashboard");
}

export async function updateTodo(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = uuidOrNull(form, "id");
  if (!id) return { error: "To-do not found." };
  const title = text(form, "title", 200);
  if (!title) return { error: "Please enter a to-do." };
  const parsedDeadline = parseDate(form.get("deadline"));
  if (parsedDeadline === "invalid") return { error: "Deadline must be a valid date." };

  const links = await resolveTodoLinks(
    user.id,
    uuidOrNull(form, "recipientId"),
    uuidOrNull(form, "giftId"),
    uuidOrNull(form, "holidayId"),
  );
  if ("error" in links) return { error: links.error };

  const sql = await db();
  const [prev] = await sql`
    SELECT recipient_id FROM todos WHERE id = ${id} AND user_id = ${user.id}`;
  if (!prev) return { error: "To-do not found." };

  await sql`
    UPDATE todos
    SET title = ${title}, deadline = ${parsedDeadline},
      recipient_id = ${links.recipientId}, gift_id = ${links.giftId}, holiday_id = ${links.holidayId}
    WHERE id = ${id} AND user_id = ${user.id}`;
  revalidatePath("/dashboard");
  if (prev.recipient_id) revalidatePath(`/recipients/${prev.recipient_id}`);
  if (links.recipientId && links.recipientId !== prev.recipient_id) {
    revalidatePath(`/recipients/${links.recipientId}`);
  }
  return { ok: Date.now() };
}

export async function deleteTodo(form: FormData) {
  const user = await requireUser();
  const id = uuidOrNull(form, "id");
  if (!id) return;
  const sql = await db();
  const rows = await sql`
    DELETE FROM todos WHERE id = ${id} AND user_id = ${user.id}
    RETURNING recipient_id`;
  if (rows[0]?.recipient_id) revalidatePath(`/recipients/${rows[0].recipient_id}`);
  revalidatePath("/dashboard");
}
