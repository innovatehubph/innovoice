import { PrismaClient, Plan, Subscription } from '@prisma/client';
import { PLAN_CONFIG } from './auth';

const prisma = new PrismaClient();

class SubscriptionService {
  async getSubscription(userId: string) {
    let subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    // Create free subscription if doesn't exist
    if (!subscription) {
      const periodEnd = new Date();
      periodEnd.setMonth(periodEnd.getMonth() + 1);

      subscription = await prisma.subscription.create({
        data: {
          userId,
          plan: 'FREE',
          charsLimit: PLAN_CONFIG.FREE.charsLimit,
          periodEnd,
        },
      });
    }

    // Check if period has ended and reset
    if (new Date() > subscription.periodEnd) {
      const newPeriodEnd = new Date();
      newPeriodEnd.setMonth(newPeriodEnd.getMonth() + 1);

      subscription = await prisma.subscription.update({
        where: { userId },
        data: {
          charsUsed: 0,
          periodStart: new Date(),
          periodEnd: newPeriodEnd,
        },
      });
    }

    return {
      ...subscription,
      planName: PLAN_CONFIG[subscription.plan].name,
      charsRemaining: subscription.charsLimit - subscription.charsUsed,
      usagePercent: Math.round((subscription.charsUsed / subscription.charsLimit) * 100),
    };
  }

  async checkUsageLimit(userId: string, charsNeeded: number): Promise<{
    allowed: boolean;
    remaining: number;
    limit: number;
    used: number;
    plan: Plan;
  }> {
    const subscription = await this.getSubscription(userId);
    const remaining = subscription.charsLimit - subscription.charsUsed;

    return {
      allowed: remaining >= charsNeeded,
      remaining,
      limit: subscription.charsLimit,
      used: subscription.charsUsed,
      plan: subscription.plan,
    };
  }

  async recordUsage(
    userId: string,
    chars: number,
    endpoint: string,
    voiceId?: string,
    apiKeyId?: string,
    success: boolean = true
  ) {
    // Update subscription chars used
    await prisma.subscription.update({
      where: { userId },
      data: {
        charsUsed: { increment: chars },
      },
    });

    // Log usage
    await prisma.usageLog.create({
      data: {
        userId,
        apiKeyId,
        endpoint,
        charsUsed: chars,
        voiceId,
        success,
      },
    });
  }

  async getUsageStats(userId: string, days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const logs = await prisma.usageLog.findMany({
      where: {
        userId,
        createdAt: { gte: startDate },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Aggregate by day
    const dailyUsage: Record<string, number> = {};
    const voiceUsage: Record<string, number> = {};

    logs.forEach(log => {
      const day = log.createdAt.toISOString().split('T')[0];
      dailyUsage[day] = (dailyUsage[day] || 0) + log.charsUsed;

      if (log.voiceId) {
        voiceUsage[log.voiceId] = (voiceUsage[log.voiceId] || 0) + log.charsUsed;
      }
    });

    const totalChars = logs.reduce((sum, log) => sum + log.charsUsed, 0);
    const totalRequests = logs.length;

    return {
      totalChars,
      totalRequests,
      dailyUsage,
      voiceUsage,
      recentLogs: logs.slice(0, 20),
    };
  }

  async getUserTransactions(userId: string) {
    return prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }

  async getPlans() {
    return Object.entries(PLAN_CONFIG).map(([key, config]) => ({
      id: key,
      name: config.name,
      price: config.price,
      charsLimit: config.charsLimit,
      features: this.getPlanFeatures(key as Plan),
    }));
  }

  private getPlanFeatures(plan: Plan): string[] {
    const features: Record<Plan, string[]> = {
      FREE: [
        '10,000 characters/month',
        '66+ voices',
        '15 languages',
        'Standard quality',
        'Community support',
      ],
      STARTER: [
        '100,000 characters/month',
        'All voices',
        'No watermark',
        'Priority processing',
        'Email support',
      ],
      PRO: [
        '500,000 characters/month',
        'All voices',
        'Batch processing',
        'Emotion markup',
        'Priority support',
        'API webhooks',
      ],
      ENTERPRISE: [
        '2,000,000 characters/month',
        'All voices',
        'Voice cloning',
        'AI Agents',
        'Dedicated support',
        'Custom integrations',
        'SLA guarantee',
      ],
    };
    return features[plan];
  }

  // Admin functions
  async getAllUsers(page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        include: {
          subscription: true,
          _count: {
            select: { usageLogs: true, transactions: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count(),
    ]);

    return {
      users: users.map(u => {
        const { passwordHash, ...safe } = u;
        return safe;
      }),
      total,
      pages: Math.ceil(total / limit),
      page,
    };
  }

  async getRevenueStats() {
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const [totalRevenue, thisMonthRevenue, lastMonthRevenue, planCounts] = await Promise.all([
      prisma.transaction.aggregate({
        where: { status: 'SUCCESS', type: 'SUBSCRIPTION' },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: {
          status: 'SUCCESS',
          type: 'SUBSCRIPTION',
          createdAt: { gte: thisMonth },
        },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: {
          status: 'SUCCESS',
          type: 'SUBSCRIPTION',
          createdAt: { gte: lastMonth, lt: thisMonth },
        },
        _sum: { amount: true },
      }),
      prisma.subscription.groupBy({
        by: ['plan'],
        _count: true,
      }),
    ]);

    return {
      totalRevenue: totalRevenue._sum.amount || 0,
      thisMonthRevenue: thisMonthRevenue._sum.amount || 0,
      lastMonthRevenue: lastMonthRevenue._sum.amount || 0,
      planDistribution: planCounts,
    };
  }
}

export const subscriptionService = new SubscriptionService();
