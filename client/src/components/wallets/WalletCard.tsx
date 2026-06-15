'use client';
import { PaymentMethod } from '@/types';
import { formatCurrency, METHOD_TYPE_LABELS } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Edit2, Trash2, Star, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WalletCardProps {
  method: PaymentMethod;
  onEdit: (method: PaymentMethod) => void;
  onDelete: (id: string) => void;
  onClick?: (method: PaymentMethod) => void;
}

export function WalletCard({ method, onEdit, onDelete, onClick }: WalletCardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-slate-100 shadow-sm p-5',
        'hover:shadow-md transition-all duration-200',
        onClick && 'cursor-pointer'
      )}
      onClick={() => onClick?.(method)}
      style={{ borderTop: `3px solid ${method.color}` }}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
            style={{ background: `${method.color}18` }}
          >
            {method.icon}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-semibold text-slate-900">{method.name}</p>
              {method.isDefault && (
                <Star size={12} className="text-amber-400 fill-amber-400" />
              )}
            </div>
            <p className="text-xs text-slate-500">{METHOD_TYPE_LABELS[method.type]}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => { e.stopPropagation(); onEdit(method); }}
            aria-label="Edit"
          >
            <Edit2 size={15} className="text-slate-400" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => { e.stopPropagation(); onDelete(method._id); }}
            aria-label="Delete"
            className="hover:text-red-500 hover:bg-red-50"
          >
            <Trash2 size={15} className="text-slate-400" />
          </Button>
        </div>
      </div>

      {/* Balance */}
      <div>
        <p className="text-xs text-slate-500 mb-1">Current Balance</p>
        <p className="text-2xl font-bold text-slate-900">
          {formatCurrency(method.balance, method.currency)}
        </p>
      </div>

      {/* Account number */}
      {method.accountNumber && (
        <p className="mt-3 text-xs text-slate-400 font-mono">{method.accountNumber}</p>
      )}

      {/* Charges count */}
      {method.charges.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            {method.charges.length} charge{method.charges.length > 1 ? 's' : ''} configured
          </span>
          <ChevronRight size={14} className="text-slate-400" />
        </div>
      )}
    </div>
  );
}
