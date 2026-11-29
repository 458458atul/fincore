import { Router, Request, Response } from 'express';
import { createAccount, getAccountWithBalance } from './account.service';
import jwt from 'jsonwebtoken';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

// Middleware to verify JWT Token
const authenticate = (req: Request, res: Response, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'No token provided' } });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    (req as any).userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token' } });
  }
};

// Create Account Route
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const account = await createAccount(userId);
    res.status(201).json({ message: 'Account created successfully', account });
  } catch (error: any) {
    res.status(400).json({ error: { code: 'ACCOUNT_CREATION_FAILED', message: error.message } });
  }
});

// Get My Account & Balance
router.get('/me', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const account = await getAccountWithBalance(userId);
    res.status(200).json({ account });
  } catch (error: any) {
    res.status(404).json({ error: { code: 'ACCOUNT_NOT_FOUND', message: error.message } });
  }
});

export default router;