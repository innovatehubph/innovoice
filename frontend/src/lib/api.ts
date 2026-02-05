import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5012/api';

// Base URL without /api suffix for audio files
export const getBaseUrl = () => {
  const url = API_URL.replace(/\/api\/?$/, '');
  return url;
};

// Get full audio URL from API response path
export const getAudioUrl = (path: string) => {
  // If path already has full URL, return as-is
  if (path.startsWith('http')) return path;
  // Otherwise prepend base URL
  return `${getBaseUrl()}${path}`;
};

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// TTS API
export const ttsApi = {
  synthesize: (text: string, voice?: string, model?: string) =>
    api.post('/tts/synthesize', { text, voice, model }),
  
  batch: (texts: string[], voice?: string) =>
    api.post('/tts/batch', { texts, voice }),
  
  getMarkups: () => api.get('/tts/markups'),
};

// Voice API
export const voicesApi = {
  list: () => api.get('/voices'),
  
  clone: (formData: FormData) =>
    api.post('/voices/clone', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  
  preview: (voice: string, text?: string) =>
    api.post('/voices/preview', { voice, text }, { responseType: 'blob' }),
  
  delete: (id: string) => api.delete(`/voices/${id}`),
};

// Chat API
export const chatApi = {
  send: (messages: Array<{ role: string; content: string }>, options?: any) =>
    api.post('/chat', { messages, ...options }),
  
  sendWithVoice: (messages: Array<{ role: string; content: string }>, options?: any) =>
    api.post('/chat/voice', { messages, returnAudioUrl: true, ...options }),
  
  createAgent: (data: any) => api.post('/chat/agent', data),
  
  chatWithAgent: (agentId: string, message: string, withVoice?: boolean) =>
    api.post(`/chat/agent/${agentId}`, { message, withVoice }),
  
  listAgents: () => api.get('/chat/agents'),
};

// LLM API
export const llmApi = {
  models: () => api.get('/llm/models'),
  
  generate: (prompt: string, options?: any) =>
    api.post('/llm/generate', { prompt, ...options }),
  
  completions: (messages: any[], options?: any) =>
    api.post('/llm/completions', { messages, ...options }),
};

// Health check
export const healthCheck = () => api.get('/health');
