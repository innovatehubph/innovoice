import axios from 'axios';
import fs from 'fs';
import path from 'path';
import FormData from 'form-data';

const ELEVENLABS_API_URL = 'https://api.elevenlabs.io/v1';

interface ElevenLabsConfig {
  apiKey: string;
}

const configPath = path.join(__dirname, '../../data/elevenlabs-config.json');

class ElevenLabsService {
  private config: ElevenLabsConfig | null = null;

  constructor() {
    this.loadConfig();
  }

  private loadConfig() {
    try {
      if (fs.existsSync(configPath)) {
        this.config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      }
    } catch (error) {
      console.error('Failed to load ElevenLabs config:', error);
    }
  }

  saveConfig(apiKey: string) {
    this.config = { apiKey };
    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(this.config, null, 2));
  }

  getConfig(): { configured: boolean; apiKey?: string } {
    return {
      configured: this.isConfigured(),
      apiKey: this.config?.apiKey ? '***' + this.config.apiKey.slice(-4) : undefined,
    };
  }

  isConfigured(): boolean {
    return this.config !== null && this.config.apiKey.length > 0;
  }

  private getHeaders() {
    if (!this.config?.apiKey) {
      throw new Error('ElevenLabs API key not configured');
    }
    return {
      'xi-api-key': this.config.apiKey,
    };
  }

  // Clone voice from audio file
  async cloneVoice(audioBuffer: Buffer, name: string, description?: string): Promise<{
    voiceId: string;
    name: string;
  }> {
    if (!this.isConfigured()) {
      throw new Error('ElevenLabs API key not configured. Go to Settings to add it.');
    }

    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description || `Cloned voice: ${name}`);
    formData.append('files', audioBuffer, {
      filename: 'voice_sample.mp3',
      contentType: 'audio/mpeg',
    });

    try {
      const response = await axios.post(
        `${ELEVENLABS_API_URL}/voices/add`,
        formData,
        {
          headers: {
            ...this.getHeaders(),
            ...formData.getHeaders(),
          },
        }
      );

      return {
        voiceId: response.data.voice_id,
        name: response.data.name,
      };
    } catch (error: any) {
      console.error('ElevenLabs Clone Error:', error.response?.data || error.message);
      const errorMsg = error.response?.data?.detail?.message || error.message;
      throw new Error(`Voice cloning failed: ${errorMsg}`);
    }
  }

  // Get all voices (including cloned)
  async getVoices(): Promise<any[]> {
    if (!this.isConfigured()) {
      return [];
    }

    try {
      const response = await axios.get(`${ELEVENLABS_API_URL}/voices`, {
        headers: this.getHeaders(),
      });

      return response.data.voices || [];
    } catch (error: any) {
      console.error('ElevenLabs Get Voices Error:', error.message);
      return [];
    }
  }

  // Delete a cloned voice
  async deleteVoice(voiceId: string): Promise<boolean> {
    if (!this.isConfigured()) {
      throw new Error('ElevenLabs API key not configured');
    }

    try {
      await axios.delete(`${ELEVENLABS_API_URL}/voices/${voiceId}`, {
        headers: this.getHeaders(),
      });
      return true;
    } catch (error: any) {
      console.error('ElevenLabs Delete Voice Error:', error.message);
      return false;
    }
  }

  // Get user subscription info
  async getSubscription(): Promise<any> {
    if (!this.isConfigured()) {
      return null;
    }

    try {
      const response = await axios.get(`${ELEVENLABS_API_URL}/user/subscription`, {
        headers: this.getHeaders(),
      });
      return response.data;
    } catch (error: any) {
      console.error('ElevenLabs Subscription Error:', error.message);
      return null;
    }
  }

  // Synthesize speech (optional - can use for comparison)
  async synthesize(text: string, voiceId: string): Promise<Buffer> {
    if (!this.isConfigured()) {
      throw new Error('ElevenLabs API key not configured');
    }

    try {
      const response = await axios.post(
        `${ELEVENLABS_API_URL}/text-to-speech/${voiceId}`,
        {
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
          },
        },
        {
          headers: {
            ...this.getHeaders(),
            'Content-Type': 'application/json',
          },
          responseType: 'arraybuffer',
        }
      );

      return Buffer.from(response.data);
    } catch (error: any) {
      console.error('ElevenLabs TTS Error:', error.response?.data || error.message);
      throw new Error(`TTS failed: ${error.message}`);
    }
  }
}

export const elevenLabsService = new ElevenLabsService();
