import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(
  amount: number | null | undefined,
  currency: string = 'BDT',
  locale: string = 'en-BD'
): string {
  const num = amount ?? 0;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${currency} ${num.toFixed(2)}`;
  }
}

export function formatNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toFixed(2);
}

export function formatDate(date: string | Date, pattern = 'MMM d, yyyy'): string {
  return format(new Date(date), pattern);
}

export function formatRelativeDate(date: string | Date): string {
  const d = new Date(date);
  if (isToday(d)) return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return formatDistanceToNow(d, { addSuffix: true });
}

export function formatDateTime(date: string | Date): string {
  return format(new Date(date), 'MMM d, yyyy · h:mm a');
}

export const TRANSACTION_TYPE_COLORS = {
  income: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200' },
  expense: { bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-200' },
  transfer: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
  loan_disbursement: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-200' },
  loan_repayment: { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-200' },
} as const;

export const LOAN_STATUS_COLORS = {
  active: { bg: 'bg-blue-50', text: 'text-blue-600' },
  partially_paid: { bg: 'bg-yellow-50', text: 'text-yellow-600' },
  settled: { bg: 'bg-emerald-50', text: 'text-emerald-600' },
  overdue: { bg: 'bg-red-50', text: 'text-red-600' },
  written_off: { bg: 'bg-slate-100', text: 'text-slate-500' },
} as const;

export const METHOD_TYPE_ICONS: Record<string, string> = {
  cash: '💵',
  bank_account: '🏦',
  digital_wallet: '📱',
  cryptocurrency: '₿',
  credit_card: '💳',
  other: '💰',
};

export const METHOD_TYPE_LABELS: Record<string, string> = {
  cash: 'Cash',
  bank_account: 'Bank Account',
  digital_wallet: 'Digital Wallet',
  cryptocurrency: 'Cryptocurrency',
  credit_card: 'Credit Card',
  other: 'Other',
};

export function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();
}

export function truncate(str: string, length: number): string {
  return str.length > length ? `${str.slice(0, length)}...` : str;
}
