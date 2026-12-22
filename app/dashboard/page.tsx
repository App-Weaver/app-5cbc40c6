import { DashboardWorkspace } from "@/components/DashboardWorkspace";
import { requireUser } from "@/lib/auth";
import {
  listAllGifts,
  listGroups,
  listHolidays,
  listRecipients,
  listTodos,
} from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const user = await requireUser();
  const [holidays, recipients, groups, todos, allGifts] = await Promise.all([
    listHolidays(user.id),
    listRecipients(user.id),
    listGroups(user.id),
    listTodos(user.id),
    listAllGifts(user.id),
  ]);

  return (
    <DashboardWorkspace
      firstName={user.name?.split(" ")[0] || "there"}
      holidays={holidays}
      recipients={recipients}
      groups={groups}
      todos={todos}
      allGifts={allGifts}
    />
  );
}
