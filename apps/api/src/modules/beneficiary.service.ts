import { prisma } from '../lib/prisma';

export async function addBeneficiary(userId: string, data: { name: string; accountNumber: string; bankCode: string; nickname?: string }) {
  return await prisma.beneficiary.create({
    data: {
      userId,
      name: data.name,
      accountNumber: data.accountNumber,
      bankCode: data.bankCode,
      nickname: data.nickname,
    },
  });
}

export async function listBeneficiaries(userId: string) {
  return await prisma.beneficiary.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function deleteBeneficiary(userId: string, beneficiaryId: string) {
  const beneficiary = await prisma.beneficiary.findFirst({
    where: { id: beneficiaryId, userId },
  });

  if (!beneficiary) {
    throw new Error('Beneficiary not found or unauthorized');
  }

  return await prisma.beneficiary.delete({
    where: { id: beneficiaryId },
  });
}