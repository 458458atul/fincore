import { Router } from 'express';
import { z } from 'zod';
import { registerUser, loginUser } from './auth.service';

const router = Router();

// Validation Schemas
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  fullName: z.string().min(2, 'Full name is required'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

// Register Route
router.post('/register', async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: parsed.error.issues } });
    }

    const user = await registerUser(parsed.data);
    res.status(201).json({ message: 'User registered successfully', user });
  } catch (error: any) {
    res.status(400).json({ error: { code: 'REGISTRATION_FAILED', message: error.message } });
  }
});

// Login Route
router.post('/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', details: parsed.error.issues } });
    }

    const result = await loginUser(parsed.data);
    res.status(200).json({ message: 'Login successful', ...result });
  } catch (error: any) {
    res.status(401).json({ error: { code: 'LOGIN_FAILED', message: error.message } });
  }
});

export default router;