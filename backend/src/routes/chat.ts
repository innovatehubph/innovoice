import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { inworldService } from '../services/inworld';
import { llmService } from '../services/llm';

const router = Router();

// Simple chat endpoint (LLM only)
// Accepts either: { message: "string" } or { messages: [{role, content}] }
router.post('/', async (req: Request, res: Response) => {
  try {
    const { message, messages, temperature, maxTokens, systemPrompt } = req.body;

    // Support both simple message string and messages array
    let chatMessages: Array<{ role: string; content: string }>;
    
    if (message && typeof message === 'string') {
      chatMessages = [{ role: 'user', content: message }];
    } else if (messages && Array.isArray(messages)) {
      chatMessages = messages;
    } else {
      return res.status(400).json({ 
        error: 'Either "message" (string) or "messages" (array) is required',
        example: {
          simple: { message: "Hello, how are you?" },
          full: { messages: [{ role: "user", content: "Hello" }] }
        }
      });
    }

    if (!llmService.isConfigured()) {
      return res.status(400).json({ 
        error: 'LLM not configured. Please configure an API key in Settings.',
        needsConfig: true,
        configEndpoint: '/api/settings/llm'
      });
    }

    const response = await llmService.chat(chatMessages, {
      temperature,
      maxTokens,
      systemPrompt,
    });

    res.json({
      success: true,
      response,
    });
  } catch (error: any) {
    console.error('Chat Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Voice chat endpoint (LLM + TTS)
// Accepts either: { message: "string" } or { messages: [{role, content}] }
router.post('/voice', async (req: Request, res: Response) => {
  try {
    const { message, messages, voice, systemPrompt, returnAudioUrl } = req.body;

    // Support both simple message string and messages array
    let chatMessages: Array<{ role: string; content: string }>;
    
    if (message && typeof message === 'string') {
      chatMessages = [{ role: 'user', content: message }];
    } else if (messages && Array.isArray(messages)) {
      chatMessages = messages;
    } else {
      return res.status(400).json({ 
        error: 'Either "message" (string) or "messages" (array) is required',
        example: {
          simple: { message: "Tell me a joke", voice: "Dennis" },
          full: { messages: [{ role: "user", content: "Tell me a joke" }], voice: "Dennis" }
        }
      });
    }

    if (!llmService.isConfigured()) {
      return res.status(400).json({ 
        error: 'LLM not configured. Please configure an API key in Settings.',
        needsConfig: true,
        configEndpoint: '/api/settings/llm'
      });
    }

    // Get LLM response
    const text = await llmService.chat(chatMessages, {
      systemPrompt: systemPrompt || 'You are a helpful, friendly AI assistant. Keep responses concise and natural for voice output. Limit responses to 2-3 sentences.',
    });

    // Convert to speech
    const audio = await inworldService.synthesizeSpeech(text, { voice: voice || 'Dennis' });

    if (returnAudioUrl !== false) {
      // Default: return URL (better for external integrations)
      const filename = `${uuidv4()}.mp3`;
      const filepath = path.join(__dirname, '../../data/audio', filename);
      fs.writeFileSync(filepath, audio);

      res.json({
        success: true,
        text,
        voice: voice || 'Dennis',
        audio: {
          filename,
          url: `/api/audio/${filename}`,
          size: audio.length,
        },
      });
    } else {
      // Return base64 if explicitly requested
      res.json({
        success: true,
        text,
        voice: voice || 'Dennis',
        audio: audio.toString('base64'),
        audioFormat: 'mp3',
      });
    }
  } catch (error: any) {
    console.error('Voice Chat Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create AI agent with personality
router.post('/agent', async (req: Request, res: Response) => {
  try {
    const { 
      name, 
      personality, 
      voice,
      knowledgeBase,
    } = req.body;

    if (!name || !personality) {
      return res.status(400).json({ 
        error: 'Agent name and personality are required' 
      });
    }

    const systemPrompt = `You are ${name}. ${personality}
${knowledgeBase ? `\nYour knowledge base:\n${knowledgeBase}` : ''}

Stay in character at all times. Be helpful, engaging, and natural. Keep responses concise for voice output.`;

    const agentsDir = path.join(__dirname, '../../data/agents');
    fs.mkdirSync(agentsDir, { recursive: true });

    const agentId = uuidv4();
    const agentConfig = {
      id: agentId,
      name,
      personality,
      voice: voice || 'Dennis',
      systemPrompt,
      knowledgeBase,
      createdAt: new Date().toISOString(),
    };

    fs.writeFileSync(
      path.join(agentsDir, `${agentId}.json`),
      JSON.stringify(agentConfig, null, 2)
    );

    res.status(201).json({
      success: true,
      message: 'Agent created successfully',
      agent: {
        id: agentId,
        name,
        voice: agentConfig.voice,
      },
    });
  } catch (error: any) {
    console.error('Create Agent Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Chat with agent
router.post('/agent/:agentId', async (req: Request, res: Response) => {
  try {
    const { agentId } = req.params;
    const { message, withVoice } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (!llmService.isConfigured()) {
      return res.status(400).json({ 
        error: 'LLM not configured. Please configure an API key in Settings.',
        needsConfig: true,
      });
    }

    const agentPath = path.join(__dirname, '../../data/agents', `${agentId}.json`);
    if (!fs.existsSync(agentPath)) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    const agent = JSON.parse(fs.readFileSync(agentPath, 'utf-8'));
    const messages = [{ role: 'user', content: message }];

    const response = await llmService.chat(messages, {
      systemPrompt: agent.systemPrompt,
    });

    if (withVoice) {
      const audio = await inworldService.synthesizeSpeech(response, { voice: agent.voice });

      const filename = `${uuidv4()}.mp3`;
      const filepath = path.join(__dirname, '../../data/audio', filename);
      fs.writeFileSync(filepath, audio);

      res.json({
        success: true,
        agent: agent.name,
        response,
        audio: {
          url: `/api/audio/${filename}`,
        },
      });
    } else {
      res.json({
        success: true,
        agent: agent.name,
        response,
      });
    }
  } catch (error: any) {
    console.error('Agent Chat Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// List agents
router.get('/agents', (req: Request, res: Response) => {
  try {
    const agentsDir = path.join(__dirname, '../../data/agents');
    fs.mkdirSync(agentsDir, { recursive: true });

    const files = fs.readdirSync(agentsDir).filter(f => f.endsWith('.json'));
    const agents = files.map(f => {
      const agent = JSON.parse(fs.readFileSync(path.join(agentsDir, f), 'utf-8'));
      return {
        id: agent.id,
        name: agent.name,
        voice: agent.voice,
        createdAt: agent.createdAt,
      };
    });

    res.json({ agents });
  } catch (error: any) {
    console.error('List Agents Error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
