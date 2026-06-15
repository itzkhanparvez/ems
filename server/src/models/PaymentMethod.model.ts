import mongoose, { Document, Schema } from 'mongoose';

export type MethodType = 'cash' | 'bank_account' | 'digital_wallet' | 'cryptocurrency' | 'credit_card' | 'other';

export interface ICharge {
  _id?: import('mongoose').Types.ObjectId;
  name: string;         // e.g., "Cashout", "Send Money", "Withdrawal"
  type: 'percentage' | 'fixed';
  value: number;        // e.g., 1.85 for 1.85% or 20 for flat 20 BDT
  minAmount?: number;   // minimum charge amount
  maxAmount?: number;   // maximum charge amount cap
  description?: string;
}

export interface IPaymentMethod extends Document {
  _id: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  name: string;         // e.g., "bKash", "DBBL Rocket", "Binance", "Cash"
  type: MethodType;
  icon?: string;        // emoji or icon class
  color?: string;       // hex color for UI
  accountNumber?: string; // masked account/wallet number
  balance: number;
  initialBalance: number;
  currency: string;
  charges: ICharge[];   // charges applied when transferring from this method
  isDefault: boolean;
  isActive: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const chargeSchema = new Schema<ICharge>(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ['percentage', 'fixed'], required: true },
    value: { type: Number, required: true, min: 0 },
    minAmount: { type: Number, min: 0 },
    maxAmount: { type: Number, min: 0 },
    description: { type: String, trim: true },
  },
  { _id: true }
);

const paymentMethodSchema = new Schema<IPaymentMethod>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: {
      type: String,
      required: [true, 'Payment method name is required'],
      trim: true,
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    type: {
      type: String,
      enum: ['cash', 'bank_account', 'digital_wallet', 'cryptocurrency', 'credit_card', 'other'],
      required: [true, 'Payment method type is required'],
    },
    icon: { type: String, default: '💳' },
    color: { type: String, default: '#6366f1' },
    accountNumber: { type: String, trim: true },
    balance: { type: Number, default: 0 },
    initialBalance: { type: Number, default: 0 },
    currency: { type: String, default: 'BDT', uppercase: true },
    charges: { type: [chargeSchema], default: [] },
    isDefault: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    notes: { type: String, trim: true },
  },
  { timestamps: true }
);

// Only one default per user
paymentMethodSchema.index({ user: 1, isDefault: 1 });
paymentMethodSchema.index({ user: 1, isActive: 1 });

const PaymentMethod = mongoose.model<IPaymentMethod>('PaymentMethod', paymentMethodSchema);
export default PaymentMethod;
