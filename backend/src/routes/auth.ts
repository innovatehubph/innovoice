import { Router, Request, Response } from 'express';
import { authService } from '../services/auth';
import { subscriptionService } from '../services/subscription';
import { authenticateJWT } from '../middleware/auth';

const router = Router();

// Register
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const result = await authService.register(email, password, name);

    res.status(201).json({
      success: true,
      message: 'Registration successful! Here is your API key - save it securely, it will only be shown once.',
      user: result.user,
      token: result.token,
      apiKey: result.apiKey,
    });
  } catch (error: any) {
    console.error('Register error:', error.message);
    res.status(400).json({ error: error.message });
  }
});

// Login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const result = await authService.login(email, password);

    res.json({
      success: true,
      message: 'Login successful',
      user: result.user,
      token: result.token,
    });
  } catch (error: any) {
    console.error('Login error:', error.message);
    res.status(401).json({ error: error.message });
  }
});

// Get current user profile
router.get('/me', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const user = await authService.getUserById(req.user!.id);
    const subscription = await subscriptionService.getSubscription(req.user!.id);

    res.json({
      user,
      subscription,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get user's API keys
router.get('/api-keys', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const keys = await authService.getUserApiKeys(req.user!.id);
    res.json({ apiKeys: keys });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Create new API key
router.post('/api-keys', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const { name } = req.body;
    const result = await authService.generateApiKey(req.user!.id, name || 'API Key');

    res.status(201).json({
      success: true,
      message: 'API key created! Save it securely - it will only be shown once.',
      apiKey: result,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete API key
router.delete('/api-keys/:keyId', authenticateJWT, async (req: Request, res: Response) => {
  try {
    await authService.deleteApiKey(req.user!.id, req.params.keyId);
    res.json({ success: true, message: 'API key deleted' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get usage stats
router.get('/usage', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const stats = await subscriptionService.getUsageStats(req.user!.id, days);
    const subscription = await subscriptionService.getSubscription(req.user!.id);

    res.json({
      subscription,
      stats,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get transactions
router.get('/transactions', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const transactions = await subscriptionService.getUserTransactions(req.user!.id);
    res.json({ transactions });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
