import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import rateLimit from 'express-rate-limit';
import { inworldService } from '../services/inworld';
import { optionalAuth, recordUsage } from '../middleware/auth';
import { subscriptionService } from '../services/subscription';

const router = Router();

// Rate limiter for anonymous users
const anonLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // 5 requests per minute for anonymous
  message: { 
    error: 'Rate limit exceeded. Sign up for higher limits.',
    signup: '/api/auth/register',
  },
  skip: (req) => !!req.user, // Skip for authenticated users
});

// Get available voices (public)
router.get('/voices', async (req: Request, res: Response) => {
  try {
    const voices = await inworldService.getVoices();
    res.json({
      success: true,
      count: voices.length,
      voices,
    });
  } catch (error: any) {
    console.error('Get Voices Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get available TTS models (public)
router.get('/models', (req: Request, res: Response) => {
  const models = inworldService.getAvailableModels();
  res.json({
    success: true,
    models,
  });
});

// Synthesize speech (with optional auth & usage tracking)
router.post('/synthesize', optionalAuth, anonLimiter, async (req: Request, res: Response) => {
  try {
    const { text, voice, model, temperature } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const charCount = text.length;

    // Check usage limit for authenticated users
    if (req.user) {
      const usage = await subscriptionService.checkUsageLimit(req.user.id, charCount);
      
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
    } else {
      // Anonymous users: limit text length
      if (charCount > 500) {
        return res.status(400).json({
          error: 'Text too long for anonymous users (max 500 chars)',
          charCount,
          hint: 'Sign up for unlimited text length',
          signup: '/api/auth/register',
        });
      }
    }

    const audioBuffer = await inworldService.synthesizeSpeech(text, {
      voice,
      model,
      temperature,
    });

    // Save to file
    const filename = `${uuidv4()}.mp3`;
    const filepath = path.join(__dirname, '../../data/audio', filename);
    fs.writeFileSync(filepath, audioBuffer);

    // Record usage for authenticated users
    if (req.user) {
      await recordUsage(req, charCount, '/tts/synthesize', voice, true);
    }

    res.json({
      success: true,
      text,
      voice: voice || 'Dennis',
      model: model || 'inworld-tts-1',
      chars: charCount,
      audio: {
        filename,
        url: `/api/audio/${filename}`,
        size: audioBuffer.length,
        format: 'mp3',
      },
    });
  } catch (error: any) {
    console.error('TTS Error:', error);
    
    // Record failed usage
    if (req.user) {
      await recordUsage(req, 0, '/tts/synthesize', req.body.voice, false);
    }
    
    res.status(500).json({ error: error.message });
  }
});

// Batch synthesize (authenticated users only)
router.post('/batch', optionalAuth, async (req: Request, res: Response) => {
  try {
    const { texts, voice, model } = req.body;

    if (!texts || !Array.isArray(texts)) {
      return res.status(400).json({ error: 'Texts array is required' });
    }

    // Require auth for batch
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required for batch processing',
        hint: 'Sign up and use your API key',
        signup: '/api/auth/register',
      });
    }

    // Check total chars
    const totalChars = texts.reduce((sum, t) => sum + t.length, 0);
    const usage = await subscriptionService.checkUsageLimit(req.user.id, totalChars);

    if (!usage.allowed) {
      return res.status(429).json({
        error: 'Usage limit exceeded',
        totalChars,
        plan: usage.plan,
        remaining: usage.remaining,
        upgrade: '/api/plans',
      });
    }

    const results = await Promise.all(
      texts.map(async (text: string, index: number) => {
        try {
          const audioBuffer = await inworldService.synthesizeSpeech(text, {
            voice,
            model,
          });

          const filename = `${uuidv4()}.mp3`;
          const filepath = path.join(__dirname, '../../data/audio', filename);
          fs.writeFileSync(filepath, audioBuffer);

          return {
            index,
            text,
            success: true,
            chars: text.length,
            audio: {
              filename,
              url: `/api/audio/${filename}`,
              size: audioBuffer.length,
            },
          };
        } catch (err: any) {
          return {
            index,
            text,
            success: false,
            chars: text.length,
            error: err.message,
          };
        }
      })
    );

    // Record usage
    const successfulChars = results
      .filter(r => r.success)
      .reduce((sum, r) => sum + r.chars, 0);
    
    await recordUsage(req, successfulChars, '/tts/batch', voice, true);

    res.json({
      success: true,
      total: texts.length,
      totalChars,
      successful: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results,
    });
  } catch (error: any) {
    console.error('Batch TTS Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Audio markups reference (public)
router.get('/markups', (req: Request, res: Response) => {
  res.json({
    emotions: ['happy', 'sad', 'angry', 'surprised', 'fearful', 'disgusted'],
    deliveryStyles: ['laughing', 'whispering'],
    nonVerbal: ['breathe', 'clear_throat', 'cough', 'laugh', 'sigh', 'yawn'],
    examples: {
      emotion: '[happy] I am so excited to meet you!',
      deliveryStyle: '[whispering] This is a secret...',
      nonVerbal: '[clear_throat] Attention please! [sigh] This is important.',
    },
  });
});

export default router;
