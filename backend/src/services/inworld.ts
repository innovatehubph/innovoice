import { promisify } from 'util';
import { exec as execCallback } from 'child_process';

const exec = promisify(execCallback);

const MAX_CHUNK_SIZE = 1800; // Inworld CLI max is 2000, leave buffer for safety

class InworldService {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.INWORLD_API_KEY || '';
  }

  private cleanJsonOutput(output: string): string {
    // Remove Inworld CLI warning lines that start with ⚠️ or contain known noise
    const lines = output.split('\n');
    const cleanLines = lines.filter(line => 
      !line.startsWith('⚠️') && 
      !line.includes('Failed to load keychain') &&
      !line.includes('Keychain') &&
      !line.trim().startsWith('Warning:')
    );
    return cleanLines.join('\n').trim();
  }

  private extractAudioContent(output: string): string | null {
    // Method 1: Try to find audioContent in JSON structure
    const jsonMatch = output.match(/"audioContent"\s*:\s*"([A-Za-z0-9+/=]+)"/);
    if (jsonMatch) {
      return jsonMatch[1];
    }

    // Method 2: Try to parse as JSON and extract
    try {
      const parsed = JSON.parse(output);
      if (parsed.audioContent) {
        return parsed.audioContent;
      }
    } catch (e) {
      // Not valid JSON, continue to other methods
    }

    // Method 3: Look for a large base64 block (audio data)
    const base64Match = output.match(/[A-Za-z0-9+/]{1000,}={0,2}/);
    if (base64Match) {
      return base64Match[0];
    }

    return null;
  }

  // Split text into chunks at sentence boundaries
  private splitTextIntoChunks(text: string, maxChunkSize: number = MAX_CHUNK_SIZE): string[] {
    if (text.length <= maxChunkSize) {
      return [text];
    }

    const chunks: string[] = [];
    let remainingText = text;

    while (remainingText.length > 0) {
      if (remainingText.length <= maxChunkSize) {
        chunks.push(remainingText);
        break;
      }

      // Find the best split point (sentence end) within the chunk size
      let splitIndex = maxChunkSize;
      
      // Look for sentence endings: . ! ? followed by space or end
      const searchArea = remainingText.substring(0, maxChunkSize);
      
      // Find last sentence end
      const lastPeriod = searchArea.lastIndexOf('. ');
      const lastExclaim = searchArea.lastIndexOf('! ');
      const lastQuestion = searchArea.lastIndexOf('? ');
      const lastNewline = searchArea.lastIndexOf('\n');
      
      // Get the latest sentence boundary
      const sentenceEnd = Math.max(lastPeriod, lastExclaim, lastQuestion, lastNewline);
      
      if (sentenceEnd > maxChunkSize * 0.3) {
        // Found a good sentence boundary
        splitIndex = sentenceEnd + 1;
      } else {
        // No good sentence boundary, look for comma or space
        const lastComma = searchArea.lastIndexOf(', ');
        const lastSpace = searchArea.lastIndexOf(' ');
        
        if (lastComma > maxChunkSize * 0.5) {
          splitIndex = lastComma + 1;
        } else if (lastSpace > maxChunkSize * 0.5) {
          splitIndex = lastSpace;
        }
        // Otherwise just split at maxChunkSize
      }

      chunks.push(remainingText.substring(0, splitIndex).trim());
      remainingText = remainingText.substring(splitIndex).trim();
    }

    return chunks;
  }

  // Synthesize a single chunk
  private async synthesizeChunk(text: string, options: {
    voice?: string;
    model?: string;
    temperature?: number;
  } = {}): Promise<Buffer> {
    const {
      voice = 'Dennis',
      model = 'inworld-tts-1',
      temperature = 1.1,
    } = options;

    // Escape special characters in text
    const escapedText = text.replace(/"/g, '\\"').replace(/\$/g, '\\$').replace(/`/g, '\\`');
    
    // Use the CLI with JSON output to get base64 audio
    const cmd = `INWORLD_API_KEY="${this.apiKey}" inworld tts synthesize "${escapedText}" --voice "${voice}" --model "${model}" --temperature "${temperature}" --json`;
    
    const { stdout, stderr } = await exec(cmd, { 
      maxBuffer: 50 * 1024 * 1024,
      env: { ...process.env, INWORLD_API_KEY: this.apiKey }
    });
    
    // Clean the output to remove CLI warnings
    const cleanOutput = this.cleanJsonOutput(stdout);
    
    let audioContent: string | null = null;
    
    // Try multiple extraction methods
    try {
      const parsed = JSON.parse(cleanOutput);
      audioContent = parsed.audioContent;
    } catch (parseError) {
      audioContent = this.extractAudioContent(cleanOutput);
      
      if (!audioContent) {
        audioContent = this.extractAudioContent(stdout);
      }
    }
    
    if (!audioContent) {
      console.error('Failed to extract audio. Output preview:', stdout.substring(0, 500));
      throw new Error('Failed to parse TTS response - no audioContent found');
    }

    return Buffer.from(audioContent, 'base64');
  }

  // Text-to-Speech using Inworld CLI with chunking for long text
  async synthesizeSpeech(text: string, options: {
    voice?: string;
    model?: string;
    temperature?: number;
  } = {}): Promise<Buffer> {
    try {
      // Split text into chunks if needed
      const chunks = this.splitTextIntoChunks(text);
      
      console.log(`Synthesizing ${chunks.length} chunk(s), total ${text.length} chars`);
      
      if (chunks.length === 1) {
        // Single chunk, process normally
        return await this.synthesizeChunk(chunks[0], options);
      }

      // Multiple chunks - process in sequence and concatenate
      const audioBuffers: Buffer[] = [];
      
      for (let i = 0; i < chunks.length; i++) {
        console.log(`Processing chunk ${i + 1}/${chunks.length} (${chunks[i].length} chars)`);
        const chunkAudio = await this.synthesizeChunk(chunks[i], options);
        audioBuffers.push(chunkAudio);
      }

      // Concatenate all MP3 buffers
      // MP3 files can be simply concatenated for basic playback
      return Buffer.concat(audioBuffers);
    } catch (error: any) {
      console.error('TTS Error:', error.message);
      throw new Error(`TTS synthesis failed: ${error.message}`);
    }
  }

  // Get available voices
  async getVoices(): Promise<any[]> {
    try {
      const cmd = `INWORLD_API_KEY="${this.apiKey}" inworld tts list-voices --json`;
      const { stdout } = await exec(cmd, {
        env: { ...process.env, INWORLD_API_KEY: this.apiKey }
      });
      
      const cleanOutput = this.cleanJsonOutput(stdout);
      const result = JSON.parse(cleanOutput);
      return result.voices || result || [];
    } catch (error: any) {
      console.error('Get Voices Error:', error.message);
      // Return default voices if API fails
      return [
        { id: 'Dennis', name: 'Dennis', gender: 'male', language: 'en-US' },
        { id: 'Sarah', name: 'Sarah', gender: 'female', language: 'en-US' },
        { id: 'Alex', name: 'Alex', gender: 'male', language: 'en-US' },
        { id: 'Emma', name: 'Emma', gender: 'female', language: 'en-US' },
        { id: 'Lucian', name: 'Lucian', gender: 'male', language: 'en-US' },
        { id: 'Naomi', name: 'Naomi', gender: 'female', language: 'en-US' },
        { id: 'William', name: 'William', gender: 'male', language: 'en-GB' },
        { id: 'Isabella', name: 'Isabella', gender: 'female', language: 'en-GB' },
      ];
    }
  }

  // Clone voice - placeholder (requires Inworld Portal)
  async cloneVoice(audioBuffer: Buffer, name: string): Promise<any> {
    return {
      id: `custom-${Date.now()}`,
      name,
      status: 'pending',
      message: 'Voice cloning requires Inworld Portal. Upload your audio at platform.inworld.ai',
    };
  }

  // Simple LLM-powered chat
  async chat(messages: Array<{ role: string; content: string }>, options: {
    temperature?: number;
    maxTokens?: number;
    systemPrompt?: string;
  } = {}): Promise<string> {
    const lastMessage = messages[messages.length - 1]?.content || '';
    
    // Simple response for demo - integrate with OpenAI/Anthropic for production
    return `I received your message: "${lastMessage}". This is a demo response. For full LLM integration, configure an API endpoint.`;
  }

  // LLM + TTS combined
  async chatWithVoice(messages: Array<{ role: string; content: string }>, options: {
    voice?: string;
    systemPrompt?: string;
  } = {}): Promise<{ text: string; audio: Buffer }> {
    const { voice = 'Dennis', ...llmOptions } = options;

    const text = await this.chat(messages, llmOptions);
    const audio = await this.synthesizeSpeech(text, { voice });

    return { text, audio };
  }

  getAvailableModels(): Array<{ id: string; name: string; provider: string }> {
    return [
      { id: 'inworld-tts-1', name: 'Inworld TTS v1', provider: 'Inworld' },
      { id: 'inworld-tts-1-max', name: 'Inworld TTS v1 Max', provider: 'Inworld' },
    ];
  }
}

export const inworldService = new InworldService();
