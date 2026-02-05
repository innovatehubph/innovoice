import axios from 'axios';
import fs from 'fs';
import path from 'path';

interface LLMConfig {
  provider: 'openai' | 'anthropic' | 'openrouter' | 'custom';
  apiKey: string;
  model: string;
  baseUrl?: string;
}

const configPath = path.join(__dirname, '../../data/llm-config.json');

class LLMService {
  private config: LLMConfig | null = null;

  constructor() {
    this.loadConfig();
  }

  private loadConfig() {
    try {
      if (fs.existsSync(configPath)) {
        this.config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      }
    } catch (error) {
      console.error('Failed to load LLM config:', error);
    }
  }

  saveConfig(config: LLMConfig) {
    this.config = config;
    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  }

  getConfig(): LLMConfig | null {
    return this.config ? { ...this.config, apiKey: '***' } : null;
  }

  isConfigured(): boolean {
    return this.config !== null && this.config.apiKey.length > 0;
  }

  private getBaseUrl(): string {
    if (!this.config) throw new Error('LLM not configured');

    switch (this.config.provider) {
      case 'openai':
        return 'https://api.openai.com/v1';
      case 'anthropic':
        return 'https://api.anthropic.com/v1';
      case 'openrouter':
        return 'https://openrouter.ai/api/v1';
      case 'custom':
        return this.config.baseUrl || 'http://localhost:11434/v1';
      default:
        return 'https://api.openai.com/v1';
    }
  }

  async chat(messages: Array<{ role: string; content: string }>, options: {
    temperature?: number;
    maxTokens?: number;
    systemPrompt?: string;
  } = {}): Promise<string> {
    if (!this.config || !this.config.apiKey) {
      throw new Error('LLM not configured. Please configure an API key in Settings.');
    }

    const { temperature = 0.7, maxTokens = 1000, systemPrompt } = options;

    // Prepare messages with system prompt
    const formattedMessages = systemPrompt
      ? [{ role: 'system', content: systemPrompt }, ...messages]
      : messages;

    try {
      if (this.config.provider === 'anthropic') {
        return await this.chatAnthropic(formattedMessages, temperature, maxTokens);
      } else {
        return await this.chatOpenAI(formattedMessages, temperature, maxTokens);
      }
    } catch (error: any) {
      console.error('LLM Error:', error.response?.data || error.message);
      throw new Error(`LLM request failed: ${error.message}`);
    }
  }

  private async chatOpenAI(
    messages: Array<{ role: string; content: string }>,
    temperature: number,
    maxTokens: number
  ): Promise<string> {
    const response = await axios.post(
      `${this.getBaseUrl()}/chat/completions`,
      {
        model: this.config!.model,
        messages,
        temperature,
        max_tokens: maxTokens,
      },
      {
        headers: {
          'Authorization': `Bearer ${this.config!.apiKey}`,
          'Content-Type': 'application/json',
          ...(this.config!.provider === 'openrouter' && {
            'HTTP-Referer': 'https://voice.innovatehub.site',
            'X-Title': 'InnoVoice',
          }),
        },
      }
    );

    return response.data.choices[0]?.message?.content || '';
  }

  private async chatAnthropic(
    messages: Array<{ role: string; content: string }>,
    temperature: number,
    maxTokens: number
  ): Promise<string> {
    // Extract system message
    const systemMessage = messages.find(m => m.role === 'system');
    const chatMessages = messages.filter(m => m.role !== 'system');

    const response = await axios.post(
      `${this.getBaseUrl()}/messages`,
      {
        model: this.config!.model,
        max_tokens: maxTokens,
        temperature,
        system: systemMessage?.content,
        messages: chatMessages.map(m => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content,
        })),
      },
      {
        headers: {
          'x-api-key': this.config!.apiKey,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
      }
    );

    return response.data.content[0]?.text || '';
  }
}

export const llmService = new LLMService();
