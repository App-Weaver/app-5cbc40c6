import { formatMoney } from "@/lib/money";

export function BudgetBar({ spent, budget }: { spent: number; budget: number | null }) {
  if (!budget) return <p className="muted small">No budget set</p>;
  const pct = Math.min(100, Math.round((spent / budget) * 100));
  const over = spent > budget;
  return (
    <div>
      <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className={`bar-fill${over ? " over" : ""}`} style={{ width: `${pct}%` }} />
      </div>
      <p className={`small ${over ? "error" : "muted"}`}>
        {over
          ? `${formatMoney(spent - budget)} over budget`
          : `${formatMoney(budget - spent)} left of ${formatMoney(budget)}`}
      </p>
    </div>
  );
}
