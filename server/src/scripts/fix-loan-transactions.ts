/**
 * Migration script to fix loan transactions
 * This converts old loan-related transactions from income/expense to the new loan types
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Transaction from '../models/Transaction.model';

dotenv.config();

async function fixLoanTransactions() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/wealthwise');
    console.log('✅ Connected to MongoDB');

    // Find all transactions that are loan-related (check notes field for "Loan reference" or "Loan payment")
    const loanDisbursements = await Transaction.find({
      notes: { $regex: /Loan reference/i },
    });

    const loanRepayments = await Transaction.find({
      notes: { $regex: /Loan payment/i },
    });

    console.log(`\nFound ${loanDisbursements.length} loan disbursements to fix`);
    console.log(`Found ${loanRepayments.length} loan repayments to fix`);

    let disbursementCount = 0;
    let repaymentCount = 0;

    // Fix loan disbursements
    for (const tx of loanDisbursements) {
      if (tx.type === 'income' || tx.type === 'expense') {
        tx.type = 'loan_disbursement' as any;
        await tx.save();
        disbursementCount++;
        console.log(`  ✓ Fixed disbursement: ${tx._id} (${tx.description})`);
      }
    }

    // Fix loan repayments
    for (const tx of loanRepayments) {
      if (tx.type === 'income' || tx.type === 'expense') {
        tx.type = 'loan_repayment' as any;
        await tx.save();
        repaymentCount++;
        console.log(`  ✓ Fixed repayment: ${tx._id} (${tx.description})`);
      }
    }

    console.log(`\n✅ Migration complete!`);
    console.log(`   - Fixed ${disbursementCount} loan disbursements`);
    console.log(`   - Fixed ${repaymentCount} loan repayments`);

    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

fixLoanTransactions();
