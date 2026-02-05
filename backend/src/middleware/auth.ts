import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth';
import { subscriptionService } from '../services/subscription';

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: string;
        subscription?: any;
      };
      apiKey?: {
        id: string;
        name: string;
      };
    }
  }
}

// JWT Authentication middleware
export async function authenticateJWT(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.substring(7);

  try {
    const payload = authService.verifyToken(token);
    const user = await authService.getUserById(payload.userId);

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      subscription: user.subscription,
    };
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// API Key Authentication middleware
export async function authenticateApiKey(req: Request, res: Response, next: NextFunction) {
  const apiKey = req.headers['x-api-key'] as string;
  
  if (!apiKey) {
    return res.status(401).json({ 
      error: 'API key required', 
      hint: 'Add X-API-Key header with your API key' 
    });
  }

  try {
    const result = await authService.validateApiKey(apiKey);

    if (!result) {
      return res.status(401).json({ error: 'Invalid API key' });
    }

    req.user = {
      id: result.user.id,
      email: result.user.email,
      role: result.user.role,
      subscription: result.user.subscription,
    };
    req.apiKey = {
      id: result.apiKey.id,
      name: result.apiKey.name,
    };
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Authentication failed' });
  }
}

// Combined auth - accepts either JWT or API key
export async function authenticate(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const apiKey = req.headers['x-api-key'] as string;

  // Try JWT first
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authenticateJWT(req, res, next);
  }

  // Then try API key
  if (apiKey) {
    return authenticateApiKey(req, res, next);
  }

  // No auth provided
  return res.status(401).json({ 
    error: 'Authentication required',
    hint: 'Use Bearer token or X-API-Key header',
  });
}

// Optional auth - sets user if authenticated, continues if not
export async function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const apiKey = req.headers['x-api-key'] as string;

  try {
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const payload = authService.verifyToken(token);
      const user = await authService.getUserById(payload.userId);
      if (user) {
        req.user = {
          id: user.id,
          email: user.email,
          role: user.role,
          subscription: user.subscription,
        };
      }
    } else if (apiKey) {
      const result = await authService.validateApiKey(apiKey);
      if (result) {
        req.user = {
          id: result.user.id,
          email: result.user.email,
          role: result.user.role,
          subscription: result.user.subscription,
        };
        req.apiKey = {
          id: result.apiKey.id,
          name: result.apiKey.name,
        };
      }
    }
  } catch (error) {
    // Ignore auth errors for optional auth
  }

  next();
}

// Admin only middleware
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

// Usage limit middleware - checks and tracks usage
export function checkUsageLimit(charsGetter: (req: Request) => number) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const charsNeeded = charsGetter(req);
    const usage = await subscriptionService.checkUsageLimit(req.user.id, charsNeeded);

    if (!usage.allowed) {
      return res.status(429).json({
        error: 'Usage limit exceeded',
        plan: usage.plan,
        limit: usage.limit,
        used: usage.used,
        remaining: usage.remaining,
        upgrade: '/api/plans',
      });
    }

    // Store for later use in request
    (req as any).usageCheck = {
      chars: charsNeeded,
      ...usage,
    };

    next();
  };
}

// Record usage after successful request
export async function recordUsage(
  req: Request,
  chars: number,
  endpoint: string,
  voiceId?: string,
  success: boolean = true
) {
  if (req.user) {
    await subscriptionService.recordUsage(
      req.user.id,
      chars,
      endpoint,
      voiceId,
      req.apiKey?.id,
      success
    );
  }
}
