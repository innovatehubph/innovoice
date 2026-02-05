# InnoVoice API Documentation

**Base URL:** `https://voice.innovatehub.site/api`

## Quick Start

```bash
# Simple TTS request
curl -X POST https://voice.innovatehub.site/api/tts/synthesize \
  -H "Content-Type: application/json" \
  -d '{"text": "Hello world!", "voice": "Dennis"}'
```

---

## Endpoints

### Health Check

```
GET /api/health
```

**Response:**
```json
{
  "status": "ok",
  "service": "InnoVoice API",
  "version": "1.0.0",
  "timestamp": "2026-02-05T18:00:00.000Z"
}
```

---

## Text-to-Speech (TTS)

### Synthesize Speech

```
POST /api/tts/synthesize
```

Convert text to speech audio. **Supports unlimited text length** (auto-chunked).

**Request Body:**
```json
{
  "text": "Your text here (any length)",
  "voice": "Dennis",           // Optional, default: Dennis
  "model": "inworld-tts-1",    // Optional
  "temperature": 1.1           // Optional, 0.0-2.0
}
```

**Response:**
```json
{
  "success": true,
  "text": "Your text here",
  "voice": "Dennis",
  "model": "inworld-tts-1",
  "audio": {
    "filename": "uuid.mp3",
    "url": "/api/audio/uuid.mp3",
    "size": 12345,
    "format": "mp3"
  }
}
```

**Download Audio:**
```
GET /api/audio/{filename}
```

---

### Batch Synthesize

```
POST /api/tts/batch
```

Convert multiple texts to speech in parallel.

**Request Body:**
```json
{
  "texts": ["First sentence.", "Second sentence.", "Third sentence."],
  "voice": "Dennis",
  "model": "inworld-tts-1"
}
```

**Response:**
```json
{
  "success": true,
  "total": 3,
  "successful": 3,
  "failed": 0,
  "results": [
    {
      "index": 0,
      "text": "First sentence.",
      "success": true,
      "audio": {
        "filename": "uuid1.mp3",
        "url": "/api/audio/uuid1.mp3",
        "size": 12345
      }
    }
  ]
}
```

---

### Get Available Voices

```
GET /api/tts/voices
```

**Response:**
```json
{
  "success": true,
  "count": 66,
  "voices": [
    {
      "voiceId": "Dennis",
      "displayName": "Dennis",
      "description": "Middle-aged man with a smooth, calm and friendly voice",
      "languages": ["en"],
      "isCustom": false
    }
  ]
}
```

**Languages Available:** English, Chinese, Dutch, French, German, Italian, Japanese, Korean, Polish, Portuguese, Spanish, Russian, Hindi, Hebrew, Arabic

---

### Get TTS Models

```
GET /api/tts/models
```

**Response:**
```json
{
  "success": true,
  "models": [
    { "id": "inworld-tts-1", "name": "Inworld TTS v1", "provider": "Inworld" },
    { "id": "inworld-tts-1-max", "name": "Inworld TTS v1 Max", "provider": "Inworld" }
  ]
}
```

---

### Audio Markups Reference

```
GET /api/tts/markups
```

Get available emotion and delivery style markups for expressive speech.

**Usage in text:**
```
[happy] I am so excited to meet you!
[whispering] This is a secret...
[clear_throat] Attention please! [sigh] This is important.
```

---

## Voice Management

### Get All Voices (Detailed)

```
GET /api/voices
```

**Response:**
```json
{
  "builtIn": [...],       // Inworld built-in voices
  "custom": [...],        // Your cloned voices
  "elevenlabs": [...],    // ElevenLabs voices (if configured)
  "total": 67
}
```

---

### Preview Voice

```
POST /api/voices/preview
```

Get audio preview of a voice (returns audio stream directly).

**Request Body:**
```json
{
  "voice": "Sarah",
  "text": "Hello, this is Sarah speaking."  // Optional
}
```

**Response:** Audio file (MP3)

---

### Clone Voice (Requires ElevenLabs)

```
POST /api/voices/clone
Content-Type: multipart/form-data
```

**Form Fields:**
- `audio`: Audio file (WAV, MP3, WebM, OGG)
- `name`: Voice name
- `description`: Optional description

**Note:** Requires ElevenLabs API key configured in Settings.

---

### Delete Custom Voice

```
DELETE /api/voices/{voiceId}
```

---

## Chat (LLM + Optional TTS)

> **Note:** Chat endpoints require LLM configuration. Configure via `/api/settings/llm`

### Text Chat

```
POST /api/chat
```

**Request Body (Simple):**
```json
{
  "message": "Hello, how are you?"
}
```

**Request Body (Full):**
```json
{
  "messages": [
    { "role": "system", "content": "You are a helpful assistant." },
    { "role": "user", "content": "Hello!" }
  ],
  "temperature": 0.7,
  "maxTokens": 1000,
  "systemPrompt": "Be concise."
}
```

