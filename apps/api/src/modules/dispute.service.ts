import { prisma } from '../lib/prisma';

export async function createDispute(userId: string, data: { transactionId: string; reason: string; description: string }) {
  // 1. Verify transaction exists and belongs to user
  const account = await prisma.account.findFirst({ where: { userId } });
  if (!account) throw new Error('Account not found');

  const txn = await prisma.transaction.findFirst({
    where: {
      id: data.transactionId,
      OR: [{ fromAccountId: account.id }, { toAccountId: account.id }],
    },
  });
  if (!txn) throw new Error('Transaction not found or does not belong to you');

  // 2. Check if dispute already exists
  const existing = await prisma.dispute.findFirst({ where: { transactionId: data.transactionId } });
  if (existing) throw new Error('Dispute already exists for this transaction');

  // 3. Create dispute
  return await prisma.dispute.create({
    data: {
      transactionId: data.transactionId,
      userId,
      reason: data.reason,
      description: data.description,
      status: 'open',
    },
  });
}

export async function listDisputes(userId: string, role: string) {
  // Agar Support Agent ya Admin hai, toh sabki disputes dikhao
  if (role === 'support_agent' || role === 'ops_analyst' || role === 'platform_admin') {
    return await prisma.dispute.findMany({
      include: { transaction: true, user: { select: { email: true, fullName: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
  
  // Agar Customer hai, toh sirf apni disputes dikhao
  return await prisma.dispute.findMany({
    where: { userId },
    include: { transaction: true },
    orderBy: { createdAt: 'desc' },
  });
}

export async function updateDisputeStatus(disputeId: string, status: string, resolution?: string) {
  const dispute = await prisma.dispute.findUnique({ where: { id: disputeId } });
  if (!dispute) throw new Error('Dispute not found');

  return await prisma.dispute.update({
    where: { id: disputeId },
    data: {
      status,
      resolution,
      resolvedAt: status === 'resolved' || status === 'closed' ? new Date() : null,
    },
  });
}