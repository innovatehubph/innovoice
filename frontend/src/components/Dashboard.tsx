import { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Key, 
  CreditCard, 
  Zap, 
  Copy, 
  Check, 
  Plus,
  Trash2,
  RefreshCw
} from 'lucide-react';
import { api } from '../lib/api';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface Subscription {
  plan: string;
  planName: string;
  charsUsed: number;
  charsLimit: number;
  charsRemaining: number;
  usagePercent: number;
  periodEnd: string;
  status: string;
}

interface DashboardProps {
  user: User;
  token: string;
  onLogout: () => void;
}

export default function Dashboard({ user, token, onLogout }: DashboardProps) {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [, setCopied] = useState<string | null>(null);
  const [newKeyName, setNewKeyName] = useState('');
  const [showNewKey, setShowNewKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'keys' | 'billing'>('overview');

  useEffect(() => {
    loadDashboard();
  }, [token]);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      const [meRes, keysRes, txRes] = await Promise.all([
        api.get('/auth/me', { headers }),
        api.get('/auth/api-keys', { headers }),
        api.get('/auth/transactions', { headers }),
      ]);

      setSubscription(meRes.data.subscription);
      setApiKeys(keysRes.data.apiKeys);
      setTransactions(txRes.data.transactions);
    } catch (error) {
      console.error('Dashboard error:', error);
    } finally {
      setLoading(false);
    }
  };

  const createApiKey = async () => {
    try {
      const res = await api.post('/auth/api-keys', 
        { name: newKeyName || 'API Key' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setShowNewKey(res.data.apiKey.key);
      setNewKeyName('');
      loadDashboard();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to create API key');
    }
  };

  const deleteApiKey = async (keyId: string) => {
    if (!confirm('Delete this API key?')) return;
    
    try {
      await api.delete(`/auth/api-keys/${keyId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      loadDashboard();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to delete API key');
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 text-violet-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-gray-400">Welcome back, {user.name || user.email}</p>
        </div>
        <button
          onClick={onLogout}
          className="px-4 py-2 text-sm text-gray-400 hover:text-white border border-gray-700 hover:border-gray-600 rounded-lg transition"
        >
          Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-800">
        {[
          { id: 'overview', label: 'Overview', icon: BarChart3 },
          { id: 'keys', label: 'API Keys', icon: Key },
          { id: 'billing', label: 'Billing', icon: CreditCard },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition relative ${
              activeTab === tab.id
                ? 'text-violet-400'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
            {activeTab === tab.id && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-500" />
            )}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && subscription && (
        <div className="space-y-6">
          {/* Plan Card */}
          <div className="bg-gradient-to-r from-violet-500/10 to-purple-500/10 border border-violet-500/20 rounded-2xl p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm text-gray-400">Current Plan</p>
                <h2 className="text-2xl font-bold text-white">{subscription.planName}</h2>
                <p className="text-sm text-gray-400">
                  Resets {new Date(subscription.periodEnd).toLocaleDateString()}
                </p>
              </div>
              {subscription.plan !== 'ENTERPRISE' && (
                <button
                  onClick={() => setActiveTab('billing')}
                  className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg text-white font-medium transition"
                >
                  <Zap className="h-4 w-4" />
                  Upgrade
                </button>
              )}
            </div>
          </div>

          {/* Usage Stats */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Characters Used"
              value={subscription.charsUsed.toLocaleString()}
              subtext={`of ${subscription.charsLimit.toLocaleString()}`}
            />
            <StatCard
              label="Remaining"
              value={subscription.charsRemaining.toLocaleString()}
              subtext="characters"
            />
            <StatCard
              label="Usage"
              value={`${subscription.usagePercent}%`}
              subtext="of limit"
            />
            <StatCard
              label="API Keys"
              value={apiKeys.length.toString()}
              subtext="active"
            />
          </div>

          {/* Usage Bar */}
          <div className="bg-gray-800/50 rounded-xl p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-400">Usage this period</span>
              <span className="text-sm text-white">
                {subscription.charsUsed.toLocaleString()} / {subscription.charsLimit.toLocaleString()}
              </span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3">
              <div
                className={`h-3 rounded-full transition-all ${
                  subscription.usagePercent > 90
                    ? 'bg-red-500'
                    : subscription.usagePercent > 70
                    ? 'bg-yellow-500'
                    : 'bg-violet-500'
                }`}
                style={{ width: `${Math.min(subscription.usagePercent, 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* API Keys Tab */}
      {activeTab === 'keys' && (
        <div className="space-y-6">
          {/* New Key Form */}
          <div className="bg-gray-800/50 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Create New API Key</h3>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="Key name (optional)"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                className="flex-1 px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-violet-500 focus:outline-none"
              />
              <button
                onClick={createApiKey}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg text-white font-medium transition"
              >
                <Plus className="h-4 w-4" />
                Create Key
              </button>
            </div>
          </div>

          {/* New Key Display */}
          {showNewKey && (
            <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-6">
              <h4 className="text-green-400 font-medium mb-2">🔑 New API Key Created!</h4>
              <p className="text-sm text-gray-400 mb-3">
                Copy this key now. It won't be shown again.
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 px-3 py-2 bg-gray-900 rounded text-sm text-green-400 font-mono overflow-x-auto">
                  {showNewKey}
                </code>
                <button
                  onClick={() => {
                    copyToClipboard(showNewKey, 'new-key');
                    setShowNewKey(null);
                  }}
                  className="p-2 bg-green-600 hover:bg-green-500 rounded-lg text-white"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Keys List */}
          <div className="bg-gray-800/50 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-gray-700">
              <h3 className="font-semibold text-white">Your API Keys</h3>
            </div>
            {apiKeys.length === 0 ? (
              <div className="p-8 text-center text-gray-400">
                No API keys yet. Create one to get started.
              </div>
            ) : (
              <div className="divide-y divide-gray-700">
                {apiKeys.map((key) => (
                  <div key={key.id} className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-white">{key.name}</p>
                      <p className="text-sm text-gray-400">
                        {key.keyPrefix}••••••••• • Created {new Date(key.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteApiKey(key.id)}
                      className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Usage Example */}
          <div className="bg-gray-800/50 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-white mb-4">How to Use</h3>
            <pre className="p-4 bg-gray-900 rounded-lg text-sm overflow-x-auto">
              <code className="text-gray-300">
                {`curl -X POST https://voice.innovatehub.site/api/tts/synthesize \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: YOUR_API_KEY" \\
  -d '{"text": "Hello world!", "voice": "Dennis"}'`}
              </code>
            </pre>
          </div>
        </div>
      )}

      {/* Billing Tab */}
      {activeTab === 'billing' && (
        <BillingTab 
          subscription={subscription!}
          transactions={transactions}
          token={token}
        />
      )}
    </div>
  );
}

function StatCard({ label, value, subtext }: { label: string; value: string; subtext: string }) {
  return (
    <div className="bg-gray-800/50 rounded-xl p-4">
      <p className="text-sm text-gray-400 mb-1">{label}</p>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-gray-500">{subtext}</p>
    </div>
  );
}

function BillingTab({ 
  subscription, 
  transactions, 
  token
}: { 
  subscription: Subscription; 
  transactions: any[];
  token: string;
}) {
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/plans/plans').then(res => setPlans(res.data.plans));
  }, []);

  const subscribe = async (planId: string) => {
    setLoading(true);
    try {
      const res = await api.post('/payments/subscribe', 
        { plan: planId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Redirect to payment
      if (res.data.payment?.paymentUrl) {
        window.location.href = res.data.payment.paymentUrl;
      }
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to create payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Plans */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`bg-gray-800/50 rounded-xl p-6 border-2 transition ${
              subscription.plan === plan.id
                ? 'border-violet-500'
                : 'border-transparent hover:border-gray-700'
            }`}
          >
            <h3 className="text-lg font-bold text-white mb-1">{plan.name}</h3>
            <p className="text-2xl font-bold text-white mb-4">
              {plan.price === 0 ? 'Free' : `₱${plan.price}`}
              {plan.price > 0 && <span className="text-sm text-gray-400">/mo</span>}
            </p>
            <ul className="space-y-2 mb-6">
              {plan.features.slice(0, 4).map((feature: string, i: number) => (
                <li key={i} className="text-sm text-gray-400 flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>
            {subscription.plan === plan.id ? (
              <button
                disabled
                className="w-full py-2 bg-violet-500/20 text-violet-400 rounded-lg font-medium"
              >
                Current Plan
              </button>
            ) : plan.price > 0 ? (
              <button
                onClick={() => subscribe(plan.id)}
                disabled={loading}
                className="w-full py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg font-medium transition disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'Upgrade'}
              </button>
            ) : null}
          </div>
        ))}
      </div>

      {/* Transactions */}
      <div className="bg-gray-800/50 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-gray-700">
          <h3 className="font-semibold text-white">Payment History</h3>
        </div>
        {transactions.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            No transactions yet.
          </div>
        ) : (
          <div className="divide-y divide-gray-700">
            {transactions.map((tx) => (
              <div key={tx.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-white">
                    {tx.plan} Plan
                  </p>
                  <p className="text-sm text-gray-400">
                    {new Date(tx.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-white">₱{tx.amount}</p>
                  <p className={`text-sm ${
                    tx.status === 'SUCCESS' ? 'text-green-400' :
                    tx.status === 'PENDING' ? 'text-yellow-400' : 'text-red-400'
                  }`}>
                    {tx.status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
