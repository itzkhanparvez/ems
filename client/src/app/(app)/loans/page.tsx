'use client';
import { useState } from 'react';
import { Plus, HandCoins, Calendar, User } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoanForm } from '@/components/loans/LoanForm';
import { LoanPaymentForm } from '@/components/loans/LoanPaymentForm';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardBody, CardTitle } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonRow } from '@/components/ui/Skeleton';
import { useLoans, useCreateLoan, useRecordLoanPayment, useLoanSummary } from '@/hooks/useLoans';
import { Loan, LoanStatus, LoanType } from '@/types';
import { formatCurrency, formatDate, LOAN_STATUS_COLORS } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { Select } from '@/components/ui/Select';
import { useAuthStore } from '@/store/auth.store';

const statusLabel: Record<LoanStatus, string> = {
  active: 'Active', partially_paid: 'Partially Paid', settled: 'Settled', overdue: 'Overdue', written_off: 'Written Off',
};

const typeFilterOptions = [
  { value: '', label: 'All Loans' },
  { value: 'borrowed', label: '📥 Borrowed' },
  { value: 'lent', label: '📤 Lent' },
];

const statusFilterOptions = [
  { value: '', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'partially_paid', label: 'Partially Paid' },
  { value: 'settled', label: 'Settled' },
  { value: 'overdue', label: 'Overdue' },
];

export default function LoansPage() {
  const { user } = useAuthStore();
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [addModal, setAddModal] = useState<{ open: boolean; type: 'borrowed' | 'lent' }>({ open: false, type: 'borrowed' });
  const [payModal, setPayModal] = useState<{ open: boolean; loan: Loan | null }>({ open: false, loan: null });

  const { data, isLoading } = useLoans({ type: typeFilter || undefined, status: statusFilter || undefined });
  const { data: summary = [] } = useLoanSummary();
  const { mutate: create, isPending: creating } = useCreateLoan();
  const { mutate: recordPayment, isPending: paying } = useRecordLoanPayment();

  const loans: Loan[] = data?.data?.loans || [];
  const currency = user?.currency || 'BDT';

  const borrowedSummary = summary.find((s: any) => s._id === 'borrowed');
  const lentSummary = summary.find((s: any) => s._id === 'lent');

  return (
    <AppLayout title="Loans">
      <div className="space-y-5 max-w-4xl mx-auto">
        {/* Summary */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-2xl p-5">
            <p className="text-sm text-red-500 font-medium">📥 I Owe (Borrowed)</p>
            <p className="text-3xl font-bold text-red-700 mt-2">{formatCurrency(borrowedSummary?.totalRemaining || 0, currency)}</p>
            <p className="text-xs text-red-400 mt-1">{borrowedSummary?.count || 0} active loans</p>
          </div>
          <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-2xl p-5">
            <p className="text-sm text-emerald-600 font-medium">📤 Owed to Me (Lent)</p>
            <p className="text-3xl font-bold text-emerald-700 mt-2">{formatCurrency(lentSummary?.totalRemaining || 0, currency)}</p>
            <p className="text-xs text-emerald-400 mt-1">{lentSummary?.count || 0} active loans</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>Loan Tracker</CardTitle>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setAddModal({ open: true, type: 'lent' })}>
                  <Plus size={15} /> Lent Money
                </Button>
                <Button size="sm" onClick={() => setAddModal({ open: true, type: 'borrowed' })}>
                  <Plus size={15} /> Borrowed Money
                </Button>
              </div>
            </div>
            <div className="flex gap-3 mt-3">
              <Select options={typeFilterOptions} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} />
              <Select options={statusFilterOptions} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} />
            </div>
          </CardHeader>

          <div className="divide-y divide-slate-50">
            {isLoading
              ? [...Array(4)].map((_, i) => <SkeletonRow key={i} />)
              : loans.length === 0
                ? <EmptyState
                    icon={<HandCoins size={40} />}
                    title="No loans recorded"
                    description="Track money you've borrowed or lent to stay on top of your obligations"
                    action={{ label: '+ Add Loan', onClick: () => setAddModal({ open: true, type: 'borrowed' }) }}
                  />
                : loans.map((loan) => (
                    <div key={loan._id} className="px-4 py-4 hover:bg-slate-50 transition-colors">
                      <div className="flex items-start justify-between gap-3">
                        {/* Left */}
                        <div className="flex items-center gap-3">
                          <div className={cn('w-10 h-10 rounded-full flex items-center justify-center text-lg', loan.type === 'borrowed' ? 'bg-red-50' : 'bg-emerald-50')}>
                            {loan.type === 'borrowed' ? '📥' : '📤'}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-slate-900">{loan.personName}</p>
                              <Badge variant={loan.status === 'settled' ? 'settled' : loan.status === 'overdue' ? 'overdue' : loan.status === 'active' ? 'active' : 'pending'}>
                                {statusLabel[loan.status]}
                              </Badge>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">{loan.description}</p>
                            <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                              <span className="flex items-center gap-1"><Calendar size={11} /> {formatDate(loan.loanDate)}</span>
                              {loan.dueDate && <span className="flex items-center gap-1">Due: {formatDate(loan.dueDate)}</span>}
                              <span>{loan.paymentMethod?.name}</span>
                            </div>
                          </div>
                        </div>

                        {/* Right */}
                        <div className="text-right shrink-0">
                          <p className={cn('text-sm font-bold', loan.type === 'borrowed' ? 'text-red-600' : 'text-emerald-600')}>
                            {formatCurrency(loan.remainingAmount, loan.currency)}
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5">of {formatCurrency(loan.totalAmount, loan.currency)}</p>
                          {/* Progress */}
                          <div className="w-24 h-1.5 bg-slate-100 rounded-full mt-1.5 overflow-hidden ml-auto">
                            <div
                              className={cn('h-full rounded-full', loan.type === 'borrowed' ? 'bg-red-400' : 'bg-emerald-400')}
                              style={{ width: `${Math.min((loan.paidAmount / loan.totalAmount) * 100, 100)}%` }}
                            />
                          </div>
                          {loan.status !== 'settled' && (
                            <Button variant="secondary" size="sm" className="mt-2" onClick={() => setPayModal({ open: true, loan })}>
                              Record Payment
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
            }
          </div>
        </Card>
      </div>

      <Modal isOpen={addModal.open} onClose={() => setAddModal({ open: false, type: 'borrowed' })} title="Record Loan" size="lg">
        <LoanForm
          defaultType={addModal.type}
          onSubmit={(v) => create(v, { onSuccess: () => setAddModal({ open: false, type: 'borrowed' }) })}
          isLoading={creating}
        />
      </Modal>

      <Modal isOpen={payModal.open} onClose={() => setPayModal({ open: false, loan: null })} title="Record Payment" size="md">
        {payModal.loan && (
          <LoanPaymentForm
            loan={payModal.loan}
            onSubmit={(v) => recordPayment({ id: payModal.loan!._id, payload: v }, { onSuccess: () => setPayModal({ open: false, loan: null }) })}
            isLoading={paying}
          />
        )}
      </Modal>
    </AppLayout>
  );
}
