/**
 * Script to check all transactions and see which ones might be loan-related
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Transaction from '../models/Transaction.model';

dotenv.config();

async function checkTransactions() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/wealthwise');
    console.log('✅ Connected to MongoDB\n');

    // Get all transactions
    const allTransactions = await Transaction.find().sort({ date: -1 }).limit(50);

    console.log(`📊 Recent Transactions (${allTransactions.length}):\n`);

    for (const tx of allTransactions) {
      console.log(`ID: ${tx._id}`);
      console.log(`Type: ${tx.type}`);
      console.log(`Amount: ${tx.amount}`);
      console.log(`Description: ${tx.description}`);
      console.log(`Notes: ${tx.notes || 'N/A'}`);
      console.log(`Date: ${tx.date}`);
      console.log('---');
    }

    await mongoose.disconnect();
    console.log('\n✅ Done');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkTransactions();
