import request from 'supertest';
import app from '../server';
import { prisma } from '../lib/prisma';

describe('Transfer Engine & Ledger', () => {
  let senderToken: string;
  let receiverToken: string;
  let senderAccountId: string;
  let receiverAccountId: string;

  // Setup: Test users aur unke accounts banao
  beforeAll(async () => {
    // 1. Create Sender
    await request(app).post('/api/v1/auth/register').send({
      email: 'sender-jest@example.com',
      password: 'password123',
      fullName: 'Sender Jest',
    });
    const senderLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'sender-jest@example.com',
      password: 'password123',
    });
    senderToken = senderLogin.body.token;

    const senderAcc = await request(app)
      .post('/api/v1/accounts')
      .set('Authorization', `Bearer ${senderToken}`);
    senderAccountId = senderAcc.body.account.id;

    // 2. Create Receiver
    await request(app).post('/api/v1/auth/register').send({
      email: 'receiver-jest@example.com',
      password: 'password123',
      fullName: 'Receiver Jest',
    });
    const receiverLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'receiver-jest@example.com',
      password: 'password123',
    });
    receiverToken = receiverLogin.body.token;

    const receiverAcc = await request(app)
      .post('/api/v1/accounts')
      .set('Authorization', `Bearer ${receiverToken}`);
    receiverAccountId = receiverAcc.body.account.id;

    // 3. Sender ke account mein 1000 daalo (Direct DB se, kyunki deposit API nahi hai)
    await prisma.wallet.update({
      where: { accountId: senderAccountId },
      data: { balance: 1000, availableBalance: 1000 },
    });
  });

  // Cleanup: Test ke baad data delete karo
  afterAll(async () => {
    await prisma.ledgerEntry.deleteMany({
      where: {
        transaction: {
          OR: [
            { fromAccountId: senderAccountId },
            { toAccountId: senderAccountId },
          ],
        },
      },
    });
    await prisma.transaction.deleteMany({
      where: {
        OR: [
          { fromAccountId: senderAccountId },
          { toAccountId: senderAccountId },
        ],
      },
    });
    await prisma.wallet.deleteMany({
      where: { accountId: { in: [senderAccountId, receiverAccountId] } },
    });
    await prisma.account.deleteMany({
      where: { id: { in: [senderAccountId, receiverAccountId] } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: ['sender-jest@example.com', 'receiver-jest@example.com'] } },
    });
    await prisma.$disconnect();
  });

  // Test 1: Success Path
  it('should transfer money successfully and update balances', async () => {
    const res = await request(app)
      .post('/api/v1/transfers')
      .set('Authorization', `Bearer ${senderToken}`)
      .send({
        toAccountId: receiverAccountId,
        amount: 200,
        idempotencyKey: 'test-transfer-1',
      });

    expect(res.status).toBe(201);
    expect(res.body.message).toBe('Transfer successful');

    // Check Balances
    const senderWallet = await prisma.wallet.findUnique({ where: { accountId: senderAccountId } });
    const receiverWallet = await prisma.wallet.findUnique({ where: { accountId: receiverAccountId } });

    expect(Number(senderWallet?.balance)).toBe(800); // 1000 - 200
    expect(Number(receiverWallet?.balance)).toBe(200);
  });

  // Test 2: Idempotency (Duplicate Request)
  it('should not double debit if same idempotencyKey is used', async () => {
    // Same key use kar rahe hain jo upar use kiya tha
    const res = await request(app)
      .post('/api/v1/transfers')
      .set('Authorization', `Bearer ${senderToken}`)
      .send({
        toAccountId: receiverAccountId,
        amount: 200,
        idempotencyKey: 'test-transfer-1', // Same key
      });

    // Status 201 aayega kyunki controller purana transaction return karta hai
    expect(res.status).toBe(201);

    // Check balances (wahi 800 aur 200 hone chahiye, aur minus nahi hona chahiye)
    const senderWallet = await prisma.wallet.findUnique({ where: { accountId: senderAccountId } });
    expect(Number(senderWallet?.balance)).toBe(800); // 800 hi rahega
  });

  // Test 3: Failure Path (Insufficient Funds)
  it('should fail transfer if insufficient funds', async () => {
    const res = await request(app)
      .post('/api/v1/transfers')
      .set('Authorization', `Bearer ${senderToken}`)
      .send({
        toAccountId: receiverAccountId,
        amount: 5000, // 5000 > 800 (current balance)
        idempotencyKey: 'test-transfer-2',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('TRANSFER_FAILED');
    expect(res.body.error.message).toBe('Insufficient funds');
  });
});