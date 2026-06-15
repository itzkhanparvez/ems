'use client';
import { Transaction } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatCurrency, formatRelativeDate, formatDate } from '@/lib/utils';
import { Trash2, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TransactionItemProps {
  transaction: Transaction;
  onDelete?: (id: string) => void;
  showDate?: boolean;
}

export function TransactionItem({ transaction, onDelete, showDate = true }: TransactionItemProps) {
  const { type, amount, netAmount, description, date, category, paymentMethod, toPaymentMethod, chargeApplied, status } = transaction;

  const amountColor = type === 'income' ? 'text-emerald-600' : type === 'expense' ? 'text-red-600' : type === 'loan_disbursement' || type === 'loan_repayment' ? 'text-purple-600' : 'text-blue-600';
  const amountPrefix = type === 'income' ? '+' : type === 'expense' ? '-' : '';

  const isLoan = type === 'loan_disbursement' || type === 'loan_repayment';

  return (
    <div className="flex items-center gap-4 py-4 px-4 hover:bg-slate-50 active:bg-slate-100 transition-all duration-150 rounded-xl group cursor-pointer">
      {/* Icon */}
      <div
        className={cn(
          'w-11 h-11 rounded-xl flex items-center justify-center text-lg shrink-0 transition-transform group-hover:scale-110',
          type === 'income' ? 'bg-emerald-50' : type === 'expense' ? 'bg-red-50' : isLoan ? 'bg-purple-50' : 'bg-blue-50'
        )}
      >
        {type === 'transfer' ? '↔️' : type === 'loan_disbursement' ? '📤' : type === 'loan_repayment' ? '📥' : (category?.icon || (type === 'income' ? '💰' : '💸'))}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900 truncate">{description}</p>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          {type === 'transfer' ? (
            <span className="text-xs text-slate-500 flex items-center gap-1">
              {paymentMethod?.name} <ArrowRight size={10} /> {toPaymentMethod?.name}
            </span>
          ) : isLoan ? (
            <span className="text-xs text-purple-500 flex items-center gap-1">
              {paymentMethod?.name} · <Badge variant="default" className="text-xs">Loan</Badge>
            </span>
          ) : (
            <>
              {category && <span className="text-xs text-slate-500">{category.name}</span>}
              {category && <span className="text-slate-300 text-xs">·</span>}
              <span className="text-xs text-slate-500">{paymentMethod?.name}</span>
            </>
          )}
          {chargeApplied && (
            <span className="text-xs text-orange-500">
              +{formatCurrency(chargeApplied.chargeAmount)} fee
            </span>
          )}
          {status === 'pending' && <Badge variant="pending">Pending</Badge>}
        </div>
      </div>

      {/* Amount + date */}
      <div className="text-right shrink-0">
        <p className={cn('text-sm font-semibold', amountColor)}>
          {amountPrefix}{formatCurrency(type === 'transfer' ? netAmount : amount)}
        </p>
        {showDate && (
          <p className="text-xs text-slate-400 mt-0.5">{formatRelativeDate(date)}</p>
        )}
      </div>

      {/* Delete btn */}
      {onDelete && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onDelete(transaction._id)}
          className="shrink-0 opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 hover:bg-red-50"
          aria-label="Delete transaction"
        >
          <Trash2 size={15} />
        </Button>
      )}
    </div>
  );
}
