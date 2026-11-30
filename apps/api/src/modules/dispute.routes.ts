import { Router, Request, Response } from 'express';
import { createDispute, listDisputes, updateDisputeStatus } from './dispute.service';
import { z } from 'zod';
import jwt from 'jsonwebtoken';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

// Middleware to verify JWT and attach role
const authenticate = (req: Request, res: Response, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'No token provided' } });
  }
  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET) as { userId: string; role: string };
    (req as any).userId = decoded.userId;
    (req as any).role = decoded.role;
    next();
  } catch (error) {
    return res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Invalid token' } });
  }
};

// Create Dispute (Customer)
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    const schema = z.object({
      transactionId: z.string().uuid(),
      reason: z.string().min(5),
      description: z.string().min(10),
    });
    
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: parsed.error.issues } });
    }

    const userId = (req as any).userId;
    const dispute = await createDispute(userId, parsed.data);
    res.status(201).json({ message: 'Dispute raised successfully', dispute });
  } catch (error: any) {
    res.status(400).json({ error: { code: 'DISPUTE_CREATION_FAILED', message: error.message } });
  }
});

// List Disputes (Customer sees own, Agent sees all)
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const role = (req as any).role;
    const disputes = await listDisputes(userId, role);
    res.status(200).json({ disputes });
  } catch (error: any) {
    res.status(400).json({ error: { code: 'FETCH_FAILED', message: error.message } });
  }
});

// Update Dispute Status (Agent/Admin only)
router.patch('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const role = (req as any).role;
    if (role !== 'support_agent' && role !== 'ops_analyst' && role !== 'platform_admin') {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only agents can update disputes' } });
    }

    const schema = z.object({
      status: z.enum(['investigating', 'resolved', 'closed']),
      resolution: z.string().optional(),
    });
    
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: parsed.error.issues } });
    }

   const disputeId = req.params.id as string;
    const dispute = await updateDisputeStatus(disputeId, parsed.data.status, parsed.data.resolution);
    res.status(200).json({ message: 'Dispute updated successfully', dispute });
  } catch (error: any) {
    res.status(400).json({ error: { code: 'UPDATE_FAILED', message: error.message } });
  }
});

export default router;