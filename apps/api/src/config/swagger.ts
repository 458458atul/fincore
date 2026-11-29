export const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'FinCore API Documentation',
    version: '1.0.0',
    description: 'API documentation for the FinCore Digital Wallet platform.',
  },
  servers: [
    {
      url: 'http://localhost:4000/api/v1',
      description: 'Development server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/auth/register': {
      post: {
        tags: ['Authentication'],
        summary: 'Register a new user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  email: { type: 'string', example: 'user@example.com' },
                  password: { type: 'string', example: 'password123' },
                  fullName: { type: 'string', example: 'John Doe' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'User registered successfully' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Authentication'],
        summary: 'Login to get JWT token',
        security: [], // No token needed for login
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  email: { type: 'string', example: 'user@example.com' },
                  password: { type: 'string', example: 'password123' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Login successful' },
        },
      },
    },
    '/accounts/me': {
      get: {
        tags: ['Accounts'],
        summary: 'Get logged-in user account and wallet balance',
        responses: {
          200: { description: 'Account details fetched' },
        },
      },
    },
    '/transfers': {
      post: {
        tags: ['Transfers'],
        summary: 'Transfer money to another account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  toAccountId: { type: 'string', format: 'uuid' },
                  amount: { type: 'number', example: 100 },
                  idempotencyKey: { type: 'string', example: 'txn-12345' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Transfer successful' },
          400: { description: 'Insufficient funds or validation error' },
        },
      },
    },
    '/transactions': {
      get: {
        tags: ['Statements'],
        summary: 'Get user transaction history (Paginated)',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: {
          200: { description: 'List of transactions' },
        },
      },
    },
  },
};