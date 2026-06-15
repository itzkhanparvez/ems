'use client';
import { useState } from 'react';
import { TrendingUp, TrendingDown, Wallet, PiggyBank, ArrowLeftRight, Plus } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { StatCard } from '@/components/dashboard/StatCard';
import { MonthlyChart } from '@/components/dashboard/MonthlyChart';
import { CategoryChart } from '@/components/dashboard/CategoryChart';
import { BudgetProgress } from '@/components/dashboard/BudgetProgress';
import { TransactionItem } from '@/components/transactions/TransactionItem';
import { Card, CardHeader, CardBody, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { SkeletonCard, SkeletonRow } from '@/components/ui/Skeleton';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { TransferForm } from '@/components/transactions/TransferForm';
import { useDashboard } from '@/hooks/useDashboard';
import { useCreateTransaction, useCreateTransfer, useDeleteTransaction } from '@/hooks/useTransactions';
import { formatCurrency } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data, isLoading } = useDashboard();
  const { mutate: createTx, isPending: txLoading } = useCreateTransaction();
  const { mutate: createTransfer, isPending: transferLoading } = useCreateTransfer();
  const { mutate: deleteTx } = useDeleteTransaction();

  const [txModal, setTxModal] = useState(false);
  const [transferModal, setTransferModal] = useState(false);

  const currency = user?.currency || 'BDT';
  
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const greetingEmoji = hour < 12 ? '☀️' : hour < 17 ? '🌤️' : '🌙';

  return (
    <AppLayout title="Dashboard">
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Greeting */}
        <div className="flex items-center justify-between animate-fadeIn">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              {greeting}, {user?.name?.split(' ')[0]} {greetingEmoji}
            </h2>
            <p className="text-sm text-slate-500 mt-1">Here's your financial overview for today</p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="secondary" 
              size="sm" 
              onClick={() => setTransferModal(true)}
              className="shadow-sm hover:shadow transition-shadow"
            >
              <ArrowLeftRight size={16} /> Transfer
            </Button>
            <Button 
              size="sm" 
              onClick={() => setTxModal(true)}
              className="shadow-sm hover:shadow-md transition-shadow bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800"
            >
              <Plus size={16} /> Add Transaction
            </Button>
          </div>
        </div>

        {/* Stat cards */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Balance"
              value={data?.overview.totalBalance || 0}
              currency={currency}
              icon={Wallet}
              iconColor="text-indigo-600"
              iconBg="bg-indigo-50"
            />
            <StatCard
              title="Monthly Income"
              value={data?.overview.monthlyIncome || 0}
              currency={currency}
              icon={TrendingUp}
              iconColor="text-emerald-600"
              iconBg="bg-emerald-50"
            />
            <StatCard
              title="Monthly Expense"
              value={data?.overview.monthlyExpense || 0}
              currency={currency}
              icon={TrendingDown}
              iconColor="text-red-500"
              iconBg="bg-red-50"
            />
            <StatCard
              title="Monthly Savings"
              value={data?.overview.monthlySavings || 0}
              currency={currency}
              icon={PiggyBank}
              iconColor="text-blue-600"
              iconBg="bg-blue-50"
              trend={{ value: data?.overview.savingsRate || 0, label: 'savings rate' }}
            />
          </div>
        )}

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Monthly trend */}
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Income vs Expense Trend</CardTitle></CardHeader>
            <CardBody>
              {isLoading ? <div className="h-64"><SkeletonCard /></div> : (
                <MonthlyChart trend={data?.monthlyTrend || []} currency={currency} />
              )}
            </CardBody>
          </Card>

          {/* Category breakdown */}
          <Card>
            <CardHeader><CardTitle>Expense Breakdown</CardTitle></CardHeader>
            <CardBody>
              {isLoading ? <div className="h-64"><SkeletonCard /></div> : (
                data?.categoryBreakdown?.length
                  ? <CategoryChart data={data.categoryBreakdown} currency={currency} />
                  : <p className="text-center text-slate-400 text-sm py-16">No data this month</p>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Bottom row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent transactions */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Recent Transactions</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => window.location.href = '/transactions'}>
                View all
              </Button>
            </CardHeader>
            <div>
              {isLoading
                ? [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
                : data?.recentTransactions?.length
                  ? data.recentTransactions.map((tx) => (
                      <TransactionItem
                        key={tx._id}
                        transaction={tx}
                        onDelete={(id) => deleteTx(id)}
                      />
                    ))
                  : <p className="text-center text-slate-400 text-sm py-12">No transactions yet</p>
              }
            </div>
          </Card>

          {/* Wallets + Loans + Budgets */}
          <div className="space-y-4 animate-slideInRight">
            {/* Wallets */}
            <Card hover className="group">
              <CardHeader className="flex items-center justify-between pb-4">
                <CardTitle>Wallets</CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => window.location.href = '/wallets'}
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  View all
                </Button>
              </CardHeader>
              <CardBody className="pt-0 space-y-2.5">
                {(data?.paymentMethods || []).slice(0, 4).map((m) => (
                  <div key={m._id} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-slate-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{m.icon}</span>
                      <span className="text-sm font-medium text-slate-700">{m.name}</span>
                    </div>
                    <span className="text-sm font-semibold text-slate-900">
                      {formatCurrency(m.balance, m.currency)}
                    </span>
                  </div>
                ))}
                {!data?.paymentMethods?.length && (
                  <p className="text-xs text-slate-400 text-center py-4">No wallets configured</p>
                )}
              </CardBody>
            </Card>

            {/* Loans */}
            <Card hover onClick={() => window.location.href = '/loans'} className="cursor-pointer">
              <CardHeader><CardTitle>Active Loans</CardTitle></CardHeader>
              <CardBody className="pt-0">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-4 transition-transform hover:scale-105">
                    <p className="text-xs text-red-600 font-semibold">I Owe</p>
                    <p className="text-xl font-bold text-red-700 mt-2">
                      {formatCurrency(data?.loans.borrowed.total || 0, currency)}
                    </p>
                    <p className="text-xs text-red-500 mt-1">{data?.loans.borrowed.count || 0} active</p>
                  </div>
                  <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl p-4 transition-transform hover:scale-105">
                    <p className="text-xs text-emerald-700 font-semibold">Owed to Me</p>
                    <p className="text-xl font-bold text-emerald-700 mt-2">
                      {formatCurrency(data?.loans.lent.total || 0, currency)}
                    </p>
                    <p className="text-xs text-emerald-600 mt-1">{data?.loans.lent.count || 0} active</p>
                  </div>
                </div>
              </CardBody>
            </Card>

            {/* Budget alerts */}
            {(data?.budgetAlerts?.length ?? 0) > 0 && (
              <Card>
                <CardHeader><CardTitle>Budget Status</CardTitle></CardHeader>
                <CardBody className="pt-0 space-y-4">
                  {data!.budgetAlerts.slice(0, 3).map((b) => (
                    <BudgetProgress key={b._id} budget={b} />
                  ))}
                </CardBody>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Add Transaction Modal */}
      <Modal
        isOpen={txModal}
        onClose={() => setTxModal(false)}
        title="Add Transaction"
        size="lg"
      >
        <TransactionForm
          onSuccess={() => setTxModal(false)}
          onSubmit={(values) => {
            createTx(values, { onSuccess: () => setTxModal(false) });
          }}
          isLoading={txLoading}
        />
      </Modal>

      {/* Transfer Modal */}
      <Modal isOpen={transferModal} onClose={() => setTransferModal(false)} title="Transfer Money" size="lg">
        <TransferForm
          onSubmit={(values) => {
            createTransfer(values, { onSuccess: () => setTransferModal(false) });
          }}
          isLoading={transferLoading}
        />
      </Modal>
    </AppLayout>
  );
}
