import { Budget } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface BudgetProgressProps {
  budget: Budget;
}

export function BudgetProgress({ budget }: BudgetProgressProps) {
  const pct = Math.min(budget.percentage, 100);
  const color = budget.isOverBudget ? '#ef4444' : budget.isNearLimit ? '#f59e0b' : '#22c55e';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span>{budget.category.icon}</span>
          <span className="text-sm font-medium text-slate-700">{budget.category.name}</span>
          {budget.isOverBudget && (
            <span className="text-xs text-red-500 font-medium">Over budget</span>
          )}
        </div>
        <span className="text-xs text-slate-500">
          {formatCurrency(budget.spentAmount)} / {formatCurrency(budget.amount)}
        </span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <p className="text-xs text-slate-400">{pct.toFixed(0)}% used</p>
    </div>
  );
}
