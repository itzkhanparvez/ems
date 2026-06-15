import mongoose, { Document, Schema } from 'mongoose';

export type BudgetPeriod = 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom';

export interface IBudget extends Document {
  _id: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  name: string;
  category: mongoose.Types.ObjectId;
  period: BudgetPeriod;
  amount: number;
  currency: string;
  startDate: Date;
  endDate?: Date;
  spentAmount: number;
  alertThreshold: number; // percentage (e.g., 80 means alert at 80% spent)
  isActive: boolean;
  rollover: boolean; // carry unused budget to next period
  createdAt: Date;
  updatedAt: Date;
}

const budgetSchema = new Schema<IBudget>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: {
      type: String,
      required: [true, 'Budget name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    period: {
      type: String,
      enum: ['weekly', 'monthly', 'quarterly', 'yearly', 'custom'],
      required: true,
    },
    amount: { type: Number, required: true, min: 0.01 },
    currency: { type: String, default: 'BDT', uppercase: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    spentAmount: { type: Number, default: 0 },
    alertThreshold: { type: Number, default: 80, min: 1, max: 100 },
    isActive: { type: Boolean, default: true },
    rollover: { type: Boolean, default: false },
  },
  { timestamps: true }
);

budgetSchema.index({ user: 1, category: 1 });
budgetSchema.index({ user: 1, isActive: 1 });

const Budget = mongoose.model<IBudget>('Budget', budgetSchema);
export default Budget;
