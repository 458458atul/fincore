import { prisma } from '../lib/prisma';

// Random 12-digit account number generator
function generateAccountNumber(): string {
  return Math.floor(100000000000 + Math.random() * 900000000000).toString();
}

export async function createAccount(userId: string) {
  // Check if user already has an account
  const existing = await prisma.account.findFirst({ where: { userId } });
  if (existing) {
    throw new Error('User already has an account');
  }

  // Create account and wallet in a transaction
  const account = await prisma.account.create({
    data: {
      userId,
      accountNumber: generateAccountNumber(),
      currency: 'INR',
      type: 'wallet',
      status: 'active',
      wallet: {
        create: {
          balance: 0,
          availableBalance: 0,
          heldBalance: 0,
        },
      },
    },
    include: { wallet: true },
  });

  return account;
}

export async function getAccountWithBalance(userId: string) {
  const account = await prisma.account.findFirst({
    where: { userId },
    include: { wallet: true },
  });

  if (!account) {
    throw new Error('Account not found');
  }

  return account;
}