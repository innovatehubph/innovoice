import { useState, useRef } from 'react';
import { Play, Download, Volume2, Loader2, Star, ChevronDown, ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { ttsApi, getAudioUrl } from '../lib/api';

interface Voice {
  voiceId?: string;
  id?: string;
  displayName?: string;
  name?: string;
  description?: string;
  language?: string;
  isCloned?: boolean;
}

// Cloned voices from Inworld Portal (add more as needed)
const clonedVoices: Voice[] = [
  {
    id: 'default-n_agffy2oln9ekv2piz0za__madamlyn',
    name: 'MadamLyn',
    description: 'Boses ni Madam - Custom cloned voice',
    language: 'EN',
    isCloned: true,
  },
];

const defaultVoices: Voice[] = [
  { id: 'Dennis', name: 'Dennis', description: 'Smooth, calm and friendly voice', language: 'EN' },
  { id: 'Sarah', name: 'Sarah', description: 'Fast-talking, curious tone', language: 'EN' },
  { id: 'Alex', name: 'Alex', description: 'Energetic and expressive', language: 'EN' },
  { id: 'Luna', name: 'Luna', description: 'Calm, relaxing voice', language: 'EN' },
  { id: 'Blake', name: 'Blake', description: 'Rich, intimate male voice', language: 'EN' },
  { id: 'Hana', name: 'Hana', description: 'Bright, expressive young voice', language: 'EN' },
  { id: 'Carter', name: 'Carter', description: 'Energetic radio announcer style', language: 'EN' },
  { id: 'Elizabeth', name: 'Elizabeth', description: 'Professional, perfect for narrations', language: 'EN' },
  { id: 'Clive', name: 'Clive', description: 'British-accented, calm and cordial', language: 'EN' },
  { id: 'Olivia', name: 'Olivia', description: 'Young British, upbeat and friendly', language: 'EN' },
  { id: 'Priya', name: 'Priya', description: 'Even-toned with Indian accent', language: 'EN' },
  { id: 'Dominus', name: 'Dominus', description: 'Robotic, deep menacing villain', language: 'EN' },
  // Other languages
  { id: 'Diego', name: 'Diego', description: 'Soothing Spanish male', language: 'ES' },
  { id: 'Lupita', name: 'Lupita', description: 'Vibrant Spanish female', language: 'ES' },
  { id: 'Alain', name: 'Alain', description: 'Deep, smooth French male', language: 'FR' },
  { id: 'Hélène', name: 'Hélène', description: 'Graceful French female', language: 'FR' },
  { id: 'Johanna', name: 'Johanna', description: 'Calm German female', language: 'DE' },
  { id: 'Asuka', name: 'Asuka', description: 'Friendly Japanese female', language: 'JA' },
  { id: 'Satoshi', name: 'Satoshi', description: 'Dramatic Japanese male', language: 'JA' },
  { id: 'Minji', name: 'Minji', description: 'Energetic Korean female', language: 'KO' },
  { id: 'Jing', name: 'Jing', description: 'Energetic Chinese female', language: 'ZH' },
  { id: 'Nour', name: 'Nour', description: 'Friendly Arabic female', language: 'AR' },
  { id: 'Riya', name: 'Riya', description: 'Professional Hindi female', language: 'HI' },
];

const emotions = ['happy', 'sad', 'angry', 'surprised', 'fearful', 'disgusted'];
const effects = ['laughing', 'whispering', 'breathe', 'sigh', 'cough', 'yawn'];

export default function TTSPlayground() {
  const [text, setText] = useState('Hello! Welcome to InnoVoice, your AI-powered voice platform.');
  const [voice, setVoice] = useState('Dennis');
  const [customVoiceId, setCustomVoiceId] = useState('');
  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'cloned' | string>('all');
  const [showMarkups, setShowMarkups] = useState(false);
  const [showCustomId, setShowCustomId] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const handleSynthesize = async () => {
    if (!text.trim()) {
      toast.error('Please enter some text');
      return;
    }

    setLoading(true);
    try {
      // Use custom voice ID if provided, otherwise use selected voice
      const useVoice = customVoiceId.trim() || voice;
      const { data } = await ttsApi.synthesize(text, useVoice);
      const fullUrl = getAudioUrl(data.audio.url);
      setAudioUrl(fullUrl);
      toast.success('Audio generated!');
      
      setTimeout(() => {
        audioRef.current?.play();
      }, 100);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to generate audio');
    } finally {
      setLoading(false);
    }
  };

  const insertMarkup = (markup: string) => {
    setText((prev) => `[${markup}] ${prev}`);
  };

  // Get all voices
  const allVoices = [...clonedVoices, ...defaultVoices];
  
  // Get unique languages
  const languages = ['all', 'cloned', ...new Set(defaultVoices.map(v => v.language).filter(Boolean))];
  
  // Filter voices
  const filteredVoices = allVoices.filter(v => {
    if (filter === 'all') return true;
    if (filter === 'cloned') return v.isCloned;
    return v.language === filter;
  });

  const selectedVoice = allVoices.find(v => v.id === voice);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold">Text to Speech</h2>
        <p className="text-gray-400 text-sm sm:text-base">Convert text to natural-sounding speech</p>
      </div>

      {/* Audio Output - Show at top on mobile when available */}
      {audioUrl && (
        <div className="lg:hidden bg-gray-800/50 rounded-xl p-4 border border-gray-700">
          <h3 className="font-medium mb-3 flex items-center gap-2 text-sm">
            <Volume2 className="h-4 w-4 text-primary-400" />
            Generated Audio
          </h3>
          <audio
            ref={audioRef}
            src={audioUrl}
            controls
            className="w-full h-10"
          />
          <a
            href={audioUrl}
            download="innovoice-audio.mp3"
            className="flex items-center justify-center gap-2 mt-3 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm transition-colors active:scale-95"
          >
            <Download className="h-4 w-4" />
            Download MP3
          </a>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Input Section */}
        <div className="lg:col-span-2 space-y-4">
          {/* Text Input */}
          <div className="bg-gray-800/50 rounded-xl p-4 sm:p-6 border border-gray-700">
            <label className="block text-sm font-medium mb-2">Enter your text</label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 sm:px-4 py-2.5 sm:py-3 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none text-sm sm:text-base"
              placeholder="Type or paste your text here..."
            />
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mt-3">
              <span className="text-xs sm:text-sm text-gray-500">{text.length} characters</span>
              <button
                onClick={handleSynthesize}
                disabled={loading || !text.trim()}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors active:scale-95"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                Generate Speech
              </button>
            </div>
          </div>

          {/* Voice Selection - Mobile Optimized */}
          <div className="bg-gray-800/50 rounded-xl p-4 sm:p-6 border border-gray-700">
            <h3 className="font-medium mb-3 sm:mb-4 text-sm sm:text-base">Voice Settings</h3>
            
            {/* Selected Voice Display */}
            <div className="mb-4 p-3 bg-gray-900 rounded-lg border border-gray-700">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-gray-500">Selected Voice</span>
                  <p className="font-medium flex items-center gap-2">
                    {selectedVoice?.isCloned && <Star className="h-3 w-3 text-purple-400" />}
                    {customVoiceId ? 'Custom ID' : (selectedVoice?.name || voice)}
                    {selectedVoice?.language && !customVoiceId && (
                      <span className="text-xs text-gray-500">{selectedVoice.language}</span>
                    )}
                  </p>
                </div>
              </div>
            </div>
            
            {/* Language Filter */}
            <div className="mb-4">
              <label className="block text-xs text-gray-500 uppercase tracking-wider mb-2">Filter by Language</label>
              <div className="flex flex-wrap gap-1.5">
                {languages.map((lang) => (
                  <button
                    key={lang}
                    onClick={() => setFilter(lang as any)}
                    className={`px-2.5 py-1.5 text-xs rounded-lg transition-colors active:scale-95 ${
                      filter === lang
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                    }`}
                  >
                    {lang === 'all' ? 'All' : lang === 'cloned' ? '⭐ Cloned' : lang}
                  </button>
                ))}
              </div>
            </div>

            {/* Voice Grid */}
            <div className="grid grid-cols-1 xs:grid-cols-2 gap-2 max-h-60 sm:max-h-80 overflow-y-auto pr-1">
              {filteredVoices.map((v) => (
                <button
                  key={v.id}
                  onClick={() => {
                    setVoice(v.id || '');
                    setCustomVoiceId('');
                  }}
                  className={`p-2.5 sm:p-3 rounded-lg border text-left transition-all active:scale-[0.98] ${
                    voice === v.id && !customVoiceId
                      ? 'border-primary-500 bg-primary-500/10 ring-1 ring-primary-500'
                      : 'border-gray-700 hover:border-gray-600'
                  } ${v.isCloned ? 'bg-gradient-to-r from-purple-500/5 to-pink-500/5 border-purple-500/30' : ''}`}
                >
                  <div className="font-medium flex items-center gap-1.5 text-sm">
                    {v.isCloned && <Star className="h-3 w-3 text-purple-400 flex-shrink-0" />}
                    <span className="truncate">{v.name || v.displayName}</span>
                    <span className="text-xs text-gray-500 flex-shrink-0">{v.language}</span>
                  </div>
                  <div className="text-xs text-gray-500 line-clamp-1 mt-0.5">{v.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Audio Markups - Collapsible on Mobile */}
          <div className="bg-gray-800/50 rounded-xl border border-gray-700 overflow-hidden">
            <button
              onClick={() => setShowMarkups(!showMarkups)}
              className="w-full p-4 flex items-center justify-between text-left"
            >
              <h3 className="font-medium text-sm sm:text-base">Audio Markups (Emotions & Effects)</h3>
              {showMarkups ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showMarkups && (
              <div className="px-4 pb-4 space-y-3 animate-fadeIn">
                <div>
                  <label className="text-xs text-gray-500 uppercase tracking-wider">Emotions</label>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {emotions.map((e) => (
                      <button
                        key={e}
                        onClick={() => insertMarkup(e)}
                        className="px-2.5 py-1 text-xs sm:text-sm bg-gray-700 hover:bg-gray-600 rounded-full transition-colors active:scale-95"
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs text-gray-500 uppercase tracking-wider">Effects</label>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {effects.map((e) => (
                      <button
                        key={e}
                        onClick={() => insertMarkup(e)}
                        className="px-2.5 py-1 text-xs sm:text-sm bg-gray-700 hover:bg-gray-600 rounded-full transition-colors active:scale-95"
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-gray-500">
                  Example: "[happy] Hello! [laughing] That's so funny!"
                </p>
              </div>
            )}
          </div>

          {/* Custom Voice ID - Collapsible */}
          <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-xl border border-purple-500/30 overflow-hidden">
            <button
              onClick={() => setShowCustomId(!showCustomId)}
              className="w-full p-4 flex items-center justify-between text-left"
            >
              <h3 className="font-medium flex items-center gap-2 text-sm sm:text-base">
                <Star className="h-4 w-4 text-purple-400" />
                Custom Voice ID
              </h3>
              {showCustomId ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showCustomId && (
              <div className="px-4 pb-4 animate-fadeIn">
                <input
                  type="text"
                  value={customVoiceId}
                  onChange={(e) => setCustomVoiceId(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm"
                  placeholder="Paste your custom voice ID..."
                />
                <p className="text-xs text-gray-500 mt-2">
                  Get voice IDs from{' '}
                  <a href="https://platform.inworld.ai" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline">
                    platform.inworld.ai
                  </a>
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Settings & Output - Desktop */}
        <div className="hidden lg:block space-y-4">
          {/* Audio Output */}
          {audioUrl && (
            <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
              <h3 className="font-medium mb-4 flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-primary-400" />
                Generated Audio
              </h3>
              <audio
                ref={audioRef}
                src={audioUrl}
                controls
                className="w-full"
              />
              <a
                href={audioUrl}
                download="innovoice-audio.mp3"
                className="flex items-center justify-center gap-2 mt-3 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm transition-colors"
              >
                <Download className="h-4 w-4" />
                Download MP3
              </a>
            </div>
          )}

          {/* Quick Tips */}
          <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
            <h3 className="font-medium mb-3">💡 Quick Tips</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>• No text limit - paste long articles!</li>
              <li>• Use [happy], [sad] for emotions</li>
              <li>• Add [whispering] for dramatic effect</li>
              <li>• Clone voices at platform.inworld.ai</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
