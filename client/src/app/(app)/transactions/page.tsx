'use client';
import { useState } from 'react';
import { Plus, Filter, Search, ArrowLeftRight, X } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { TransactionItem } from '@/components/transactions/TransactionItem';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { TransferForm } from '@/components/transactions/TransferForm';
import { Card, CardHeader, CardBody, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonRow } from '@/components/ui/Skeleton';
import {
  useTransactions, useCreateTransaction, useCreateTransfer, useDeleteTransaction, useTransactionSummary,
} from '@/hooks/useTransactions';
import { TransactionFilters, TransactionType } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';

const typeOptions = [
  { value: '', label: 'All Types' },
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expense' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'loan_disbursement', label: 'Loan Disbursement' },
  { value: 'loan_repayment', label: 'Loan Repayment' },
];

const periodOptions = [
  { value: 'month', label: 'This Month' },
  { value: 'week', label: 'This Week' },
  { value: 'year', label: 'This Year' },
];

export default function TransactionsPage() {
  const { user } = useAuthStore();
  const [filters, setFilters] = useState<TransactionFilters>({ page: 1, limit: 30, sortBy: 'date', sortOrder: 'desc' });
  const [search, setSearch] = useState('');
  const [txModal, setTxModal] = useState<{ open: boolean; type: 'income' | 'expense' }>({ open: false, type: 'expense' });
  const [transferModal, setTransferModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const activeFilters = { ...filters, ...(search && { search }) };
  const { data, isLoading } = useTransactions(activeFilters);
  const { data: summary } = useTransactionSummary({ period: 'month' });
  const { mutate: createTx, isPending: txLoading } = useCreateTransaction();
  const { mutate: createTransfer, isPending: tfLoading } = useCreateTransfer();
  const { mutate: deleteTx } = useDeleteTransaction();

  const transactions = data?.data?.transactions || [];
  const meta = data?.meta;
  const currency = user?.currency || 'BDT';

  const updateFilter = (key: keyof TransactionFilters, value: any) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));
  };

  return (
    <AppLayout title="Transactions">
      <div className="space-y-5 max-w-5xl mx-auto">
        {/* Summary row */}
        {summary?.summary && (
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-emerald-50 rounded-2xl p-4">
              <p className="text-xs text-emerald-600 font-medium">Income</p>
              <p className="text-xl font-bold text-emerald-700 mt-1">
                {formatCurrency(summary.summary.income ?? 0, currency)}
              </p>
            </div>
            <div className="bg-red-50 rounded-2xl p-4">
              <p className="text-xs text-red-500 font-medium">Expense</p>
              <p className="text-xl font-bold text-red-600 mt-1">
                {formatCurrency(summary.summary.expense ?? 0, currency)}
              </p>
            </div>
            <div className="bg-blue-50 rounded-2xl p-4">
              <p className="text-xs text-blue-600 font-medium">Net</p>
              <p className={`text-xl font-bold mt-1 ${((summary.summary.income ?? 0) - (summary.summary.expense ?? 0)) >= 0 ? 'text-blue-700' : 'text-red-600'}`}>
                {formatCurrency((summary.summary.income ?? 0) - (summary.summary.expense ?? 0), currency)}
              </p>
            </div>
          </div>
        )}

        <Card>
          <CardHeader>
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>All Transactions {meta?.total ? `(${meta.total})` : ''}</CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => setShowFilters((s) => !s)}>
                  <Filter size={15} /> Filters {showFilters && <X size={13} />}
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setTransferModal(true)}>
                  <ArrowLeftRight size={15} /> Transfer
                </Button>
                <Button size="sm" onClick={() => setTxModal({ open: true, type: 'income' })}>
                  <Plus size={15} /> Income
                </Button>
                <Button variant="danger" size="sm" onClick={() => setTxModal({ open: true, type: 'expense' })}>
                  <Plus size={15} /> Expense
                </Button>
              </div>
            </div>

            {/* Search */}
            <div className="mt-3">
              <Input
                placeholder="Search transactions..."
                leftIcon={<Search size={15} />}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Filters */}
            {showFilters && (
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <Select
                  options={typeOptions}
                  placeholder="All Types"
                  value={filters.type || ''}
                  onChange={(e) => updateFilter('type', e.target.value as TransactionType)}
                />
                <Input type="date" placeholder="From" value={filters.startDate || ''} onChange={(e) => updateFilter('startDate', e.target.value)} />
                <Input type="date" placeholder="To" value={filters.endDate || ''} onChange={(e) => updateFilter('endDate', e.target.value)} />
              </div>
            )}
          </CardHeader>

          <div className="divide-y divide-slate-50">
            {isLoading
              ? [...Array(8)].map((_, i) => <SkeletonRow key={i} />)
              : transactions.length === 0
                ? <EmptyState title="No transactions found" description="Add your first income or expense to get started" action={{ label: '+ Add Transaction', onClick: () => setTxModal({ open: true, type: 'expense' }) }} />
                : transactions.map((tx) => (
                    <TransactionItem key={tx._id} transaction={tx} onDelete={(id) => deleteTx(id)} />
                  ))
            }
          </div>

          {/* Pagination */}
          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
              <p className="text-sm text-slate-500">Page {meta.page} of {meta.totalPages}</p>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" disabled={meta.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>
                  Previous
                </Button>
                <Button variant="secondary" size="sm" disabled={meta.page >= meta.totalPages} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      <Modal isOpen={txModal.open} onClose={() => setTxModal({ open: false, type: 'expense' })} title="Add Transaction" size="lg">
        <TransactionForm
          onSuccess={() => setTxModal({ open: false, type: 'expense' })}
          onSubmit={(values) => createTx(values, { onSuccess: () => setTxModal({ open: false, type: 'expense' }) })}
          isLoading={txLoading}
        />
      </Modal>

      <Modal isOpen={transferModal} onClose={() => setTransferModal(false)} title="Transfer Money" size="lg">
        <TransferForm onSubmit={(v) => createTransfer(v, { onSuccess: () => setTransferModal(false) })} isLoading={tfLoading} />
      </Modal>
    </AppLayout>
  );
}
