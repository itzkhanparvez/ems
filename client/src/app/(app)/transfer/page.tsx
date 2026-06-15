'use client';
import { AppLayout } from '@/components/layout/AppLayout';
import { TransferForm } from '@/components/transactions/TransferForm';
import { Card, CardHeader, CardBody, CardTitle } from '@/components/ui/Card';
import { useCreateTransfer } from '@/hooks/useTransactions';
import { useRouter } from 'next/navigation';

export default function TransferPage() {
  const { mutate: createTransfer, isPending } = useCreateTransfer();
  const router = useRouter();

  return (
    <AppLayout title="Transfer Money">
      <div className="max-w-lg mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Transfer Between Wallets</CardTitle>
            <p className="text-sm text-slate-500 mt-1">Move money between your wallets. Transfer charges are applied based on your wallet settings.</p>
          </CardHeader>
          <CardBody>
            <TransferForm
              onSubmit={(values) => createTransfer(values, { onSuccess: () => router.push('/transactions') })}
              isLoading={isPending}
            />
          </CardBody>
        </Card>
      </div>
    </AppLayout>
  );
}
