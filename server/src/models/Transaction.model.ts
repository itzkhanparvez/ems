import mongoose, { Document, Schema } from 'mongoose';

export type TransactionType = 'income' | 'expense' | 'transfer' | 'loan_disbursement' | 'loan_repayment';
export type TransactionStatus = 'completed' | 'pending' | 'failed' | 'cancelled';

export interface ITransaction extends Document {
  _id: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  type: TransactionType;
  amount: number;
  currency: string;
  category?: mongoose.Types.ObjectId;
  paymentMethod: mongoose.Types.ObjectId;       // source payment method
  toPaymentMethod?: mongoose.Types.ObjectId;    // destination (for transfers)
  chargeApplied?: {
    chargeName: string;
    chargeType: 'percentage' | 'fixed';
    chargeValue: number;
    chargeAmount: number;                       // actual amount charged
  };
  netAmount: number;                            // amount after charges (for transfers)
  description: string;
  notes?: string;
  date: Date;
  tags?: string[];
  attachments?: string[];                       // file paths/URLs
  status: TransactionStatus;
  reference?: string;                           // external ref / invoice no
  isRecurring: boolean;
  recurringId?: mongoose.Types.ObjectId;
  location?: string;
  createdAt: Date;
  updatedAt: Date;
}

const transactionSchema = new Schema<ITransaction>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['income', 'expense', 'transfer', 'loan_disbursement', 'loan_repayment'],
      required: [true, 'Transaction type is required'],
    },
    amount: { type: Number, required: [true, 'Amount is required'], min: [0.01, 'Amount must be positive'] },
    currency: { type: String, default: 'BDT', uppercase: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category' },
    paymentMethod: { type: Schema.Types.ObjectId, ref: 'PaymentMethod', required: true },
    toPaymentMethod: { type: Schema.Types.ObjectId, ref: 'PaymentMethod' },
    chargeApplied: {
      chargeName: String,
      chargeType: { type: String, enum: ['percentage', 'fixed'] },
      chargeValue: Number,
      chargeAmount: Number,
    },
    netAmount: { type: Number, required: true },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [200, 'Description cannot exceed 200 characters'],
    },
    notes: { type: String, trim: true, maxlength: [500, 'Notes cannot exceed 500 characters'] },
    date: { type: Date, required: true, default: Date.now },
    tags: [{ type: String, trim: true, lowercase: true }],
    attachments: [{ type: String }],
    status: {
      type: String,
      enum: ['completed', 'pending', 'failed', 'cancelled'],
      default: 'completed',
    },
    reference: { type: String, trim: true },
    isRecurring: { type: Boolean, default: false },
    recurringId: { type: Schema.Types.ObjectId, ref: 'RecurringTransaction' },
    location: { type: String, trim: true },
  },
  { timestamps: true }
);

// Indexes for fast query
transactionSchema.index({ user: 1, date: -1 });
transactionSchema.index({ user: 1, type: 1 });
transactionSchema.index({ user: 1, paymentMethod: 1 });
transactionSchema.index({ user: 1, category: 1 });
transactionSchema.index({ user: 1, status: 1 });
transactionSchema.index({ user: 1, date: -1, type: 1 });

const Transaction = mongoose.model<ITransaction>('Transaction', transactionSchema);
export default Transaction;
