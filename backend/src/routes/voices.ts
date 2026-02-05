import { Router, Request, Response } from 'express';
import { UploadedFile } from 'express-fileupload';
import path from 'path';
import fs from 'fs';
import { inworldService } from '../services/inworld';
import { elevenLabsService } from '../services/elevenlabs';

const router = Router();

// Store for custom voices
const customVoicesFile = path.join(__dirname, '../../data/voices/custom-voices.json');

const loadCustomVoices = (): any[] => {
  try {
    if (fs.existsSync(customVoicesFile)) {
      return JSON.parse(fs.readFileSync(customVoicesFile, 'utf-8'));
    }
  } catch (e) {
    console.error('Error loading custom voices:', e);
  }
  return [];
};

const saveCustomVoices = (voices: any[]) => {
  fs.mkdirSync(path.dirname(customVoicesFile), { recursive: true });
  fs.writeFileSync(customVoicesFile, JSON.stringify(voices, null, 2));
};

// Get all available voices
router.get('/', async (req: Request, res: Response) => {
  try {
    const builtInVoices = await inworldService.getVoices();
    const customVoices = loadCustomVoices();
    
    // Get ElevenLabs cloned voices if configured
    let elevenLabsVoices: any[] = [];
    if (elevenLabsService.isConfigured()) {
      const elVoices = await elevenLabsService.getVoices();
      elevenLabsVoices = elVoices
        .filter((v: any) => v.category === 'cloned')
        .map((v: any) => ({
          id: v.voice_id,
          name: v.name,
          description: v.description || 'ElevenLabs cloned voice',
          provider: 'elevenlabs',
          category: 'cloned',
        }));
    }

    res.json({
      builtIn: builtInVoices,
      custom: customVoices,
      elevenlabs: elevenLabsVoices,
      total: builtInVoices.length + customVoices.length + elevenLabsVoices.length,
    });
  } catch (error: any) {
    console.error('Get Voices Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Clone voice using ElevenLabs
router.post('/clone', async (req: Request, res: Response) => {
  try {
    if (!req.files || !req.files.audio) {
      return res.status(400).json({ error: 'Audio file is required' });
    }

    const { name, description } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Voice name is required' });
    }

    // Check if ElevenLabs is configured
    if (!elevenLabsService.isConfigured()) {
      // Save locally as pending
      const customVoices = loadCustomVoices();
      const newVoice = {
        id: `pending-${Date.now()}`,
        name,
        description: description || '',
        status: 'pending',
        provider: 'none',
        message: 'Configure ElevenLabs API key in Settings to enable voice cloning',
        createdAt: new Date().toISOString(),
      };
      customVoices.push(newVoice);
      saveCustomVoices(customVoices);

      return res.status(200).json({
        success: false,
        needsConfig: true,
        message: 'Voice saved locally. Configure ElevenLabs API key in Settings to clone.',
        voice: newVoice,
      });
    }

    const audioFile = req.files.audio as UploadedFile;
    
    // Validate audio file
    const allowedTypes = ['audio/wav', 'audio/mp3', 'audio/mpeg', 'audio/webm', 'audio/ogg', 'audio/x-wav'];
    if (!allowedTypes.includes(audioFile.mimetype)) {
      return res.status(400).json({ 
        error: 'Invalid audio format. Supported: WAV, MP3, WebM, OGG' 
      });
    }

    // Read audio buffer
    const audioBuffer = fs.readFileSync(audioFile.tempFilePath);

    // Clone via ElevenLabs
    const clonedVoice = await elevenLabsService.cloneVoice(audioBuffer, name, description);

    // Save to custom voices list
    const customVoices = loadCustomVoices();
    const newVoice = {
      id: clonedVoice.voiceId,
      name: clonedVoice.name,
      description: description || '',
      status: 'active',
      provider: 'elevenlabs',
      createdAt: new Date().toISOString(),
    };
    customVoices.push(newVoice);
    saveCustomVoices(customVoices);

    // Cleanup temp file
    fs.unlinkSync(audioFile.tempFilePath);

    res.status(201).json({
      success: true,
      message: 'Voice cloned successfully via ElevenLabs!',
      voice: newVoice,
    });
  } catch (error: any) {
    console.error('Clone Voice Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete custom voice
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const customVoices = loadCustomVoices();
    const voiceIndex = customVoices.findIndex(v => v.id === id);

    if (voiceIndex === -1) {
      return res.status(404).json({ error: 'Voice not found' });
    }

    const voice = customVoices[voiceIndex];

    // Delete from ElevenLabs if it's a cloned voice
    if (voice.provider === 'elevenlabs' && elevenLabsService.isConfigured()) {
      await elevenLabsService.deleteVoice(id);
    }

    // Remove from local list
    customVoices.splice(voiceIndex, 1);
    saveCustomVoices(customVoices);

    res.json({
      success: true,
      message: 'Voice deleted successfully',
    });
  } catch (error: any) {
    console.error('Delete Voice Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Preview voice
router.post('/preview', async (req: Request, res: Response) => {
  try {
    const { voice, text } = req.body;
    const previewText = text || 'Hello! This is a preview of my voice. How do I sound?';

    const audioBuffer = await inworldService.synthesizeSpeech(previewText, {
      voice: voice || 'Dennis',
    });

    res.setHeader('Content-Type', 'audio/mpeg');
    res.send(audioBuffer);
  } catch (error: any) {
    console.error('Preview Voice Error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
