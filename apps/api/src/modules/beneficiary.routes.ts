import { Router, Request, Response } from 'express';
import { addBeneficiary, listBeneficiaries, deleteBeneficiary } from './beneficiary.service';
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
const addSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  accountNumber: z.string().min(10, 'Invalid account number'),
  bankCode: z.string().min(1, 'Bank code is required'),
  nickname: z.string().optional(),
});

// Add Beneficiary
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    const parsed = addSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: parsed.error.issues } });
    }

    const userId = (req as any).userId;
    const beneficiary = await addBeneficiary(userId, parsed.data);
    res.status(201).json({ message: 'Beneficiary added successfully', beneficiary });
  } catch (error: any) {
    res.status(400).json({ error: { code: 'ADD_FAILED', message: error.message } });
  }
});

// List Beneficiaries
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const beneficiaries = await listBeneficiaries(userId);
    res.status(200).json({ beneficiaries });
  } catch (error: any) {
    res.status(400).json({ error: { code: 'FETCH_FAILED', message: error.message } });
  }
});

// Delete Beneficiary
router.delete('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const beneficiaryId = req.params.id as string;
    await deleteBeneficiary(userId, beneficiaryId);
    res.status(200).json({ message: 'Beneficiary deleted successfully' });
  } catch (error: any) {
    res.status(400).json({ error: { code: 'DELETE_FAILED', message: error.message } });
  }
});

export default router;