**Response:**
```json
{
  "success": true,
  "response": "Hello! I'm doing well, thank you for asking."
}
```

---

### Voice Chat (LLM + TTS)

```
POST /api/chat/voice
```

Chat with AI and get voice response.

**Request Body:**
```json
{
  "message": "Tell me a joke",
  "voice": "Dennis",
  "systemPrompt": "Be funny and brief."
}
```

**Response:**
```json
{
  "success": true,
  "text": "Why don't scientists trust atoms? Because they make up everything!",
  "voice": "Dennis",
  "audio": {
    "filename": "uuid.mp3",
    "url": "/api/audio/uuid.mp3",
    "size": 45678
  }
}
```

---

## AI Agents

### Create Agent

```
POST /api/chat/agent
```

Create a custom AI agent with personality.

**Request Body:**
```json
{
  "name": "Tech Support Bot",
  "personality": "You are a friendly tech support assistant.",
  "voice": "Dennis",
  "knowledgeBase": "Optional: company documentation here..."
}
```

**Response:**
```json
{
  "success": true,
  "agent": {
    "id": "uuid",
    "name": "Tech Support Bot",
    "voice": "Dennis"
  }
}
```

---

### Chat with Agent

```
POST /api/chat/agent/{agentId}
```

**Request Body:**
```json
{
  "message": "How do I reset my password?",
  "withVoice": true
}
```

---

### List Agents

```
GET /api/chat/agents
```

---

## Settings

### Configure LLM

```
POST /api/settings/llm
```

**Request Body:**
```json
{
  "provider": "openrouter",
  "apiKey": "sk-or-v1-xxx",
  "model": "openai/gpt-4o-mini",
  "baseUrl": null  // For custom providers
}
```

**Providers:** `openai`, `anthropic`, `openrouter`, `custom`

---

### Get LLM Status

```
GET /api/settings/llm
```

---

### Get Available LLM Models

```
GET /api/settings/llm/models
```

---

### Configure ElevenLabs

```
POST /api/settings/elevenlabs
```

**Request Body:**
```json
{
  "apiKey": "your-elevenlabs-key"
}
```

---

### Get ElevenLabs Status

```
GET /api/settings/elevenlabs
GET /api/settings/elevenlabs/subscription
```

---

## OpenAI-Compatible Endpoint

```
POST /api/llm/completions
```

OpenAI-compatible chat completions endpoint for drop-in compatibility.

**Request Body:**
```json
{
  "messages": [
    { "role": "user", "content": "Hello" }
  ],
  "temperature": 0.7,
  "max_tokens": 1000
}
```

**Response:** OpenAI-compatible format

---

## Example Integrations

### Python

```python
import requests

# TTS
response = requests.post(
    "https://voice.innovatehub.site/api/tts/synthesize",
    json={"text": "Hello world!", "voice": "Dennis"}
)
audio_url = response.json()["audio"]["url"]
audio = requests.get(f"https://voice.innovatehub.site{audio_url}")
with open("output.mp3", "wb") as f:
    f.write(audio.content)
```

### JavaScript/Node.js

```javascript
const response = await fetch('https://voice.innovatehub.site/api/tts/synthesize', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ text: 'Hello world!', voice: 'Dennis' })
});
const data = await response.json();
console.log(data.audio.url);
```

### cURL

```bash
# Synthesize and download
curl -X POST https://voice.innovatehub.site/api/tts/synthesize \
  -H "Content-Type: application/json" \
  -d '{"text": "Hello!", "voice": "Dennis"}' \
  | jq -r '.audio.url' \
  | xargs -I {} curl -o output.mp3 https://voice.innovatehub.site{}
```

---

## Voice IDs (Quick Reference)

### English Voices
| ID | Name | Type |
|----|------|------|
| Dennis | Dennis | Male, calm, friendly |
| Sarah | Sarah | Female, curious |
| Alex | Alex | Male, energetic |
| Emma | Emma | Female |
| Hades | Hades | Male, commanding |
| Luna | Luna | Female, calm (meditations) |
| Blake | Blake | Male, intimate (audiobooks) |
| default-n_agffy2oln9ekv2piz0za__madamlyn | MadamLyn | Cloned voice |

### Other Languages
| ID | Language |
|----|----------|
| Yichen, Xiaoyin | Chinese |
| Erik, Katrien | Dutch |
| Alain, Hélène | French |
| Johanna, Josef | German |
| Asuka, Satoshi | Japanese |
| Hyunwoo, Minji | Korean |
| Diego, Lupita | Spanish |

---

## Rate Limits & Pricing

- **Inworld TTS:** ~$0.005 per 1,000 characters
- **No rate limits** on self-hosted API
- **Max text per request:** Unlimited (auto-chunked at 1800 chars)

---

## Support

- **Dashboard:** https://voice.innovatehub.site
- **Developer:** InnovateHub Philippines
