import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fileUpload from 'express-fileupload';
import path from 'path';
import fs from 'fs';
import { PrismaClient } from '@prisma/client';

import ttsRoutes from './routes/tts';
import voiceRoutes from './routes/voices';
import chatRoutes from './routes/chat';
import llmRoutes from './routes/llm';
import settingsRoutes from './routes/settings';
import authRoutes from './routes/auth';
import paymentsRoutes from './routes/payments';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5012;
const prisma = new PrismaClient();

// Ensure data directories exist
const audioDir = path.join(__dirname, '../data/audio');
const voicesDir = path.join(__dirname, '../data/voices');
const agentsDir = path.join(__dirname, '../data/agents');
fs.mkdirSync(audioDir, { recursive: true });
fs.mkdirSync(voicesDir, { recursive: true });
fs.mkdirSync(agentsDir, { recursive: true });

// Middleware
app.use(cors());
app.use(express.json());
app.use(fileUpload({
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max
  useTempFiles: true,
  tempFileDir: '/tmp/',
}));
app.use('/api/audio', express.static(audioDir));

// Health check
app.get('/api/health', async (req, res) => {
  let dbStatus = 'unknown';
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch (e) {
    dbStatus = 'disconnected';
  }

  res.json({ 
    status: 'ok', 
    service: 'InnoVoice API',
    version: '2.0.0',
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/tts', ttsRoutes);
app.use('/api/voices', voiceRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/llm', llmRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/payments', paymentsRoutes);

// Convenience route for plans
app.use('/api/plans', paymentsRoutes);

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// Database connection and server start
async function start() {
  try {
    // Test database connection
    await prisma.$connect();
    console.log('📦 Database connected');

    // Run migrations in production
    if (process.env.NODE_ENV === 'production') {
      const { execSync } = await import('child_process');
      try {
        execSync('npx prisma migrate deploy', { stdio: 'inherit' });
        console.log('📦 Migrations applied');
      } catch (e) {
        console.log('📦 No pending migrations or migration failed (may be first run)');
      }
    }

    app.listen(PORT, () => {
      console.log(`🎤 InnoVoice API v2.0 running on port ${PORT}`);
      console.log(`📚 Docs: http://localhost:${PORT}/api/health`);
      console.log(`💳 Payments: DirectPay/NexusPay integrated`);
    });
  } catch (error) {
    console.error('Failed to start:', error);
    process.exit(1);
  }
}

start();

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('Shutting down...');
  await prisma.$disconnect();
  process.exit(0);
});
