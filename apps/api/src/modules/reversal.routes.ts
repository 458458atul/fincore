import { Router, Request, Response } from 'express';
import { reverseTransaction } from './reversal.service';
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

// Reverse Transaction Route
router.post('/:transactionId', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
   const transactionId = req.params.transactionId as string;

    const reversalTxn = await reverseTransaction(userId, transactionId);
    res.status(200).json({ message: 'Transaction reversed successfully', transaction: reversalTxn });
  } catch (error: any) {
    res.status(400).json({ error: { code: 'REVERSAL_FAILED', message: error.message } });
  }
});

export default router;