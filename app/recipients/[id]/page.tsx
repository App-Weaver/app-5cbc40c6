import { notFound } from "next/navigation";
import { RecipientWorkspace } from "@/components/RecipientWorkspace";
import { requireUser } from "@/lib/auth";
import {
  getRecipient,
  listGroups,
  listHolidays,
  listTodosForRecipient,
} from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function RecipientPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ holiday?: string }>;
}) {
  const user = await requireUser();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [data, groups, holidays, todos] = await Promise.all([
    getRecipient(user.id, id),
    listGroups(user.id),
    listHolidays(user.id),
    listTodosForRecipient(user.id, id),
  ]);
  if (!data) notFound();

  return (
    <RecipientWorkspace
      recipient={data.recipient}
      gifts={data.gifts}
      groups={groups}
      holidays={holidays}
      todos={todos}
      initialHolidayId={typeof query.holiday === "string" ? query.holiday : null}
    />
  );
}
