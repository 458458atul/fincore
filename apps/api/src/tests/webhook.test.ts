import request from 'supertest';
import app from '../server';
import { prisma } from '../lib/prisma';
import crypto from 'crypto';

const WEBHOOK_SECRET = 'whsec_test_secret_123';

function generateSignature(payload: string): string {
  return crypto.createHmac('sha256', WEBHOOK_SECRET).update(payload).digest('hex');
}

describe('Webhook API', () => {
  const eventId = 'evt_test_' + Date.now();
  const payload = { eventId, eventType: 'payment.success', amount: 1000 };
  const payloadString = JSON.stringify(payload);
  const signature = generateSignature(payloadString);

  afterAll(async () => {
    await prisma.providerEvent.deleteMany({ where: { eventId } });
    await prisma.$disconnect();
  });

  it('should accept valid webhook and save event', async () => {
    const res = await request(app)
      .post('/api/v1/webhooks/payment')
      .set('x-webhook-signature', signature)
      .send(payload);
    
    expect(res.status).toBe(200);
    expect(res.body.received).toBe(true);
    expect(res.body.duplicate).toBe(false);
    expect(res.body.event.eventId).toBe(eventId);
  });

  it('should detect duplicate event (Idempotency)', async () => {
    const res = await request(app)
      .post('/api/v1/webhooks/payment')
      .set('x-webhook-signature', signature)
      .send(payload);
    
    expect(res.status).toBe(200);
    expect(res.body.received).toBe(true);
    expect(res.body.duplicate).toBe(true);
    expect(res.body.message).toBe('Event already processed');
  });

  it('should reject webhook with invalid signature', async () => {
    const res = await request(app)
      .post('/api/v1/webhooks/payment')
      .set('x-webhook-signature', 'fake_signature_123')
      .send(payload);
    
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_SIGNATURE');
  });
});