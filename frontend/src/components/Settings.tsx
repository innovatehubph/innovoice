import { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, Loader2, CheckCircle, AlertCircle, Mic } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';

interface Provider {
  id: string;
  name: string;
  models: Array<{ id: string; name: string }>;
}

export default function Settings() {
  // LLM Settings
  const [provider, setProvider] = useState('openai');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gpt-4o-mini');
  const [customModel, setCustomModel] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [configured, setConfigured] = useState(false);
  const [currentConfig, setCurrentConfig] = useState<any>(null);

  // ElevenLabs Settings
  const [elApiKey, setElApiKey] = useState('');
  const [elLoading, setElLoading] = useState(false);
  const [elConfigured, setElConfigured] = useState(false);
  const [elSubscription, setElSubscription] = useState<any>(null);

  useEffect(() => {
    loadSettings();
    loadProviders();
    loadElevenLabsSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const { data } = await api.get('/settings/llm');
      setConfigured(data.configured);
      setCurrentConfig(data.config);
      if (data.config) {
        setProvider(data.config.provider);
        setModel(data.config.model);
        if (data.config.baseUrl) setBaseUrl(data.config.baseUrl);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const loadProviders = async () => {
    try {
      const { data } = await api.get('/settings/llm/models');
      setProviders(data.providers);
    } catch (error) {
      console.error('Failed to load providers:', error);
    }
  };

  const loadElevenLabsSettings = async () => {
    try {
      const { data } = await api.get('/settings/elevenlabs');
      setElConfigured(data.configured);
      if (data.configured) {
        const subRes = await api.get('/settings/elevenlabs/subscription');
        setElSubscription(subRes.data.subscription);
      }
    } catch (error) {
      console.error('Failed to load ElevenLabs settings:', error);
    }
  };

  const handleSave = async () => {
    if (!apiKey.trim()) {
      toast.error('API key is required');
      return;
    }

    const finalModel = (provider === 'openrouter' && customModel.trim()) 
      ? customModel.trim() 
      : model;

    setLoading(true);
    try {
      await api.post('/settings/llm', {
        provider,
        apiKey,
        model: finalModel,
        baseUrl: provider === 'custom' ? baseUrl : undefined,
      });
      toast.success('LLM configuration saved and tested!');
      setConfigured(true);
      setApiKey('');
      setCustomModel('');
      loadSettings();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveElevenLabs = async () => {
    if (!elApiKey.trim()) {
      toast.error('ElevenLabs API key is required');
      return;
    }

    setElLoading(true);
    try {
      const { data } = await api.post('/settings/elevenlabs', {
        apiKey: elApiKey,
      });
      toast.success('ElevenLabs configured successfully!');
      setElConfigured(true);
      setElApiKey('');
      setElSubscription(data.subscription);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to configure ElevenLabs');
    } finally {
      setElLoading(false);
    }
  };

  const currentProvider = providers.find(p => p.id === provider);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Settings</h2>
          <p className="text-gray-400">Configure LLM and Voice Cloning</p>
        </div>
        <div className="flex items-center gap-4">
          {configured && (
            <div className="flex items-center gap-2 text-green-400 text-sm">
              <CheckCircle className="h-4 w-4" />
              <span>LLM ✓</span>
            </div>
          )}
          {elConfigured && (
            <div className="flex items-center gap-2 text-green-400 text-sm">
              <CheckCircle className="h-4 w-4" />
              <span>Voice Cloning ✓</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* LLM Configuration */}
        <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
          <h3 className="font-medium mb-4 flex items-center gap-2">
            <SettingsIcon className="h-5 w-5 text-primary-400" />
            LLM Configuration (Voice Chat)
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Provider</label>
              <select
                value={provider}
                onChange={(e) => {
                  setProvider(e.target.value);
                  const p = providers.find(p => p.id === e.target.value);
                  if (p?.models[0]) setModel(p.models[0].id);
                  setCustomModel('');
                }}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2"
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Model</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2"
              >
                {currentProvider?.models.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>

            {provider === 'openrouter' && (
              <div>
                <label className="block text-sm font-medium mb-2">
                  Custom Model ID <span className="text-gray-500">(optional)</span>
                </label>
                <input
                  type="text"
                  value={customModel}
                  onChange={(e) => setCustomModel(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2"
                  placeholder="e.g. minimax/minimax-m2-her"
                />
              </div>
            )}

            {provider === 'custom' && (
              <div>
                <label className="block text-sm font-medium mb-2">Base URL</label>
                <input
                  type="text"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2"
                  placeholder="http://localhost:11434/v1"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-2">
                API Key {configured && <span className="text-green-400">(configured)</span>}
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2"
                placeholder={configured ? '••••••••••••••••' : 'Enter your API key'}
              />
            </div>

            <button
              onClick={handleSave}
              disabled={loading || !apiKey.trim()}
              className="w-full flex items-center justify-center gap-2 py-3 bg-primary-600 hover:bg-primary-700 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Save className="h-5 w-5" />
              )}
              Save LLM Configuration
            </button>

            {currentConfig && (
              <div className="mt-4 p-3 bg-gray-900 rounded-lg text-sm">
                <div className="text-gray-400">Current: <span className="text-white">{currentConfig.provider}</span> / <span className="text-white font-mono text-xs">{currentConfig.model}</span></div>
              </div>
            )}
          </div>
        </div>

        {/* ElevenLabs Configuration */}
        <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
          <h3 className="font-medium mb-4 flex items-center gap-2">
            <Mic className="h-5 w-5 text-green-400" />
            ElevenLabs (Voice Cloning)
          </h3>

          <div className="space-y-4">
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
              <p className="text-sm text-green-300">
                ElevenLabs enables <strong>instant voice cloning</strong> via API. 
                Clone any voice from 30 sec - 3 min of audio.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                ElevenLabs API Key {elConfigured && <span className="text-green-400">(configured)</span>}
              </label>
              <input
                type="password"
                value={elApiKey}
                onChange={(e) => setElApiKey(e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2"
                placeholder={elConfigured ? '••••••••••••••••' : 'Enter your ElevenLabs API key'}
              />
              <p className="text-xs text-gray-500 mt-1">
                Get your key from{' '}
                <a 
                  href="https://elevenlabs.io/app/settings/api-keys" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-primary-400 hover:underline"
                >
                  elevenlabs.io/app/settings/api-keys
                </a>
              </p>
            </div>

            <button
              onClick={handleSaveElevenLabs}
              disabled={elLoading || !elApiKey.trim()}
              className="w-full flex items-center justify-center gap-2 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {elLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Save className="h-5 w-5" />
              )}
              Save ElevenLabs Key
            </button>

            {elSubscription && (
              <div className="mt-4 p-3 bg-gray-900 rounded-lg text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-400">Plan:</span>
                  <span className="text-white capitalize">{elSubscription.tier}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Characters Used:</span>
                  <span className="text-white">
                    {elSubscription.characterCount?.toLocaleString()} / {elSubscription.characterLimit?.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Voice Cloning:</span>
                  <span className={elSubscription.canCloneVoices ? 'text-green-400' : 'text-red-400'}>
                    {elSubscription.canCloneVoices ? '✓ Enabled' : '✗ Upgrade required'}
                  </span>
                </div>
              </div>
            )}

            {!elConfigured && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-yellow-400 flex-shrink-0" />
                  <div className="text-sm">
                    <p className="text-yellow-400 font-medium">Voice Cloning Disabled</p>
                    <p className="text-gray-400 mt-1">
                      Add your ElevenLabs API key to enable instant voice cloning.
                      Starter plan: $5/month for 3 instant clones.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pricing Info */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
          <h3 className="font-medium mb-3">💰 Current Setup Cost Estimate</h3>
          <ul className="text-sm text-gray-400 space-y-2">
            <li className="flex justify-between">
              <span>TTS (Inworld):</span>
              <span className="text-white">$0.005 / 1K chars</span>
            </li>
            <li className="flex justify-between">
              <span>LLM (OpenRouter MiniMax):</span>
              <span className="text-white">~$0.25 / 1M tokens</span>
            </li>
            <li className="flex justify-between">
              <span>Voice Cloning (ElevenLabs):</span>
              <span className="text-white">$5/mo starter</span>
            </li>
            <li className="border-t border-gray-700 pt-2 flex justify-between font-medium">
              <span className="text-white">Total for light usage:</span>
              <span className="text-green-400">~$5-10/month</span>
            </li>
          </ul>
        </div>

        <div className="bg-gradient-to-br from-primary-500/20 to-purple-500/20 rounded-xl p-6 border border-primary-500/30">
          <h3 className="font-medium mb-3">🚀 What's Enabled</h3>
          <ul className="text-sm space-y-2">
            <li className="flex items-center gap-2">
              <CheckCircle className={`h-4 w-4 ${configured ? 'text-green-400' : 'text-gray-600'}`} />
              <span className={configured ? 'text-white' : 'text-gray-500'}>Voice Chat (LLM + TTS)</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className={`h-4 w-4 ${configured ? 'text-green-400' : 'text-gray-600'}`} />
              <span className={configured ? 'text-white' : 'text-gray-500'}>AI Agents</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-400" />
              <span className="text-white">Text-to-Speech (always on)</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className={`h-4 w-4 ${elConfigured ? 'text-green-400' : 'text-gray-600'}`} />
              <span className={elConfigured ? 'text-white' : 'text-gray-500'}>Voice Cloning</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
