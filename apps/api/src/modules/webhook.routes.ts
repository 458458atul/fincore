import { Router, Request, Response } from 'express';
import { verifySignature, processWebhook } from './webhook.service';

const router = Router();

router.post('/payment', async (req: Request, res: Response) => {
  try {
    // Signature check (Header se)
    const signature = req.headers['x-webhook-signature'] as string;
    
    // Important: express.json() ki wajah se req.body object hai, 
    // asli signature verify karne ke liye raw body chahiye hoti hai, 
    // par mock ke liye hum JSON.stringify use kar rahe hain.
    const payloadString = JSON.stringify(req.body);

    if (!verifySignature(payloadString, signature)) {
      return res.status(401).json({ error: { code: 'INVALID_SIGNATURE', message: 'Invalid webhook signature' } });
    }

    const { eventId, eventType } = req.body;
    if (!eventId || !eventType) {
      return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Missing eventId or eventType' } });
    }

    const result = await processWebhook(eventId, eventType, req.body);
    
    // Agar duplicate hai toh bhi 200 OK return karte hain (Standard practice)
    res.status(200).json({ received: true, ...result });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'WEBHOOK_FAILED', message: error.message } });
  }
});

export default router;