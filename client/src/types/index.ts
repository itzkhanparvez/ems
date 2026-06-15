// ─── User ─────────────────────────────────────────────────────────────────────
export interface User {
  _id: string;
  id: string;
  name: string;
  email: string;
  avatar?: string;
  currency: string;
  timezone: string;
  isEmailVerified: boolean;
  lastLogin?: string;
  createdAt: string;
}

// ─── Payment Method ───────────────────────────────────────────────────────────
export type MethodType = 'cash' | 'bank_account' | 'digital_wallet' | 'cryptocurrency' | 'credit_card' | 'other';

export interface Charge {
  _id: string;
  name: string;
  type: 'percentage' | 'fixed';
  value: number;
  minAmount?: number;
  maxAmount?: number;
  description?: string;
}

export interface PaymentMethod {
  _id: string;
  name: string;
  type: MethodType;
  icon: string;
  color: string;
  accountNumber?: string;
  balance: number;
  initialBalance: number;
  currency: string;
  charges: Charge[];
  isDefault: boolean;
  isActive: boolean;
  notes?: string;
  createdAt: string;
}

// ─── Category ─────────────────────────────────────────────────────────────────
export type CategoryType = 'income' | 'expense';

export interface Category {
  _id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  isDefault: boolean;
  isActive: boolean;
}

// ─── Transaction ──────────────────────────────────────────────────────────────
export type TransactionType = 'income' | 'expense' | 'transfer' | 'loan_disbursement' | 'loan_repayment';
export type TransactionStatus = 'completed' | 'pending' | 'failed' | 'cancelled';

export interface Transaction {
  _id: string;
  type: TransactionType;
  amount: number;
  netAmount: number;
  currency: string;
  category?: Category;
  paymentMethod: PaymentMethod;
  toPaymentMethod?: PaymentMethod;
  chargeApplied?: {
    chargeName: string;
    chargeType: 'percentage' | 'fixed';
    chargeValue: number;
    chargeAmount: number;
  };
  description: string;
  notes?: string;
  date: string;
  tags?: string[];
  status: TransactionStatus;
  reference?: string;
  location?: string;
  createdAt: string;
}

// ─── Loan ─────────────────────────────────────────────────────────────────────
export type LoanType = 'borrowed' | 'lent';
export type LoanStatus = 'active' | 'partially_paid' | 'settled' | 'overdue' | 'written_off';

export interface LoanPayment {
  _id: string;
  amount: number;
  paymentMethod: PaymentMethod;
  date: string;
  notes?: string;
}

export interface Loan {
  _id: string;
  type: LoanType;
  personName: string;
  personContact?: string;
  paymentMethod: PaymentMethod;
  principalAmount: number;
  interestRate: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  currency: string;
  loanDate: string;
  dueDate?: string;
  status: LoanStatus;
  payments: LoanPayment[];
  description: string;
  notes?: string;
  createdAt: string;
}

// ─── Budget ───────────────────────────────────────────────────────────────────
export type BudgetPeriod = 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom';

export interface Budget {
  _id: string;
  name: string;
  category: Category;
  period: BudgetPeriod;
  amount: number;
  currency: string;
  startDate: string;
  endDate?: string;
  spentAmount: number;
  remainingAmount: number;
  percentage: number;
  isOverBudget: boolean;
  isNearLimit: boolean;
  alertThreshold: number;
  isActive: boolean;
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export interface DashboardData {
  overview: {
    totalBalance: number;
    monthlyIncome: number;
    monthlyExpense: number;
    monthlySavings: number;
    savingsRate: number;
  };
  paymentMethods: PaymentMethod[];
  recentTransactions: Transaction[];
  loans: {
    borrowed: { total: number; count: number };
    lent: { total: number; count: number };
  };
  monthlyTrend: Array<{
    _id: { year: number; month: number; type: string };
    total: number;
  }>;
  categoryBreakdown: Array<{
    _id: string;
    total: number;
    count: number;
    category: Category;
  }>;
  budgetAlerts: Budget[];
}

// ─── API Responses ────────────────────────────────────────────────────────────
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginatedResponse<T> extends ApiResponse<T> {
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ─── Forms ────────────────────────────────────────────────────────────────────
export interface TransactionFilters {
  page?: number;
  limit?: number;
  type?: TransactionType;
  paymentMethod?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minAmount?: number;
  maxAmount?: number;
  search?: string;
  status?: TransactionStatus;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
