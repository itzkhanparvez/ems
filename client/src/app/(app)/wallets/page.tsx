'use client';
import { useState } from 'react';
import { Plus, Wallet } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { WalletCard } from '@/components/wallets/WalletCard';
import { WalletForm } from '@/components/wallets/WalletForm';
import { ChargeForm } from '@/components/wallets/ChargeForm';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { Card, CardHeader, CardBody, CardTitle } from '@/components/ui/Card';
import {
  usePaymentMethods, useCreatePaymentMethod, useUpdatePaymentMethod,
  useDeletePaymentMethod, useAddCharge, useRemoveCharge,
} from '@/hooks/usePaymentMethods';
import { PaymentMethod } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Trash2 } from 'lucide-react';

export default function WalletsPage() {
  const { data: methods = [], isLoading } = usePaymentMethods();
  const { mutate: create, isPending: creating } = useCreatePaymentMethod();
  const { mutate: update, isPending: updating } = useUpdatePaymentMethod();
  const { mutate: remove } = useDeletePaymentMethod();
  const { mutate: addCharge, isPending: addingCharge } = useAddCharge();
  const { mutate: removeCharge } = useRemoveCharge();

  const [addModal, setAddModal] = useState(false);
  const [editModal, setEditModal] = useState<{ open: boolean; method: PaymentMethod | null }>({ open: false, method: null });
  const [chargeModal, setChargeModal] = useState<{ open: boolean; methodId: string; methodName: string } | null>(null);
  const [detailModal, setDetailModal] = useState<{ open: boolean; method: PaymentMethod | null }>({ open: false, method: null });

  const totalBalance = methods.reduce((sum, m) => sum + m.balance, 0);

  return (
    <AppLayout title="Wallets">
      <div className="space-y-5 max-w-5xl mx-auto">
        {/* Total balance banner */}
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 rounded-2xl p-6 text-white">
          <p className="text-indigo-200 text-sm font-medium">Total Net Worth</p>
          <p className="text-4xl font-bold mt-1">{formatCurrency(totalBalance, 'BDT')}</p>
          <p className="text-indigo-300 text-sm mt-1">{methods.length} wallet{methods.length !== 1 ? 's' : ''}</p>
        </div>

        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Your Wallets</h2>
          <Button onClick={() => setAddModal(true)}>
            <Plus size={16} /> Add Wallet
          </Button>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : methods.length === 0 ? (
          <EmptyState
            icon={<Wallet size={48} />}
            title="No wallets yet"
            description="Add your cash, bank accounts, digital wallets, and crypto to track all your money in one place"
            action={{ label: '+ Add Wallet', onClick: () => setAddModal(true) }}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {methods.map((method) => (
              <div key={method._id} className="group">
                <WalletCard
                  method={method}
                  onEdit={(m) => setEditModal({ open: true, method: m })}
                  onDelete={(id) => remove(id)}
                  onClick={(m) => setDetailModal({ open: true, method: m })}
                />
                {/* Manage charges */}
                <button
                  onClick={() => setChargeModal({ open: true, methodId: method._id, methodName: method.name })}
                  className="mt-1 w-full text-xs text-indigo-500 hover:text-indigo-700 text-center py-1 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  Manage Charges
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Wallet Modal */}
      <Modal isOpen={addModal} onClose={() => setAddModal(false)} title="Add Wallet" size="lg">
        <WalletForm
          onSubmit={(v) => create(v, { onSuccess: () => setAddModal(false) })}
          isLoading={creating}
        />
      </Modal>

      {/* Edit Wallet Modal */}
      <Modal isOpen={editModal.open} onClose={() => setEditModal({ open: false, method: null })} title="Edit Wallet" size="lg">
        {editModal.method && (
          <WalletForm
            defaultValues={editModal.method}
            isEdit
            onSubmit={(v) => update({ id: editModal.method!._id, payload: v }, { onSuccess: () => setEditModal({ open: false, method: null }) })}
            isLoading={updating}
          />
        )}
      </Modal>

      {/* Charges Modal */}
      <Modal
        isOpen={!!chargeModal?.open}
        onClose={() => setChargeModal(null)}
        title={`Charges — ${chargeModal?.methodName}`}
        description="Configure transfer charges for this wallet"
        size="md"
      >
        {chargeModal && (
          <div className="space-y-4">
            {/* Existing charges */}
            {methods.find((m) => m._id === chargeModal.methodId)?.charges.map((c) => (
              <div key={c._id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <div>
                  <p className="text-sm font-medium text-slate-800">{c.name}</p>
                  <p className="text-xs text-slate-500">
                    {c.type === 'percentage' ? `${c.value}%` : formatCurrency(c.value)}
                    {c.minAmount && ` · min ${formatCurrency(c.minAmount)}`}
                    {c.maxAmount && ` · max ${formatCurrency(c.maxAmount)}`}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-red-400 hover:text-red-600 hover:bg-red-50"
                  onClick={() => removeCharge({ id: chargeModal.methodId, chargeId: c._id })}
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            ))}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-sm font-medium text-slate-700 mb-3">Add New Charge</p>
              <ChargeForm
                onSubmit={(v) => addCharge({ id: chargeModal.methodId, charge: v }, { onSuccess: () => setChargeModal(null) })}
                isLoading={addingCharge}
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Detail Modal */}
      <Modal isOpen={detailModal.open} onClose={() => setDetailModal({ open: false, method: null })} title={detailModal.method?.name} size="md">
        {detailModal.method && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-50 rounded-xl p-3"><p className="text-slate-500">Balance</p><p className="font-bold text-slate-900 text-lg mt-0.5">{formatCurrency(detailModal.method.balance, detailModal.method.currency)}</p></div>
              <div className="bg-slate-50 rounded-xl p-3"><p className="text-slate-500">Initial Balance</p><p className="font-bold text-slate-900 text-lg mt-0.5">{formatCurrency(detailModal.method.initialBalance, detailModal.method.currency)}</p></div>
            </div>
            {detailModal.method.charges.length > 0 && (
              <div>
                <p className="text-sm font-medium text-slate-700 mb-2">Charges</p>
                {detailModal.method.charges.map((c) => (
                  <div key={c._id} className="flex justify-between py-1.5 text-sm border-b border-slate-100 last:border-0">
                    <span className="text-slate-600">{c.name}</span>
                    <span className="font-medium">{c.type === 'percentage' ? `${c.value}%` : formatCurrency(c.value)}</span>
                  </div>
                ))}
              </div>
            )}
            {detailModal.method.notes && (
              <p className="text-sm text-slate-500 bg-slate-50 rounded-xl p-3">{detailModal.method.notes}</p>
            )}
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}
