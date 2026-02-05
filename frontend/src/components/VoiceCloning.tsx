import { useState, useRef, useEffect } from 'react';
import { Upload, Mic, Loader2, Wand2, CheckCircle, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { voicesApi } from '../lib/api';

interface CustomVoice {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
}

export default function VoiceCloning() {
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [customVoices, setCustomVoices] = useState<CustomVoice[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    loadCustomVoices();
  }, []);

  const loadCustomVoices = async () => {
    try {
      const { data } = await voicesApi.list();
      setCustomVoices(data.custom || []);
    } catch (error) {
      console.error('Failed to load voices:', error);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.size > 50 * 1024 * 1024) {
        toast.error('File too large. Maximum 50MB allowed.');
        return;
      }
      setFile(selectedFile);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      chunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        chunksRef.current.push(e.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const recordedFile = new File([blob], 'recorded-voice.webm', { type: 'audio/webm' });
        setFile(recordedFile);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setRecording(true);
      toast.success('Recording started... Speak for 5-15 seconds');

      setTimeout(() => {
        if (mediaRecorderRef.current?.state === 'recording') {
          stopRecording();
        }
      }, 15000);
    } catch (error) {
      toast.error('Could not access microphone');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
      setRecording(false);
      toast.success('Recording saved!');
    }
  };

  const handleClone = async () => {
    if (!file || !name.trim()) {
      toast.error('Please provide audio and a name');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('audio', file);
      formData.append('name', name);
      formData.append('description', description);

      await voicesApi.clone(formData);
      toast.success('Voice profile saved! Complete cloning on Inworld Portal.');
      setFile(null);
      setName('');
      setDescription('');
      loadCustomVoices();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save voice profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Voice Cloning</h2>
        <p className="text-gray-400">Create a custom voice from just 5-15 seconds of audio</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Upload Section */}
        <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
          <h3 className="font-medium mb-4 flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-primary-400" />
            Instant Voice Cloning
          </h3>

          <div className="space-y-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-gray-600 rounded-xl p-8 text-center cursor-pointer hover:border-primary-500 transition-colors"
            >
              {file ? (
                <div>
                  <div className="h-12 w-12 rounded-full bg-primary-500/20 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="h-6 w-6 text-primary-400" />
                  </div>
                  <p className="font-medium">{file.name}</p>
                  <p className="text-sm text-gray-500 mt-1">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              ) : (
                <>
                  <Upload className="h-10 w-10 mx-auto mb-3 text-gray-500" />
                  <p className="text-gray-400">Click to upload audio file</p>
                  <p className="text-sm text-gray-500 mt-1">WAV, MP3, WebM (5-15 seconds)</p>
                </>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={handleFileSelect}
              className="hidden"
            />

            <div className="text-center text-gray-500">or</div>

            <button
              onClick={recording ? stopRecording : startRecording}
              className={`w-full flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-colors ${
                recording
                  ? 'bg-red-600 hover:bg-red-700 animate-pulse'
                  : 'bg-gray-700 hover:bg-gray-600'
              }`}
            >
              <Mic className="h-5 w-5" />
              {recording ? 'Stop Recording' : 'Record Voice Sample'}
            </button>

            <div>
              <label className="block text-sm font-medium mb-1">Voice Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2"
                placeholder="My Custom Voice"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Description (optional)</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2"
                placeholder="Voice characteristics..."
              />
            </div>

            <button
              onClick={handleClone}
              disabled={loading || !file || !name.trim()}
              className="w-full flex items-center justify-center gap-2 py-3 bg-primary-600 hover:bg-primary-700 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Wand2 className="h-5 w-5" />
                  Save Voice Profile
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          {/* Important Note */}
          <div className="bg-gradient-to-br from-primary-500/20 to-purple-500/20 rounded-xl p-6 border border-primary-500/30">
            <h3 className="font-medium mb-2">🎙️ How Voice Cloning Works</h3>
            <ol className="text-sm text-gray-300 space-y-2">
              <li>1️⃣ Record or upload 5-15 seconds of clear audio</li>
              <li>2️⃣ Save your voice profile here</li>
              <li>3️⃣ Complete the cloning process on Inworld Portal</li>
              <li>4️⃣ Use your cloned voice in TTS!</li>
            </ol>
            <a
              href="https://platform.inworld.ai"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-primary-600 hover:bg-primary-700 rounded-lg text-sm font-medium transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              Open Inworld Portal
            </a>
          </div>

          {/* Saved Voices */}
          {customVoices.length > 0 && (
            <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
              <h3 className="font-medium mb-4">Your Voice Profiles</h3>
              <div className="space-y-2">
                {customVoices.map((voice) => (
                  <div
                    key={voice.id}
                    className="p-3 bg-gray-900 rounded-lg border border-gray-700"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">{voice.name}</div>
                        <div className="text-xs text-gray-500">
                          {voice.description || 'No description'}
                        </div>
                      </div>
                      <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded">
                        Pending
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tips */}
          <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
            <h3 className="font-medium mb-4">Tips for Best Results</h3>
            <ul className="space-y-3 text-sm text-gray-400">
              <li className="flex items-start gap-2">
                <span className="text-primary-400">•</span>
                Use a quiet environment with minimal background noise
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary-400">•</span>
                Speak clearly and naturally at a consistent pace
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary-400">•</span>
                Record 5-15 seconds of continuous speech
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary-400">•</span>
                Avoid music, echoes, or multiple speakers
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary-400">•</span>
                Use a good quality microphone if possible
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
