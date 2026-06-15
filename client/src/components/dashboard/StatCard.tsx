import { cn, formatCurrency } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: number;
  currency?: string;
  icon: LucideIcon;
  iconColor: string;
  iconBg: string;
  trend?: { value: number; label: string };
  className?: string;
}

export function StatCard({ title, value, currency = 'BDT', icon: Icon, iconColor, iconBg, trend, className }: StatCardProps) {
  return (
    <div className={cn(
      'bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md p-6 transition-all duration-200 hover:border-slate-200 group',
      className
    )}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm text-slate-500 font-medium mb-2">{title}</p>
          <p className="text-2xl font-bold text-slate-900 tracking-tight group-hover:text-indigo-600 transition-colors">
            {formatCurrency(value, currency)}
          </p>
          {trend && (
            <div className="mt-2 flex items-center gap-1">
              <span className={cn(
                'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold',
                trend.value >= 0 
                  ? 'bg-emerald-50 text-emerald-700' 
                  : 'bg-red-50 text-red-700'
              )}>
                {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}%
              </span>
              <span className="text-xs text-slate-500">{trend.label}</span>
            </div>
          )}
        </div>
        <div className={cn(
          'w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110',
          iconBg
        )}>
          <Icon size={22} className={iconColor} strokeWidth={2.5} />
        </div>
      </div>
    </div>
  );
}
