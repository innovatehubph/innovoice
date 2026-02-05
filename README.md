# 🎤 InnoVoice - AI Voice Platform

**Powered by Inworld AI** | Built by InnovateHub

InnoVoice is a comprehensive AI voice platform that provides:
- Text-to-Speech with emotional controls
- Voice Chat with AI
- Custom AI Agent builder
- Instant Voice Cloning

## 🚀 Features

### Text-to-Speech
- Multiple voices (Dennis, Sarah, Alex, Emma)
- Audio markups for emotions and effects
- Download generated audio
- Batch processing support

### Voice Chat
- Real-time AI conversations
- Voice responses with TTS
- Multiple voice options
- Conversation history

### AI Agents
- Create custom AI personalities
- Define agent behavior and knowledge
- Voice-enabled responses
- Persistent agent storage

### Voice Cloning
- Instant cloning (5-15 seconds)
- Upload or record audio
- Use cloned voices in TTS

## 📦 Tech Stack

- **Backend:** Node.js, Express, TypeScript
- **Frontend:** React, Vite, Tailwind CSS
- **AI:** Inworld AI (TTS, LLM)
- **Container:** Docker

## 🛠️ Quick Start

### With Docker
```bash
# Start all services
docker compose up -d

# View logs
docker compose logs -f
```

### Manual Setup
```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

## 🌐 Access

| Service | URL | Port |
|---------|-----|------|
| Frontend | http://localhost:3102 | 3102 |
| Backend API | http://localhost:5012 | 5012 |

## 📡 API Endpoints

### TTS
- `POST /api/tts/synthesize` - Generate speech
- `POST /api/tts/batch` - Batch synthesis
- `GET /api/tts/markups` - Audio markup reference

### Voices
- `GET /api/voices` - List voices
- `POST /api/voices/clone` - Clone voice
- `POST /api/voices/preview` - Preview voice

### Chat
- `POST /api/chat` - Text chat
- `POST /api/chat/voice` - Voice chat
- `POST /api/chat/agent` - Create agent
- `POST /api/chat/agent/:id` - Chat with agent
- `GET /api/chat/agents` - List agents

### LLM
- `GET /api/llm/models` - Available models
- `POST /api/llm/generate` - Generate text
- `POST /api/llm/completions` - OpenAI-compatible

## 🔐 Environment Variables

```env
INWORLD_API_KEY=your_base64_api_key
INWORLD_JWT_KEY=your_jwt_key
INWORLD_JWT_SECRET=your_jwt_secret
PORT=5012
```

## 📚 Audio Markups

### Emotions
```
[happy] I'm so excited!
[sad] That's unfortunate.
[angry] This is unacceptable!
```

### Effects
```
[whispering] This is a secret...
[laughing] That's hilarious!
[sigh] This is exhausting.
```

## 📄 License

Proprietary - InnovateHub © 2026

---

Built with 💜 by InnovateHub
