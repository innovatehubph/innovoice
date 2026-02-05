import { Router, Request, Response } from 'express';
import { Plan } from '@prisma/client';
import { directPayService } from '../services/directpay';
import { subscriptionService } from '../services/subscription';
import { authenticateJWT, requireAdmin } from '../middleware/auth';
import { PLAN_CONFIG } from '../services/auth';

const router = Router();

// Get available plans
router.get('/plans', async (req: Request, res: Response) => {
  try {
    const plans = await subscriptionService.getPlans();
    res.json({ plans });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Subscribe to a plan
router.post('/subscribe', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const { plan } = req.body;

    if (!plan || !PLAN_CONFIG[plan as Plan]) {
      return res.status(400).json({ error: 'Invalid plan selected' });
    }

    if (plan === 'FREE') {
      return res.status(400).json({ 
        error: 'Free plan is already active by default',
        hint: 'Select a paid plan to upgrade'
      });
    }

    const planConfig = PLAN_CONFIG[plan as Plan];

    // Check if already on this plan
    const currentSub = await subscriptionService.getSubscription(req.user!.id);
    if (currentSub.plan === plan && currentSub.status === 'ACTIVE') {
      return res.status(400).json({ 
        error: 'You are already on this plan',
        subscription: currentSub,
      });
    }

    // Create payment
    const payment = await directPayService.createSubscriptionPayment(
      req.user!.id,
      plan as Plan
    );

    res.json({
      success: true,
      message: `Pay ₱${planConfig.price} to upgrade to ${planConfig.name}`,
      payment,
    });
  } catch (error: any) {
    console.error('Subscribe error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Check payment status
router.get('/status/:transactionId', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const { transactionId } = req.params;
    const status = await directPayService.checkPaymentStatus(transactionId);
    res.json(status);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// DirectPay webhook
router.post('/webhook', async (req: Request, res: Response) => {
  try {
    console.log('Webhook received:', req.body);

    // Quick response
    res.json({ received: true });

    // Process async
    const result = await directPayService.processWebhook(req.body);
    console.log('Webhook processed:', result);
  } catch (error: any) {
    console.error('Webhook error:', error.message);
    res.status(200).json({ received: true, error: error.message });
  }
});

// Cancel subscription (downgrade to free)
router.post('/cancel', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();

    await prisma.subscription.update({
      where: { userId: req.user!.id },
      data: { status: 'CANCELLED' },
    });

    res.json({
      success: true,
      message: 'Subscription cancelled. You will be downgraded to Free at the end of your billing period.',
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== ADMIN ROUTES ====================

// Get admin stats
router.get('/admin/stats', authenticateJWT, requireAdmin, async (req: Request, res: Response) => {
  try {
    const revenue = await subscriptionService.getRevenueStats();
    const balance = await directPayService.getBalance();

    res.json({
      ...revenue,
      walletBalance: balance,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get all users (admin)
router.get('/admin/users', authenticateJWT, requireAdmin, async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    const result = await subscriptionService.getAllUsers(page, limit);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get all transactions (admin)
router.get('/admin/transactions', authenticateJWT, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();
    
    const transactions = await prisma.transaction.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        user: {
          select: { email: true, name: true }
        }
      }
    });

    res.json({ transactions });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get platform usage stats (admin)
router.get('/admin/usage', authenticateJWT, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Total usage
    const totalUsage = await prisma.usageLog.aggregate({
      _sum: { charsUsed: true },
      _count: true,
    });

    // Today's usage
    const todayUsage = await prisma.usageLog.aggregate({
      where: { createdAt: { gte: today } },
      _sum: { charsUsed: true },
      _count: true,
    });

    // Active users (used in last 7 days)
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const activeUsers = await prisma.usageLog.groupBy({
      by: ['userId'],
      where: { createdAt: { gte: weekAgo } },
    });

    res.json({
      totalChars: totalUsage._sum?.charsUsed || 0,
      totalRequests: totalUsage._count,
      todayChars: todayUsage._sum?.charsUsed || 0,
      todayRequests: todayUsage._count,
      activeUsers: activeUsers.length,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update user plan (admin)
router.post('/admin/update-plan', authenticateJWT, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { userId, plan } = req.body;

    if (!userId || !plan) {
      return res.status(400).json({ error: 'userId and plan are required' });
    }

    if (!PLAN_CONFIG[plan as Plan]) {
      return res.status(400).json({ error: 'Invalid plan' });
    }

    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();

    const planConfig = PLAN_CONFIG[plan as Plan];

    const subscription = await prisma.subscription.update({
      where: { userId },
      data: {
        plan: plan as Plan,
        charsLimit: planConfig.charsLimit,
        status: 'ACTIVE',
      },
    });

    res.json({
      success: true,
      message: `User upgraded to ${plan}`,
      subscription,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get payment environment (admin)
router.get('/admin/environment', authenticateJWT, requireAdmin, async (req: Request, res: Response) => {
  try {
    const envInfo = await directPayService.getEnvironmentInfo();
    res.json(envInfo);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Toggle payment environment (admin)
router.post('/admin/environment', authenticateJWT, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { environment } = req.body;

    if (!environment || !['SANDBOX', 'PRODUCTION'].includes(environment)) {
      return res.status(400).json({ error: 'Invalid environment. Use SANDBOX or PRODUCTION' });
    }

    await directPayService.setPaymentEnvironment(environment, req.user?.email);

    const envInfo = await directPayService.getEnvironmentInfo();
    res.json({
      success: true,
      message: `Payment environment switched to ${environment}`,
      ...envInfo,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Simulate payment success (sandbox only)
router.post('/admin/simulate-payment', authenticateJWT, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { transactionId } = req.body;

    if (!transactionId) {
      return res.status(400).json({ error: 'transactionId is required' });
    }

    await directPayService.simulatePayment(transactionId);

    res.json({
      success: true,
      message: 'Payment simulated successfully. Subscription activated.',
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get single user details (admin)
router.get('/admin/users/:userId', authenticateJWT, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        subscription: true,
        apiKeys: {
          select: { id: true, name: true, createdAt: true }
        },
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        usageLogs: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        _count: {
          select: { apiKeys: true, usageLogs: true, transactions: true }
        }
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
