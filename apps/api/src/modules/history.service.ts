import { prisma } from '../lib/prisma';

export async function getTransactionHistory(userId: string, page: number = 1, limit: number = 10) {
  // Get user's account
  const account = await prisma.account.findFirst({ where: { userId } });
  if (!account) throw new Error('Account not found');

  // Calculate pagination
  const skip = (page - 1) * limit;

  // Fetch transactions where user is either sender or receiver
  const transactions = await prisma.transaction.findMany({
    where: {
      OR: [
        { fromAccountId: account.id },
        { toAccountId: account.id },
      ],
    },
    orderBy: { createdAt: 'desc' },
    skip: skip,
    take: limit,
    include: {
      ledgerEntries: true,
    },
  });

  // Total count for pagination
  const total = await prisma.transaction.count({
    where: {
      OR: [
        { fromAccountId: account.id },
        { toAccountId: account.id },
      ],
    },
  });

  return {
    data: transactions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}