import { useState, useEffect } from 'react';
import { Bot, Plus, MessageSquare, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { chatApi, getAudioUrl } from '../lib/api';

interface Agent {
  id: string;
  name: string;
  voice: string;
  createdAt: string;
}

export default function AgentBuilder() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(false);

  // Create form
  const [name, setName] = useState('');
  const [personality, setPersonality] = useState('');
  const [voice, setVoice] = useState('Dennis');
  const [knowledgeBase, setKnowledgeBase] = useState('');

  // Chat
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ role: string; content: string }>>([]);

  useEffect(() => {
    loadAgents();
  }, []);

  const loadAgents = async () => {
    try {
      const { data } = await chatApi.listAgents();
      setAgents(data.agents || []);
    } catch (error) {
      console.error('Failed to load agents:', error);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !personality.trim()) {
      toast.error('Name and personality are required');
      return;
    }

    setLoading(true);
    try {
      await chatApi.createAgent({
        name,
        personality,
        voice,
        knowledgeBase: knowledgeBase || undefined,
      });
      toast.success('Agent created!');
      setShowCreate(false);
      setName('');
      setPersonality('');
      setKnowledgeBase('');
      loadAgents();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create agent');
    } finally {
      setLoading(false);
    }
  };

  const handleChat = async () => {
    if (!chatInput.trim() || !selectedAgent || loading) return;

    const userMessage = chatInput.trim();
    setChatInput('');
    setChatMessages((prev) => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    try {
      const { data } = await chatApi.chatWithAgent(selectedAgent.id, userMessage, true);
      setChatMessages((prev) => [...prev, { role: 'assistant', content: data.response }]);

      if (data.audio?.url) {
        const audioUrl = getAudioUrl(data.audio.url);
        const audio = new Audio(audioUrl);
        audio.play();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to chat');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">AI Agents</h2>
          <p className="text-gray-400">Create custom AI personalities with voice</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 rounded-lg font-medium transition-colors"
        >
          <Plus className="h-4 w-4" />
          Create Agent
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Agents List */}
        <div className="space-y-4">
          <h3 className="font-medium text-gray-400">Your Agents</h3>
          {agents.length === 0 ? (
            <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700 text-center">
              <Bot className="h-10 w-10 mx-auto mb-3 text-gray-600" />
              <p className="text-gray-500">No agents yet</p>
              <button
                onClick={() => setShowCreate(true)}
                className="mt-3 text-primary-400 hover:text-primary-300 text-sm"
              >
                Create your first agent
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {agents.map((agent) => (
                <button
                  key={agent.id}
                  onClick={() => {
                    setSelectedAgent(agent);
                    setChatMessages([]);
                  }}
                  className={`w-full p-4 rounded-xl border text-left transition-colors ${
                    selectedAgent?.id === agent.id
                      ? 'border-primary-500 bg-primary-500/10'
                      : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center">
                      <Bot className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-medium">{agent.name}</div>
                      <div className="text-xs text-gray-500">Voice: {agent.voice}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Chat Area */}
        <div className="lg:col-span-2">
          {selectedAgent ? (
            <div className="bg-gray-800/50 rounded-xl border border-gray-700 h-[500px] flex flex-col">
              <div className="p-4 border-b border-gray-700 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-medium">{selectedAgent.name}</div>
                  <div className="text-xs text-gray-500">
                    {selectedAgent.voice}
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatMessages.length === 0 && (
                  <div className="text-center text-gray-500 py-10">
                    <MessageSquare className="h-10 w-10 mx-auto mb-3 opacity-50" />
                    <p>Start chatting with {selectedAgent.name}</p>
                  </div>
                )}
                {chatMessages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : ''}`}
                  >
                    <div
                      className={`max-w-[70%] rounded-2xl px-4 py-3 ${
                        msg.role === 'user' ? 'bg-primary-600' : 'bg-gray-700'
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex">
                    <div className="bg-gray-700 rounded-2xl px-4 py-3">
                      <Loader2 className="h-5 w-5 animate-spin" />
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t border-gray-700 p-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleChat()}
                    placeholder={`Message ${selectedAgent.name}...`}
                    className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary-500"
                  />
                  <button
                    onClick={handleChat}
                    disabled={loading || !chatInput.trim()}
                    className="px-4 py-3 bg-primary-600 hover:bg-primary-700 rounded-lg disabled:opacity-50 transition-colors"
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gray-800/50 rounded-xl border border-gray-700 h-[500px] flex items-center justify-center">
              <div className="text-center text-gray-500">
                <Bot className="h-16 w-16 mx-auto mb-4 opacity-30" />
                <p>Select an agent to start chatting</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70" onClick={() => setShowCreate(false)} />
          <div className="relative bg-gray-800 rounded-xl p-6 w-full max-w-lg m-4 border border-gray-700">
            <h3 className="text-xl font-bold mb-4">Create AI Agent</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Agent Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2"
                  placeholder="e.g., Sofia the Support Agent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Personality</label>
                <textarea
                  value={personality}
                  onChange={(e) => setPersonality(e.target.value)}
                  rows={3}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2"
                  placeholder="Describe the agent's personality, tone, and behavior..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Voice</label>
                <select
                  value={voice}
                  onChange={(e) => setVoice(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2"
                >
                  <option value="Dennis">Dennis (Male)</option>
                  <option value="Sarah">Sarah (Female)</option>
                  <option value="Alex">Alex (Male)</option>
                  <option value="Emma">Emma (Female)</option>
                  <option value="Luna">Luna (Female)</option>
                  <option value="Blake">Blake (Male)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Knowledge Base (optional)</label>
                <textarea
                  value={knowledgeBase}
                  onChange={(e) => setKnowledgeBase(e.target.value)}
                  rows={3}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2"
                  placeholder="Add specific knowledge or FAQs..."
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="flex-1 px-4 py-2 border border-gray-600 rounded-lg hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 px-4 py-2 bg-primary-600 hover:bg-primary-700 rounded-lg disabled:opacity-50"
                >
                  {loading ? 'Creating...' : 'Create Agent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
