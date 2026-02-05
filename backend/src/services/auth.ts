import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { PrismaClient, User, Plan } from '@prisma/client';

const prisma = new PrismaClient();

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-me';
const JWT_EXPIRY = '7d';

interface TokenPayload {
  userId: string;
  email: string;
  role: string;
}

// Plan configurations
export const PLAN_CONFIG: Record<Plan, { price: number; charsLimit: number; name: string }> = {
  FREE: { price: 0, charsLimit: 10000, name: 'Free' },
  STARTER: { price: 299, charsLimit: 100000, name: 'Starter' },
  PRO: { price: 999, charsLimit: 500000, name: 'Pro' },
  ENTERPRISE: { price: 2999, charsLimit: 2000000, name: 'Enterprise' },
};

class AuthService {
  async register(email: string, password: string, name?: string) {
    // Check if user exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new Error('Email already registered');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user with free subscription
    const periodEnd = new Date();
    periodEnd.setMonth(periodEnd.getMonth() + 1);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        subscription: {
          create: {
            plan: 'FREE',
            charsLimit: PLAN_CONFIG.FREE.charsLimit,
            periodEnd,
          },
        },
      },
      include: { subscription: true },
    });

    // Generate API key
    const apiKey = await this.generateApiKey(user.id, 'Default API Key');

    // Generate JWT
    const token = this.generateToken(user);

    return {
      user: this.sanitizeUser(user),
      token,
      apiKey: apiKey.key,
    };
  }

  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { subscription: true },
    });

    if (!user) {
      throw new Error('Invalid email or password');
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      throw new Error('Invalid email or password');
    }

    const token = this.generateToken(user);

    return {
      user: this.sanitizeUser(user),
      token,
    };
  }

  generateToken(user: User): string {
    const payload: TokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY });
  }

  verifyToken(token: string): TokenPayload {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  }

  async generateApiKey(userId: string, name: string = 'API Key') {
    // Generate a random API key
    const rawKey = `iv_${crypto.randomBytes(32).toString('hex')}`;
    const keyPrefix = rawKey.substring(0, 10);
    const keyHash = await bcrypt.hash(rawKey, 10);

    const apiKey = await prisma.apiKey.create({
      data: {
        userId,
        name,
        keyPrefix,
        keyHash,
      },
    });

    return {
      id: apiKey.id,
      key: rawKey, // Only returned once!
      prefix: keyPrefix,
      name,
    };
  }

  async validateApiKey(key: string) {
    const keyPrefix = key.substring(0, 10);
    
    const apiKeys = await prisma.apiKey.findMany({
      where: { keyPrefix },
      include: {
        user: {
          include: { subscription: true },
        },
      },
    });

    for (const apiKey of apiKeys) {
      const valid = await bcrypt.compare(key, apiKey.keyHash);
      if (valid) {
        // Update last used
        await prisma.apiKey.update({
          where: { id: apiKey.id },
          data: { lastUsedAt: new Date() },
        });
        return { apiKey, user: apiKey.user };
      }
    }

    return null;
  }

  async getUserApiKeys(userId: string) {
    return prisma.apiKey.findMany({
      where: { userId },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        lastUsedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteApiKey(userId: string, keyId: string) {
    const key = await prisma.apiKey.findFirst({
      where: { id: keyId, userId },
    });

    if (!key) {
      throw new Error('API key not found');
    }

    await prisma.apiKey.delete({ where: { id: keyId } });
    return true;
  }

  async getUserById(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { subscription: true },
    });
    return user ? this.sanitizeUser(user) : null;
  }

  private sanitizeUser(user: any) {
    const { passwordHash, ...safe } = user;
    return safe;
  }
}

export const authService = new AuthService();
