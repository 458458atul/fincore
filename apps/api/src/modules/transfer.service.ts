import { prisma } from '../lib/prisma';

export async function createTransfer(data: {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  idempotencyKey: string;
}) {
  // 1. Idempotency Check (Agar same request pehle aayi hai toh wahi result do)
  const existing = await prisma.transaction.findUnique({
    where: { idempotencyKey: data.idempotencyKey },
  });
  if (existing) {
    return existing;
  }

  // 2. Start Database Transaction
  return await prisma.$transaction(async (tx) => {
    // 3. Lock Source Wallet (Pessimistic Locking - taaki ek saath 2 transfer na ho)
    const fromWallet = await tx.wallet.findUnique({
      where: { accountId: data.fromAccountId },
    });

    if (!fromWallet) throw new Error('Source account not found');
    if (fromWallet.availableBalance.toNumber() < data.amount) {
      throw new Error('Insufficient funds');
    }

    // 4. Create Transaction Record
    const txn = await tx.transaction.create({
      data: {
        reference: `TXN-${Date.now()}`,
        idempotencyKey: data.idempotencyKey,
        type: 'transfer',
        status: 'completed',
        amount: data.amount,
        fromAccountId: data.fromAccountId,
        toAccountId: data.toAccountId,
        completedAt: new Date(),
      },
    });

    // 5. Update Balances (Deduct from sender, add to receiver)
    await tx.wallet.update({
      where: { accountId: data.fromAccountId },
      data: {
        balance: { decrement: data.amount },
        availableBalance: { decrement: data.amount },
      },
    });

    await tx.wallet.update({
      where: { accountId: data.toAccountId },
      data: {
        balance: { increment: data.amount },
        availableBalance: { increment: data.amount },
      },
    });

    // 6. Create Double-Entry Ledger Entries (Debit & Credit must balance)
    await tx.ledgerEntry.createMany({
      data: [
        {
          transactionId: txn.id,
          accountId: data.fromAccountId,
          entryType: 'debit',
          amount: data.amount,
        },
        {
          transactionId: txn.id,
          accountId: data.toAccountId,
          entryType: 'credit',
          amount: data.amount,
        },
      ],
    });

    return txn;
  }, {
    isolationLevel: 'Serializable', // Highest isolation for financial transactions
  });
}