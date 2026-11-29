import { prisma } from '../lib/prisma';

export async function reverseTransaction(userId: string, originalTransactionId: string) {
  // 1. Find the original transaction
  const originalTxn = await prisma.transaction.findUnique({
    where: { id: originalTransactionId },
  });

  if (!originalTxn) throw new Error('Original transaction not found');
  if (originalTxn.type !== 'transfer') throw new Error('Only transfers can be reversed');
  if (originalTxn.status === 'reversed') throw new Error('Transaction already reversed');

  // 2. Verify that the user requesting the reversal is the sender
  const userAccount = await prisma.account.findFirst({ where: { userId } });
  if (!userAccount || originalTxn.fromAccountId !== userAccount.id) {
    throw new Error('Only the sender can reverse this transaction');
  }

  // 3. Start Database Transaction (Atomicity)
  return await prisma.$transaction(async (tx) => {
    // Check receiver's balance (we can only reverse if they have the money)
    const toWallet = await tx.wallet.findUnique({
      where: { accountId: originalTxn.toAccountId },
    });
    
    if (!toWallet || toWallet.availableBalance.toNumber() < originalTxn.amount.toNumber()) {
      throw new Error('Receiver does not have sufficient funds to reverse this transaction');
    }

    // 4. Create a NEW transaction record for the reversal
    const reversalTxn = await tx.transaction.create({
      data: {
        reference: `REV-${Date.now()}`,
        type: 'reversal',
        status: 'completed',
        amount: originalTxn.amount,
        fromAccountId: originalTxn.toAccountId, // Money goes FROM receiver
        toAccountId: originalTxn.fromAccountId, // Money goes BACK TO sender
        completedAt: new Date(),
      },
    });

    // 5. Update original transaction status
    await tx.transaction.update({
      where: { id: originalTxn.id },
      data: { status: 'reversed' },
    });

    // 6. Update Balances (Deduct from receiver, add back to sender)
    await tx.wallet.update({
      where: { accountId: originalTxn.toAccountId },
      data: {
        balance: { decrement: originalTxn.amount },
        availableBalance: { decrement: originalTxn.amount },
      },
    });

    await tx.wallet.update({
      where: { accountId: originalTxn.fromAccountId },
      data: {
        balance: { increment: originalTxn.amount },
        availableBalance: { increment: originalTxn.amount },
      },
    });

    // 7. Create Double-Entry Ledger Entries for the reversal
    await tx.ledgerEntry.createMany({
      data: [
        {
          transactionId: reversalTxn.id,
          accountId: originalTxn.toAccountId,
          entryType: 'debit',
          amount: originalTxn.amount,
        },
        {
          transactionId: reversalTxn.id,
          accountId: originalTxn.fromAccountId,
          entryType: 'credit',
          amount: originalTxn.amount,
        },
      ],
    });

    return reversalTxn;
  }, {
    isolationLevel: 'Serializable',
  });
}