'use client';
import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { MonthlyChart } from '@/components/dashboard/MonthlyChart';
import { CategoryChart } from '@/components/dashboard/CategoryChart';
import { Card, CardHeader, CardBody, CardTitle } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { useTransactionSummary } from '@/hooks/useTransactions';
import { useAuthStore } from '@/store/auth.store';
import { formatCurrency } from '@/lib/utils';

const periodOptions = [
  { value: 'month', label: 'This Month' },
  { value: 'week', label: 'This Week' },
  { value: 'year', label: 'This Year' },
];

export default function ReportsPage() {
  const { user } = useAuthStore();
  const [period, setPeriod] = useState('month');
  const { data, isLoading } = useTransactionSummary({ period });
  const currency = user?.currency || 'BDT';

  const summary = data?.summary || { income: 0, expense: 0, netBalance: 0, savingsRate: 0, count: { income: 0, expense: 0 } };

  return (
    <AppLayout title="Reports">
      <div className="space-y-5 max-w-5xl mx-auto">
        {/* Period selector */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Financial Reports</h2>
          <div className="w-48">
            <Select options={periodOptions} value={period} onChange={(e) => setPeriod(e.target.value)} />
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Income', value: summary.income, color: 'text-emerald-700', bg: 'bg-emerald-50' },
            { label: 'Expense', value: summary.expense, color: 'text-red-600', bg: 'bg-red-50' },
            { label: 'Net Balance', value: summary.netBalance, color: summary.netBalance >= 0 ? 'text-blue-700' : 'text-red-600', bg: 'bg-blue-50' },
            { label: 'Savings Rate', value: null, display: `${summary.savingsRate ?? 0}%`, color: 'text-indigo-700', bg: 'bg-indigo-50' },
          ].map((item) => (
            <div key={item.label} className={`${item.bg} rounded-2xl p-5`}>
              <p className="text-xs font-medium text-slate-500">{item.label}</p>
              <p className={`text-2xl font-bold mt-1 ${item.color}`}>
                {item.display ?? formatCurrency(item.value!, currency)}
              </p>
            </div>
          ))}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader><CardTitle>6-Month Trend</CardTitle></CardHeader>
            <CardBody>
              {isLoading ? <div className="h-64"><SkeletonCard /></div> : (
                <MonthlyChart trend={data?.trend || []} currency={currency} />
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader><CardTitle>Expense by Category</CardTitle></CardHeader>
            <CardBody>
              {isLoading ? <div className="h-64"><SkeletonCard /></div> : (
                data?.categoryBreakdown?.length
                  ? <CategoryChart data={data.categoryBreakdown} currency={currency} />
                  : <p className="text-center text-slate-400 text-sm py-16">No expense data</p>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
