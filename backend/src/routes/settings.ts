import { Router, Request, Response } from 'express';
import { llmService } from '../services/llm';
import { elevenLabsService } from '../services/elevenlabs';

const router = Router();

// Get current LLM config (without exposing API key)
router.get('/llm', (req: Request, res: Response) => {
  const config = llmService.getConfig();
  res.json({
    configured: llmService.isConfigured(),
    config,
  });
});

// Save LLM config
router.post('/llm', async (req: Request, res: Response) => {
  try {
    const { provider, apiKey, model, baseUrl } = req.body;

    if (!provider || !apiKey || !model) {
      return res.status(400).json({ 
        error: 'Provider, API key, and model are required' 
      });
    }

    llmService.saveConfig({
      provider,
      apiKey,
      model,
      baseUrl,
    });

    // Test the configuration
    try {
      await llmService.chat([{ role: 'user', content: 'Say "ok"' }], {
        maxTokens: 10,
      });
    } catch (testError: any) {
      return res.status(400).json({
        error: `Configuration test failed: ${testError.message}`,
      });
    }

    res.json({
      success: true,
      message: 'LLM configuration saved and tested successfully',
    });
  } catch (error: any) {
    console.error('Save LLM Config Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get available models for each provider
router.get('/llm/models', (req: Request, res: Response) => {
  res.json({
    providers: [
      {
        id: 'openai',
        name: 'OpenAI',
        models: [
          { id: 'gpt-4o', name: 'GPT-4o' },
          { id: 'gpt-4o-mini', name: 'GPT-4o Mini' },
          { id: 'gpt-4-turbo', name: 'GPT-4 Turbo' },
          { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' },
        ],
      },
      {
        id: 'anthropic',
        name: 'Anthropic',
        models: [
          { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4' },
          { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet' },
          { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku' },
        ],
      },
      {
        id: 'openrouter',
        name: 'OpenRouter',
        models: [
          { id: 'openai/gpt-4o', name: 'GPT-4o (via OpenRouter)' },
          { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet (via OpenRouter)' },
          { id: 'google/gemini-pro-1.5', name: 'Gemini Pro 1.5' },
          { id: 'meta-llama/llama-3.1-70b-instruct', name: 'Llama 3.1 70B' },
          { id: 'deepseek/deepseek-chat', name: 'DeepSeek Chat' },
        ],
      },
      {
        id: 'custom',
        name: 'Custom / Local',
        models: [
          { id: 'llama3', name: 'Llama 3 (Ollama)' },
          { id: 'mixtral', name: 'Mixtral (Ollama)' },
          { id: 'custom', name: 'Custom Model' },
        ],
      },
    ],
  });
});

// ==================== ElevenLabs Settings ====================

// Get ElevenLabs config
router.get('/elevenlabs', (req: Request, res: Response) => {
  const config = elevenLabsService.getConfig();
  res.json(config);
});

// Save ElevenLabs config
router.post('/elevenlabs', async (req: Request, res: Response) => {
  try {
    const { apiKey } = req.body;

    if (!apiKey) {
      return res.status(400).json({ error: 'API key is required' });
    }

    elevenLabsService.saveConfig(apiKey);

    // Test the configuration
    const subscription = await elevenLabsService.getSubscription();
    if (!subscription) {
      return res.status(400).json({
        error: 'Invalid API key or failed to connect to ElevenLabs',
      });
    }

    res.json({
      success: true,
      message: 'ElevenLabs configured successfully',
      subscription: {
        tier: subscription.tier,
        characterCount: subscription.character_count,
        characterLimit: subscription.character_limit,
        canCloneVoices: subscription.can_extend_voice_library,
      },
    });
  } catch (error: any) {
    console.error('Save ElevenLabs Config Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get ElevenLabs subscription info
router.get('/elevenlabs/subscription', async (req: Request, res: Response) => {
  try {
    const subscription = await elevenLabsService.getSubscription();
    res.json({ subscription });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
