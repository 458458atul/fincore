import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { swaggerDocument } from './config/swagger';

// Routes
import authRoutes from './modules/auth.routes';
import accountRoutes from './modules/account.routes';
import transferRoutes from './modules/transfer.routes';
import historyRoutes from './modules/history.routes';
import reversalRoutes from './modules/reversal.routes';
import beneficiaryRoutes from './modules/beneficiary.routes';
import disputeRoutes from './modules/dispute.routes';
import webhookRoutes from './modules/webhook.routes';

import { prisma } from './lib/prisma';
import { env } from './config/env';

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// --- SWAGGER DOCS ---
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// --- API ROUTES ---
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/accounts', accountRoutes);
app.use('/api/v1/transfers', transferRoutes);
app.use('/api/v1/transactions', historyRoutes);
app.use('/api/v1/reversals', reversalRoutes);
app.use('/api/v1/beneficiaries', beneficiaryRoutes);
app.use('/api/v1/disputes', disputeRoutes);
app.use('/api/v1/webhooks', webhookRoutes);

// --- HEALTH CHECK API ---
app.get('/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      database: 'disconnected',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// --- SERVER START ---
if (process.env.NODE_ENV !== 'test') {
  app.listen(env.PORT, () => {
    console.log(`🚀 Server running on http://localhost:${env.PORT}`);
    console.log(`🏥 Health check: http://localhost:${env.PORT}/health`);
    console.log(`📚 Swagger Docs: http://localhost:${env.PORT}/api-docs`);
  });
}

export default app; // Test ke liye export kiya