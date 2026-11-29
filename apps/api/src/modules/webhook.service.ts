import { prisma } from '../lib/prisma';
import crypto from 'crypto';

const WEBHOOK_SECRET = 'whsec_test_secret_123';

// Verify Signature (Mock logic)
export function verifySignature(payload: string, signature: string): boolean {
  if (!signature) return false;
  // Asli duniya mein hum HMAC use karte hain:
  const expectedSignature = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(payload)
    .digest('hex');
  
  return signature === expectedSignature;
}

export async function processWebhook(eventId: string, eventType: string, payload: any) {
  // 1. Deduplication Check (Kya ye event pehle aaya hai?)
  const existing = await prisma.providerEvent.findUnique({
    where: { eventId },
  });

  if (existing) {
    return { duplicate: true, message: 'Event already processed' };
  }

  // 2. Save new event
  const newEvent = await prisma.providerEvent.create({
    data: {
      eventId,
      eventType,
      payload,
      provider: 'mock_provider',
      status: 'processed',
    },
  });

  // Yahan hum aage chalkar payment status update karenge
  // Filhaal hum sirf event save kar rahe hain.

  return { duplicate: false, event: newEvent };
}