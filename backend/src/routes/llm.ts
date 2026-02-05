import { Router, Request, Response } from 'express';
import { inworldService } from '../services/inworld';

const router = Router();

// Get available models
router.get('/models', (req: Request, res: Response) => {
  const models = inworldService.getAvailableModels();
  res.json({ models });
});

// Completion endpoint (OpenAI compatible)
router.post('/completions', async (req: Request, res: Response) => {
  try {
    const { 
      messages, 
      temperature, 
      max_tokens,
    } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    // Extract system prompt if present
    const systemMessage = messages.find((m: any) => m.role === 'system');
    const userMessages = messages.filter((m: any) => m.role !== 'system');

    const response = await inworldService.chat(userMessages, {
      temperature: temperature || 0.7,
      maxTokens: max_tokens || 1000,
      systemPrompt: systemMessage?.content,
    });

    // Return in OpenAI-compatible format
    res.json({
      id: `chatcmpl-${Date.now()}`,
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      choices: [
        {
          index: 0,
          message: {
            role: 'assistant',
            content: response,
          },
          finish_reason: 'stop',
        },
      ],
      usage: {
        prompt_tokens: -1,
        completion_tokens: -1,
        total_tokens: -1,
      },
    });
  } catch (error: any) {
    console.error('LLM Completions Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Simple generate endpoint
router.post('/generate', async (req: Request, res: Response) => {
  try {
    const { prompt, temperature, maxTokens, systemPrompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const messages = [{ role: 'user', content: prompt }];
    const response = await inworldService.chat(messages, {
      temperature,
      maxTokens,
      systemPrompt,
    });

    res.json({
      success: true,
      prompt,
      response,
    });
  } catch (error: any) {
    console.error('LLM Generate Error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
