import { useState } from 'react';
import { 
  Book, 
  Zap, 
  Code, 
  Volume2, 
  Bot, 
  Settings, 
  ArrowLeft,
  Copy,
  Check,
  Wand2,
  MessageSquare,
  Cpu,
  Languages,
  Menu,
  X,
  ChevronDown
} from 'lucide-react';

interface DocsProps {
  onBack: () => void;
}

const sections = [
  { id: 'quickstart', title: 'Quick Start', icon: Zap },
  { id: 'tts', title: 'Text-to-Speech', icon: Volume2 },
  { id: 'voices', title: 'Voices', icon: Languages },
  { id: 'batch', title: 'Batch Processing', icon: Cpu },
  { id: 'chat', title: 'Chat & Voice Chat', icon: MessageSquare },
  { id: 'agents', title: 'AI Agents', icon: Bot },
  { id: 'cloning', title: 'Voice Cloning', icon: Wand2 },
  { id: 'settings', title: 'Configuration', icon: Settings },
  { id: 'examples', title: 'Code Examples', icon: Code },
];

export default function Documentation({ onBack }: DocsProps) {
  const [activeSection, setActiveSection] = useState('quickstart');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const copyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleSectionClick = (sectionId: string) => {
    setActiveSection(sectionId);
    setSidebarOpen(false);
  };

  const currentSection = sections.find(s => s.id === activeSection);

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <div className="lg:hidden sticky top-0 z-20 bg-gray-900/95 backdrop-blur border-b border-gray-800 px-4 py-3">
        <div className="flex items-center justify-between">
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="text-sm">Back</span>
          </button>
          <div className="flex items-center gap-2">
            <Book className="h-5 w-5 text-violet-400" />
            <span className="font-semibold text-white">Docs</span>
          </div>
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 text-gray-400 hover:text-white"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Section Selector */}
        <button 
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="mt-3 w-full flex items-center justify-between px-4 py-2.5 bg-gray-800 rounded-lg text-left"
        >
          <div className="flex items-center gap-2">
            {currentSection && <currentSection.icon className="h-4 w-4 text-violet-400" />}
            <span className="text-sm text-white">{currentSection?.title}</span>
          </div>
          <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${sidebarOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="lg:hidden fixed inset-0 z-10 bg-black/50 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:sticky top-0 left-0 z-20 h-full lg:h-screen w-72 
        border-r border-gray-800 bg-gray-900 lg:bg-gray-900/50 backdrop-blur 
        overflow-y-auto transition-transform duration-300
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Desktop Header */}
        <div className="hidden lg:block p-6 border-b border-gray-800">
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition mb-4"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </button>
          <div className="flex items-center gap-3">
            <img 
              src="/innovatehub-logo.png" 
              alt="InnovateHub" 
              className="h-10 w-10 rounded-xl object-cover"
            />
            <div>
              <h1 className="font-bold text-white">InnoVoice</h1>
              <p className="text-xs text-gray-500">by InnovateHub</p>
            </div>
          </div>
        </div>

        {/* Mobile Sidebar Header */}
        <div className="lg:hidden p-4 border-b border-gray-800 flex items-center justify-between">
          <span className="font-semibold text-white">Navigation</span>
          <button onClick={() => setSidebarOpen(false)} className="p-1 text-gray-400">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Getting Started
          </p>
          {sections.map((section) => (
            <button
              key={section.id}
              onClick={() => handleSectionClick(section.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm transition mb-1 ${
                activeSection === section.id
                  ? 'bg-violet-500/10 text-violet-400 border-l-2 border-violet-500'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800 active:bg-gray-700'
              }`}
            >
              <section.icon className="h-4 w-4 flex-shrink-0" />
              {section.title}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-800">
          <div className="bg-gradient-to-r from-violet-500/10 to-purple-500/10 border border-violet-500/20 rounded-xl p-4">
            <p className="text-sm font-medium text-white mb-2">API Base URL</p>
            <code className="text-xs text-violet-400 break-all">
              https://voice.innovatehub.site/api
            </code>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:ml-0 p-4 sm:p-6 lg:p-8 pt-4 lg:pt-8">
        <div className="max-w-4xl mx-auto">
          {activeSection === 'quickstart' && (
            <DocSection title="Quick Start" icon={Zap}>
              <p className="text-gray-400 mb-6 text-sm sm:text-base">
                Get started with InnoVoice in under a minute. No authentication required for basic TTS.
              </p>

              <h3 className="text-lg sm:text-xl font-semibold text-white mb-4">1. Make Your First Request</h3>
              <CodeBlock
                id="quickstart-1"
                language="bash"
                code={`curl -X POST https://voice.innovatehub.site/api/tts/synthesize \\
  -H "Content-Type: application/json" \\
  -d '{"text": "Hello world!", "voice": "Dennis"}'`}
                onCopy={copyCode}
                copied={copiedCode === 'quickstart-1'}
              />

              <h3 className="text-lg sm:text-xl font-semibold text-white mb-4 mt-6 sm:mt-8">2. Response</h3>
              <CodeBlock
                id="quickstart-2"
                language="json"
                code={`{
  "success": true,
  "text": "Hello world!",
  "voice": "Dennis",
  "audio": {
    "url": "/api/audio/abc123.mp3",
    "size": 12345
  }
}`}
                onCopy={copyCode}
                copied={copiedCode === 'quickstart-2'}
              />

              <h3 className="text-lg sm:text-xl font-semibold text-white mb-4 mt-6 sm:mt-8">3. Download the Audio</h3>
              <CodeBlock
                id="quickstart-3"
                language="bash"
                code={`curl -o output.mp3 https://voice.innovatehub.site/api/audio/abc123.mp3`}
                onCopy={copyCode}
                copied={copiedCode === 'quickstart-3'}
              />

              <InfoBox type="tip" className="mt-6 sm:mt-8">
                <strong>Pro Tip:</strong> You can paste unlimited text! InnoVoice automatically chunks long text and concatenates the audio.
              </InfoBox>
            </DocSection>
          )}

          {activeSection === 'tts' && (
            <DocSection title="Text-to-Speech" icon={Volume2}>
              <p className="text-gray-400 mb-6 text-sm sm:text-base">
                Convert any text to natural-sounding speech with 66+ voices and emotion controls.
              </p>

              <h3 className="text-lg sm:text-xl font-semibold text-white mb-4">POST /api/tts/synthesize</h3>
              
              <h4 className="font-medium text-gray-300 mb-2 text-sm sm:text-base">Request Body</h4>
              <ParamTable params={[
                { name: 'text', type: 'string', required: true, desc: 'Text to synthesize' },
                { name: 'voice', type: 'string', required: false, desc: 'Voice ID (default: Dennis)' },
                { name: 'model', type: 'string', required: false, desc: 'TTS model' },
                { name: 'temperature', type: 'number', required: false, desc: '0.0-2.0' },
              ]} />

              <CodeBlock
                id="tts-example"
                language="bash"
                code={`curl -X POST https://voice.innovatehub.site/api/tts/synthesize \\
  -H "Content-Type: application/json" \\
  -d '{
    "text": "[happy] I am so excited!",
    "voice": "Sarah",
    "temperature": 1.3
  }'`}
                onCopy={copyCode}
                copied={copiedCode === 'tts-example'}
              />

              <h3 className="text-lg sm:text-xl font-semibold text-white mb-4 mt-6 sm:mt-8">Emotion Markups</h3>
              <p className="text-gray-400 mb-4 text-sm sm:text-base">
                Add emotion and delivery style to your speech:
              </p>

              <div className="grid sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
                <div className="bg-gray-800/50 rounded-lg p-3 sm:p-4">
                  <h4 className="font-medium text-violet-400 mb-2 text-sm">Emotions</h4>
                  <code className="text-xs text-gray-300">[happy] [sad] [angry]</code>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-3 sm:p-4">
                  <h4 className="font-medium text-violet-400 mb-2 text-sm">Delivery</h4>
                  <code className="text-xs text-gray-300">[whispering] [laughing]</code>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-3 sm:p-4">
                  <h4 className="font-medium text-violet-400 mb-2 text-sm">Non-Verbal</h4>
                  <code className="text-xs text-gray-300">[sigh] [laugh] [cough]</code>
                </div>
              </div>
            </DocSection>
          )}

          {activeSection === 'voices' && (
            <DocSection title="Voices" icon={Languages}>
              <p className="text-gray-400 mb-6 text-sm sm:text-base">
                66+ professional voices across 15 languages.
              </p>

              <h3 className="text-lg sm:text-xl font-semibold text-white mb-4">GET /api/tts/voices</h3>
              <CodeBlock
                id="voices-get"
                language="bash"
                code={`curl https://voice.innovatehub.site/api/tts/voices`}
                onCopy={copyCode}
                copied={copiedCode === 'voices-get'}
              />

              <h3 className="text-lg sm:text-xl font-semibold text-white mb-4 mt-6 sm:mt-8">Popular Voices</h3>
              <div className="overflow-x-auto -mx-4 sm:mx-0">
                <div className="min-w-[500px] px-4 sm:px-0">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-800">
                        <th className="text-left py-2 sm:py-3 text-gray-400 font-medium">Voice</th>
                        <th className="text-left py-2 sm:py-3 text-gray-400 font-medium">Lang</th>
                        <th className="text-left py-2 sm:py-3 text-gray-400 font-medium">Description</th>
                      </tr>
                    </thead>
                    <tbody className="text-gray-300 text-xs sm:text-sm">
                      <tr className="border-b border-gray-800/50">
                        <td className="py-2 sm:py-3"><code className="text-violet-400">Dennis</code></td>
                        <td>EN</td>
                        <td>Calm, friendly male</td>
                      </tr>
                      <tr className="border-b border-gray-800/50">
                        <td className="py-2 sm:py-3"><code className="text-violet-400">Sarah</code></td>
                        <td>EN</td>
                        <td>Curious, energetic female</td>
                      </tr>
                      <tr className="border-b border-gray-800/50">
                        <td className="py-2 sm:py-3"><code className="text-violet-400">Luna</code></td>
                        <td>EN</td>
                        <td>Calm female (meditations)</td>
                      </tr>
                      <tr className="border-b border-gray-800/50">
                        <td className="py-2 sm:py-3"><code className="text-violet-400">Asuka</code></td>
                        <td>JA</td>
                        <td>Friendly young female</td>
                      </tr>
                      <tr className="border-b border-gray-800/50">
                        <td className="py-2 sm:py-3"><code className="text-violet-400">Diego</code></td>
                        <td>ES</td>
                        <td>Soothing male voice</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </DocSection>
          )}

          {activeSection === 'batch' && (
            <DocSection title="Batch Processing" icon={Cpu}>
              <p className="text-gray-400 mb-6 text-sm sm:text-base">
                Process multiple texts in parallel for audiobooks or large projects.
              </p>

              <h3 className="text-lg sm:text-xl font-semibold text-white mb-4">POST /api/tts/batch</h3>
              <CodeBlock
                id="batch-example"
                language="bash"
                code={`curl -X POST https://voice.innovatehub.site/api/tts/batch \\
  -H "Content-Type: application/json" \\
  -d '{
    "texts": [
      "Chapter 1: The Beginning",
      "It was a dark and stormy night."
    ],
    "voice": "Blake"
  }'`}
                onCopy={copyCode}
                copied={copiedCode === 'batch-example'}
              />
            </DocSection>
          )}

          {activeSection === 'chat' && (
            <DocSection title="Chat & Voice Chat" icon={MessageSquare}>
              <InfoBox type="warning" className="mb-6">
                Chat endpoints require LLM configuration. Configure via Settings.
              </InfoBox>

              <h3 className="text-lg sm:text-xl font-semibold text-white mb-4">Text Chat</h3>
              <CodeBlock
                id="chat-text"
                language="bash"
                code={`curl -X POST https://voice.innovatehub.site/api/chat \\
  -H "Content-Type: application/json" \\
  -d '{"message": "Hello!"}'`}
                onCopy={copyCode}
                copied={copiedCode === 'chat-text'}
              />

              <h3 className="text-lg sm:text-xl font-semibold text-white mb-4 mt-6 sm:mt-8">Voice Chat</h3>
              <CodeBlock
                id="chat-voice"
                language="bash"
                code={`curl -X POST https://voice.innovatehub.site/api/chat/voice \\
  -H "Content-Type: application/json" \\
  -d '{"message": "Tell me a joke", "voice": "Sarah"}'`}
                onCopy={copyCode}
                copied={copiedCode === 'chat-voice'}
              />
            </DocSection>
          )}

          {activeSection === 'agents' && (
            <DocSection title="AI Agents" icon={Bot}>
              <p className="text-gray-400 mb-6 text-sm sm:text-base">
                Create custom AI agents with unique personalities and voices.
              </p>

              <h3 className="text-lg sm:text-xl font-semibold text-white mb-4">Create an Agent</h3>
              <CodeBlock
                id="agent-create"
                language="bash"
                code={`curl -X POST https://voice.innovatehub.site/api/chat/agent \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Support Bot",
    "personality": "Friendly tech assistant",
    "voice": "Dennis"
  }'`}
                onCopy={copyCode}
                copied={copiedCode === 'agent-create'}
              />
            </DocSection>
          )}

          {activeSection === 'cloning' && (
            <DocSection title="Voice Cloning" icon={Wand2}>
              <InfoBox type="warning" className="mb-6">
                Voice cloning requires ElevenLabs API key.
              </InfoBox>

              <h3 className="text-lg sm:text-xl font-semibold text-white mb-4">Clone a Voice</h3>
              <CodeBlock
                id="clone-voice"
                language="bash"
                code={`curl -X POST https://voice.innovatehub.site/api/voices/clone \\
  -F "audio=@sample.mp3" \\
  -F "name=My Voice"`}
                onCopy={copyCode}
                copied={copiedCode === 'clone-voice'}
              />

              <p className="text-gray-400 mt-6 text-sm sm:text-base">
                <strong>Free Alternative:</strong> Use Inworld Portal at{' '}
                <a href="https://platform.inworld.ai" className="text-violet-400 hover:underline">
                  platform.inworld.ai
                </a>
              </p>
            </DocSection>
          )}

          {activeSection === 'settings' && (
            <DocSection title="Configuration" icon={Settings}>
              <h3 className="text-lg sm:text-xl font-semibold text-white mb-4">Configure LLM</h3>
              <CodeBlock
                id="settings-llm"
                language="bash"
                code={`curl -X POST https://voice.innovatehub.site/api/settings/llm \\
  -H "Content-Type: application/json" \\
  -d '{
    "provider": "openrouter",
    "apiKey": "sk-or-v1-xxx",
    "model": "openai/gpt-4o-mini"
  }'`}
                onCopy={copyCode}
                copied={copiedCode === 'settings-llm'}
              />

              <h4 className="font-medium text-gray-300 mb-2 mt-6 text-sm sm:text-base">Supported Providers</h4>
              <ul className="list-disc list-inside text-gray-400 space-y-1 text-sm">
                <li><code className="text-violet-400">openai</code> - OpenAI</li>
                <li><code className="text-violet-400">anthropic</code> - Anthropic</li>
                <li><code className="text-violet-400">openrouter</code> - OpenRouter</li>
                <li><code className="text-violet-400">custom</code> - Custom/Ollama</li>
              </ul>
            </DocSection>
          )}

          {activeSection === 'examples' && (
            <DocSection title="Code Examples" icon={Code}>
              <h3 className="text-lg sm:text-xl font-semibold text-white mb-4">Python</h3>
              <CodeBlock
                id="example-python"
                language="python"
                code={`import requests

response = requests.post(
    "https://voice.innovatehub.site/api/tts/synthesize",
    json={"text": "Hello!", "voice": "Dennis"}
)
data = response.json()
print(data['audio']['url'])`}
                onCopy={copyCode}
                copied={copiedCode === 'example-python'}
              />

              <h3 className="text-lg sm:text-xl font-semibold text-white mb-4 mt-6 sm:mt-8">JavaScript</h3>
              <CodeBlock
                id="example-js"
                language="javascript"
                code={`const res = await fetch(
  'https://voice.innovatehub.site/api/tts/synthesize',
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Hello!', voice: 'Dennis' })
  }
);
const data = await res.json();
console.log(data.audio.url);`}
                onCopy={copyCode}
                copied={copiedCode === 'example-js'}
              />
            </DocSection>
          )}
        </div>
      </main>
    </div>
  );
}

function DocSection({ title, icon: Icon, children }: { 
  title: string; 
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <section className="animate-fadeIn">
      <div className="flex items-center gap-3 mb-4 sm:mb-6">
        <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg sm:rounded-xl bg-violet-500/10 flex items-center justify-center">
          <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-violet-400" />
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-white">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function CodeBlock({ id, language, code, onCopy, copied }: {
  id: string;
  language: string;
  code: string;
  onCopy: (code: string, id: string) => void;
  copied: boolean;
}) {
  return (
    <div className="relative bg-gray-900 rounded-lg sm:rounded-xl border border-gray-800 overflow-hidden mb-4 sm:mb-6">
      <div className="flex items-center justify-between px-3 sm:px-4 py-2 border-b border-gray-800 bg-gray-800/50">
        <span className="text-xs text-gray-500 uppercase">{language}</span>
        <button
          onClick={() => onCopy(code, id)}
          className="flex items-center gap-1 text-xs text-gray-400 hover:text-white transition p-1"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{copied ? 'Copied!' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3 sm:p-4 overflow-x-auto text-xs sm:text-sm">
        <code className="text-gray-300">{code}</code>
      </pre>
    </div>
  );
}

function ParamTable({ params }: { params: Array<{ name: string; type: string; required: boolean; desc: string }> }) {
  return (
    <div className="overflow-x-auto mb-4 sm:mb-6 -mx-4 sm:mx-0">
      <div className="min-w-[400px] px-4 sm:px-0">
        <table className="w-full text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left py-2 text-gray-400 font-medium">Param</th>
              <th className="text-left py-2 text-gray-400 font-medium">Type</th>
              <th className="text-left py-2 text-gray-400 font-medium">Req</th>
              <th className="text-left py-2 text-gray-400 font-medium">Description</th>
            </tr>
          </thead>
          <tbody className="text-gray-300">
            {params.map((param) => (
              <tr key={param.name} className="border-b border-gray-800/50">
                <td className="py-2"><code className="text-violet-400">{param.name}</code></td>
                <td className="py-2"><code className="text-gray-500">{param.type}</code></td>
                <td className="py-2">{param.required ? <span className="text-red-400">Yes</span> : 'No'}</td>
                <td className="py-2">{param.desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function InfoBox({ type, className = '', children }: { 
  type: 'info' | 'warning' | 'tip'; 
  className?: string;
  children: React.ReactNode;
}) {
  const styles = {
    info: 'bg-blue-500/10 border-blue-500/20 text-blue-300',
    warning: 'bg-yellow-500/10 border-yellow-500/20 text-yellow-300',
    tip: 'bg-green-500/10 border-green-500/20 text-green-300',
  };

  return (
    <div className={`p-3 sm:p-4 rounded-lg sm:rounded-xl border text-sm ${styles[type]} ${className}`}>
      {children}
    </div>
  );
}
