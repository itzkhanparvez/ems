import mongoose, { Document, Schema } from 'mongoose';

export type LoanType = 'borrowed' | 'lent';
export type LoanStatus = 'active' | 'partially_paid' | 'settled' | 'overdue' | 'written_off';

export interface ILoanPayment {
  _id?: mongoose.Types.ObjectId;
  amount: number;
  paymentMethod: mongoose.Types.ObjectId;
  date: Date;
  notes?: string;
  transactionRef?: mongoose.Types.ObjectId;
}

export interface ILoan extends Document {
  _id: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  type: LoanType;                           // borrowed = I owe someone, lent = someone owes me
  personName: string;
  personContact?: string;
  paymentMethod: mongoose.Types.ObjectId;   // which method was used
  principalAmount: number;
  interestRate?: number;                    // annual % (0 if no interest)
  totalAmount: number;                      // principal + interest
  paidAmount: number;
  remainingAmount: number;
  currency: string;
  loanDate: Date;
  dueDate?: Date;
  status: LoanStatus;
  payments: ILoanPayment[];
  description: string;
  notes?: string;
  attachments?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const loanPaymentSchema = new Schema<ILoanPayment>(
  {
    amount: { type: Number, required: true, min: 0.01 },
    paymentMethod: { type: Schema.Types.ObjectId, ref: 'PaymentMethod', required: true },
    date: { type: Date, required: true, default: Date.now },
    notes: { type: String, trim: true },
    transactionRef: { type: Schema.Types.ObjectId, ref: 'Transaction' },
  },
  { _id: true, timestamps: false }
);

const loanSchema = new Schema<ILoan>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['borrowed', 'lent'],
      required: [true, 'Loan type is required'],
    },
    personName: {
      type: String,
      required: [true, 'Person name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    personContact: { type: String, trim: true },
    paymentMethod: { type: Schema.Types.ObjectId, ref: 'PaymentMethod', required: true },
    principalAmount: { type: Number, required: true, min: 0.01 },
    interestRate: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    remainingAmount: { type: Number, required: true },
    currency: { type: String, default: 'BDT', uppercase: true },
    loanDate: { type: Date, required: true, default: Date.now },
    dueDate: { type: Date },
    status: {
      type: String,
      enum: ['active', 'partially_paid', 'settled', 'overdue', 'written_off'],
      default: 'active',
    },
    payments: { type: [loanPaymentSchema], default: [] },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    notes: { type: String, trim: true },
    attachments: [{ type: String }],
  },
  { timestamps: true }
);

// Auto-update status based on payment
loanSchema.pre('save', function (next) {
  this.remainingAmount = this.totalAmount - this.paidAmount;
  if (this.remainingAmount <= 0) {
    this.status = 'settled';
    this.remainingAmount = 0;
  } else if (this.paidAmount > 0) {
    this.status = 'partially_paid';
  } else if (this.dueDate && new Date() > this.dueDate && this.status === 'active') {
    this.status = 'overdue';
  }
  next();
});

loanSchema.index({ user: 1, type: 1 });
loanSchema.index({ user: 1, status: 1 });
loanSchema.index({ user: 1, dueDate: 1 });

const Loan = mongoose.model<ILoan>('Loan', loanSchema);
export default Loan;
