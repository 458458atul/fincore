import { prisma } from '../lib/prisma';
import { Router, Request, Response } from 'express';
import { createTransfer } from './transfer.service';
import { z } from 'zod';
import jwt from 'jsonwebtoken';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

// Middleware to verify JWT
const authenticate = (req: Request, res: Response, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'No token provided' } });
  }
  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET) as { userId: string };
    (req as any).userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Invalid token' } });
  }
};

// Validation Schema
const transferSchema = z.object({
  toAccountId: z.string().uuid(),
  amount: z.number().positive(),
  idempotencyKey: z.string().min(1),
});

// Transfer Route
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    const parsed = transferSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: parsed.error.issues } });
    }

    // Get sender's account ID from token
    const userId = (req as any).userId;
    const fromAccount = await prisma.account.findFirst({ where: { userId } });
    if (!fromAccount) {
      return res.status(404).json({ error: { code: 'ACCOUNT_NOT_FOUND', message: 'Sender account not found' } });
    }

    const transaction = await createTransfer({
      fromAccountId: fromAccount.id,
      toAccountId: parsed.data.toAccountId,
      amount: parsed.data.amount,
      idempotencyKey: parsed.data.idempotencyKey,
    });

    res.status(201).json({ message: 'Transfer successful', transaction });
  } catch (error: any) {
    res.status(400).json({ error: { code: 'TRANSFER_FAILED', message: error.message } });
  }
});

export default router;