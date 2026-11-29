import request from 'supertest';
import app from '../server';
import { prisma } from '../lib/prisma';

describe('Auth API', () => {
  // Test ke baad database clean up
  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { contains: 'jest-test' } } });
    await prisma.$disconnect();
  });

  it('should register a new user successfully', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'jest-test@example.com',
        password: 'password123',
        fullName: 'Jest Test User'
      });

    expect(res.status).toBe(201);
    expect(res.body.message).toBe('User registered successfully');
    expect(res.body.user.email).toBe('jest-test@example.com');
  });

  it('should fail to register if email already exists', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'jest-test@example.com', // Same email
        password: 'password123',
        fullName: 'Duplicate User'
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('REGISTRATION_FAILED');
  });

  it('should login successfully and return a token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'jest-test@example.com',
        password: 'password123'
      });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Login successful');
    expect(res.body.token).toBeDefined();
  });

  it('should fail login with incorrect password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'jest-test@example.com',
        password: 'wrongpassword'
      });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('LOGIN_FAILED');
  });
});