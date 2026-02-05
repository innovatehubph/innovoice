import { useState, useEffect } from 'react';
import { 
  Users, 
  DollarSign, 
  BarChart3, 
  Activity,
  Search,
  ChevronDown,
  RefreshCw,
  TrendingUp,
  Mic,
  Download,
  AlertCircle,
  CheckCircle,
  Clock,
  UserCheck,
  Eye,
  Settings,
  ToggleLeft,
  ToggleRight,
  TestTube,
  Zap,
  ShieldAlert,
  Play
} from 'lucide-react';
import { api } from '../lib/api';
import toast from 'react-hot-toast';

interface AdminStats {
  totalRevenue: number;
  thisMonthRevenue: number;
  lastMonthRevenue: number;
  planDistribution: { plan: string; _count: number }[];
  walletBalance: number;
}

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt: string;
  subscription: {
    plan: string;
    charsUsed: number;
    charsLimit: number;
    status: string;
  };
  _count?: {
    apiKeys: number;
    usageLogs: number;
  };
}

interface Transaction {
  id: string;
  userId: string;
  user?: { email: string; name: string };
  plan: string;
  amount: number;
  status: string;
  directpayRef: string;
  createdAt: string;
}

interface UsageStats {
  totalChars: number;
  totalRequests: number;
  todayChars: number;
  todayRequests: number;
  activeUsers: number;
}

interface PaymentEnvInfo {
  environment: 'SANDBOX' | 'PRODUCTION';
  isSandbox: boolean;
  baseUrl: string;
  description: string;
}

interface AdminDashboardProps {
  token: string;
  onBack: () => void;
}

export default function AdminDashboard({ token, onBack }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'transactions' | 'analytics' | 'settings'>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null);
  const [paymentEnv, setPaymentEnv] = useState<PaymentEnvInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [envLoading, setEnvLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [simulatingPayment, setSimulatingPayment] = useState<string | null>(null);

  const authHeaders = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, txRes, usageRes, envRes] = await Promise.all([
        api.get('/payments/admin/stats', { headers: authHeaders }),
        api.get('/payments/admin/users', { headers: authHeaders }),
        api.get('/payments/admin/transactions', { headers: authHeaders }).catch(() => ({ data: { transactions: [] } })),
        api.get('/payments/admin/usage', { headers: authHeaders }).catch(() => ({ data: null })),
        api.get('/payments/admin/environment', { headers: authHeaders }).catch(() => ({ data: null }))
      ]);

      setStats(statsRes.data);
      setUsers(usersRes.data.users || []);
      setTransactions(txRes.data.transactions || []);
      setUsageStats(usageRes.data);
      setPaymentEnv(envRes.data);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  const togglePaymentEnvironment = async () => {
    if (!paymentEnv) return;
    
    const newEnv = paymentEnv.environment === 'SANDBOX' ? 'PRODUCTION' : 'SANDBOX';
    
    // Confirm if switching to production
    if (newEnv === 'PRODUCTION') {
      if (!confirm('⚠️ WARNING: Switching to PRODUCTION mode will process REAL payments. Are you sure?')) {
        return;
      }
    }

    setEnvLoading(true);
    try {
      const res = await api.post('/payments/admin/environment', 
        { environment: newEnv },
        { headers: authHeaders }
      );
      setPaymentEnv(res.data);
      toast.success(`Switched to ${newEnv} mode`);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to switch environment');
    } finally {
      setEnvLoading(false);
    }
  };

  const simulatePayment = async (transactionId: string) => {
    setSimulatingPayment(transactionId);
    try {
      await api.post('/payments/admin/simulate-payment',
        { transactionId },
        { headers: authHeaders }
      );
      toast.success('Payment simulated! Subscription activated.');
      loadDashboardData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to simulate payment');
    } finally {
      setSimulatingPayment(null);
    }
  };

  const handlePlanChange = async (userId: string, newPlan: string) => {
    try {
      await api.post('/payments/admin/update-plan', { userId, plan: newPlan }, { headers: authHeaders });
      loadDashboardData();
    } catch (err) {
      console.error('Failed to update plan:', err);
    }
  };

  const formatCurrency = (amount: number) => `₱${amount.toLocaleString()}`;
  const formatNumber = (num: number) => num.toLocaleString();
  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-PH', { 
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const filteredUsers = users.filter(u => 
    u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getPlanColor = (plan: string) => {
    switch (plan) {
      case 'FREE': return 'bg-gray-500';
      case 'STARTER': return 'bg-blue-500';
      case 'PRO': return 'bg-violet-500';
      case 'ENTERPRISE': return 'bg-amber-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SUCCESS': return 'text-green-400';
      case 'PENDING': return 'text-yellow-400';
      case 'FAILED': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <RefreshCw className="h-8 w-8 text-violet-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-gray-400">Manage InnoVoice platform</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={loadDashboardData}
            className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-300 transition"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button
            onClick={onBack}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-300 transition"
          >
            Back to App
          </button>
        </div>
      </div>

      {/* Environment Banner */}
      {paymentEnv && (
        <div className={`mb-6 p-4 rounded-xl border flex items-center justify-between ${
          paymentEnv.isSandbox 
            ? 'bg-amber-500/10 border-amber-500/30' 
            : 'bg-green-500/10 border-green-500/30'
        }`}>
          <div className="flex items-center gap-3">
            {paymentEnv.isSandbox ? (
              <TestTube className="h-5 w-5 text-amber-400" />
            ) : (
              <Zap className="h-5 w-5 text-green-400" />
            )}
            <div>
              <p className={`font-medium ${paymentEnv.isSandbox ? 'text-amber-400' : 'text-green-400'}`}>
                {paymentEnv.environment} MODE
              </p>
              <p className="text-sm text-gray-400">{paymentEnv.description}</p>
            </div>
          </div>
          <button
            onClick={togglePaymentEnvironment}
            disabled={envLoading}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
              paymentEnv.isSandbox
                ? 'bg-green-600 hover:bg-green-500 text-white'
                : 'bg-amber-600 hover:bg-amber-500 text-white'
            }`}
          >
            {envLoading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : paymentEnv.isSandbox ? (
              <ToggleRight className="h-4 w-4" />
            ) : (
              <ToggleLeft className="h-4 w-4" />
            )}
            Switch to {paymentEnv.isSandbox ? 'Production' : 'Sandbox'}
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-900 p-1 rounded-xl w-fit overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview', icon: BarChart3 },
          { id: 'users', label: 'Users', icon: Users },
          { id: 'transactions', label: 'Transactions', icon: DollarSign },
          { id: 'analytics', label: 'Analytics', icon: Activity },
          { id: 'settings', label: 'Settings', icon: Settings },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === tab.id
                ? 'bg-violet-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && stats && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Total Revenue"
              value={formatCurrency(stats.totalRevenue)}
              icon={DollarSign}
              trend={stats.thisMonthRevenue > stats.lastMonthRevenue ? 'up' : 'down'}
              subtitle={`This month: ${formatCurrency(stats.thisMonthRevenue)}`}
              color="green"
            />
            <MetricCard
              title="Total Users"
              value={formatNumber(users.length)}
              icon={Users}
              subtitle={`${users.filter(u => u.subscription.plan !== 'FREE').length} paid`}
              color="blue"
            />
            <MetricCard
              title="Wallet Balance"
              value={formatCurrency(stats.walletBalance)}
              icon={Activity}
              subtitle="DirectPay balance"
              color="violet"
            />
            <MetricCard
              title="Active Plans"
              value={stats.planDistribution.length.toString()}
              icon={BarChart3}
              subtitle="Subscription tiers"
              color="amber"
            />
          </div>

          {/* Plan Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <h3 className="text-lg font-semibold text-white mb-4">Plan Distribution</h3>
              <div className="space-y-3">
                {stats.planDistribution.map(item => {
                  const total = stats.planDistribution.reduce((sum, i) => sum + i._count, 0);
                  const percentage = Math.round((item._count / total) * 100);
                  return (
                    <div key={item.plan} className="flex items-center gap-3">
                      <div className={`w-3 h-3 rounded-full ${getPlanColor(item.plan)}`} />
                      <span className="text-gray-300 flex-1">{item.plan}</span>
                      <span className="text-white font-medium">{item._count}</span>
                      <div className="w-24 bg-gray-800 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${getPlanColor(item.plan)}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="text-gray-500 text-sm w-10">{percentage}%</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <h3 className="text-lg font-semibold text-white mb-4">Recent Activity</h3>
              <div className="space-y-3">
                {transactions.slice(0, 5).map(tx => (
                  <div key={tx.id} className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0">
                    <div>
                      <p className="text-white text-sm">{tx.user?.email || 'Unknown'}</p>
                      <p className="text-gray-500 text-xs">{formatDate(tx.createdAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-white font-medium">{formatCurrency(tx.amount)}</p>
                      <p className={`text-xs ${getStatusColor(tx.status)}`}>{tx.status}</p>
                    </div>
                  </div>
                ))}
                {transactions.length === 0 && (
                  <p className="text-gray-500 text-center py-4">No transactions yet</p>
                )}
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
            <h3 className="text-lg font-semibold text-white mb-4">Platform Stats</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-gray-800/50 rounded-lg">
                <Mic className="h-8 w-8 text-violet-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-white">66</p>
                <p className="text-gray-400 text-sm">Voices</p>
              </div>
              <div className="text-center p-4 bg-gray-800/50 rounded-lg">
                <Activity className="h-8 w-8 text-green-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-white">{usageStats?.totalRequests || 0}</p>
                <p className="text-gray-400 text-sm">API Requests</p>
              </div>
              <div className="text-center p-4 bg-gray-800/50 rounded-lg">
                <BarChart3 className="h-8 w-8 text-blue-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-white">{formatNumber(usageStats?.totalChars || 0)}</p>
                <p className="text-gray-400 text-sm">Chars Processed</p>
              </div>
              <div className="text-center p-4 bg-gray-800/50 rounded-lg">
                <UserCheck className="h-8 w-8 text-amber-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-white">{usageStats?.activeUsers || users.length}</p>
                <p className="text-gray-400 text-sm">Active Users</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          {/* Search */}
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search users..."
                className="w-full pl-10 pr-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-white placeholder-gray-500 focus:border-violet-500 focus:outline-none"
              />
            </div>
            <span className="text-gray-400">{filteredUsers.length} users</span>
          </div>

          {/* Users Table */}
          <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-800/50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">User</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Plan</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Usage</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Joined</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map(user => (
                  <tr key={user.id} className="border-t border-gray-800 hover:bg-gray-800/30">
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-white font-medium">{user.name || 'No name'}</p>
                        <p className="text-gray-500 text-sm">{user.email}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs font-medium text-white ${getPlanColor(user.subscription.plan)}`}>
                        {user.subscription.plan}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm">
                        <p className="text-white">
                          {formatNumber(user.subscription.charsUsed)} / {formatNumber(user.subscription.charsLimit)}
                        </p>
                        <div className="w-20 bg-gray-800 rounded-full h-1.5 mt-1">
                          <div 
                            className="h-1.5 rounded-full bg-violet-500"
                            style={{ width: `${Math.min((user.subscription.charsUsed / user.subscription.charsLimit) * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-sm">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => { setSelectedUser(user); setShowUserModal(true); }}
                          className="p-1.5 bg-gray-800 hover:bg-gray-700 rounded text-gray-400 hover:text-white transition"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <select
                          value={user.subscription.plan}
                          onChange={(e) => handlePlanChange(user.id, e.target.value)}
                          className="px-2 py-1 bg-gray-800 border border-gray-700 rounded text-sm text-white"
                        >
                          <option value="FREE">Free</option>
                          <option value="STARTER">Starter</option>
                          <option value="PRO">Pro</option>
                          <option value="ENTERPRISE">Enterprise</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Transactions Tab */}
      {activeTab === 'transactions' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-white">All Transactions</h3>
            <button className="flex items-center gap-2 px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-300 text-sm transition">
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>

          <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-800/50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Date</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">User</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Plan</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Amount</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map(tx => (
                  <tr key={tx.id} className="border-t border-gray-800 hover:bg-gray-800/30">
                    <td className="px-4 py-3 text-gray-300 text-sm">{formatDate(tx.createdAt)}</td>
                    <td className="px-4 py-3 text-white">{tx.user?.email || tx.userId}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs font-medium text-white ${getPlanColor(tx.plan)}`}>
                        {tx.plan}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-white font-medium">{formatCurrency(tx.amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`flex items-center gap-1 ${getStatusColor(tx.status)}`}>
                        {tx.status === 'SUCCESS' && <CheckCircle className="h-4 w-4" />}
                        {tx.status === 'PENDING' && <Clock className="h-4 w-4" />}
                        {tx.status === 'FAILED' && <AlertCircle className="h-4 w-4" />}
                        {tx.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 text-xs font-mono">{tx.directpayRef?.slice(0, 12) || '-'}</span>
                        {tx.status === 'PENDING' && paymentEnv?.isSandbox && (
                          <button
                            onClick={() => simulatePayment(tx.id)}
                            disabled={simulatingPayment === tx.id}
                            className="flex items-center gap-1 px-2 py-1 bg-green-600 hover:bg-green-500 rounded text-xs text-white transition"
                            title="Simulate successful payment"
                          >
                            {simulatingPayment === tx.id ? (
                              <RefreshCw className="h-3 w-3 animate-spin" />
                            ) : (
                              <Play className="h-3 w-3" />
                            )}
                            Simulate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {transactions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                      No transactions yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
            <h3 className="text-lg font-semibold text-white mb-4">Usage Analytics</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gray-800/50 rounded-lg p-4">
                <p className="text-gray-400 text-sm">Total Characters</p>
                <p className="text-2xl font-bold text-white">{formatNumber(usageStats?.totalChars || 0)}</p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <p className="text-gray-400 text-sm">Total Requests</p>
                <p className="text-2xl font-bold text-white">{formatNumber(usageStats?.totalRequests || 0)}</p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <p className="text-gray-400 text-sm">Avg Chars/Request</p>
                <p className="text-2xl font-bold text-white">
                  {usageStats?.totalRequests ? Math.round(usageStats.totalChars / usageStats.totalRequests) : 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
            <h3 className="text-lg font-semibold text-white mb-4">Revenue Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gray-800/50 rounded-lg p-4">
                <p className="text-gray-400 text-sm">All Time</p>
                <p className="text-2xl font-bold text-green-400">{formatCurrency(stats?.totalRevenue || 0)}</p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <p className="text-gray-400 text-sm">This Month</p>
                <p className="text-2xl font-bold text-white">{formatCurrency(stats?.thisMonthRevenue || 0)}</p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <p className="text-gray-400 text-sm">Last Month</p>
                <p className="text-2xl font-bold text-gray-400">{formatCurrency(stats?.lastMonthRevenue || 0)}</p>
              </div>
            </div>
          </div>

          <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
            <h3 className="text-lg font-semibold text-white mb-4">Top Users by Usage</h3>
            <div className="space-y-3">
              {users
                .sort((a, b) => b.subscription.charsUsed - a.subscription.charsUsed)
                .slice(0, 10)
                .map((user, i) => (
                  <div key={user.id} className="flex items-center gap-3">
                    <span className="text-gray-500 w-6">{i + 1}.</span>
                    <span className="text-white flex-1">{user.email}</span>
                    <span className={`px-2 py-0.5 rounded text-xs ${getPlanColor(user.subscription.plan)}`}>
                      {user.subscription.plan}
                    </span>
                    <span className="text-gray-400">{formatNumber(user.subscription.charsUsed)} chars</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          {/* Payment Environment */}
          <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Payment Environment
            </h3>
            
            {paymentEnv && (
              <div className="space-y-4">
                <div className={`p-4 rounded-lg border ${
                  paymentEnv.isSandbox 
                    ? 'bg-amber-500/10 border-amber-500/30' 
                    : 'bg-green-500/10 border-green-500/30'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {paymentEnv.isSandbox ? (
                        <TestTube className="h-8 w-8 text-amber-400" />
                      ) : (
                        <Zap className="h-8 w-8 text-green-400" />
                      )}
                      <div>
                        <p className={`text-xl font-bold ${paymentEnv.isSandbox ? 'text-amber-400' : 'text-green-400'}`}>
                          {paymentEnv.environment}
                        </p>
                        <p className="text-gray-400 text-sm">{paymentEnv.description}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button
                    onClick={() => paymentEnv.environment !== 'SANDBOX' && togglePaymentEnvironment()}
                    disabled={envLoading || paymentEnv.environment === 'SANDBOX'}
                    className={`p-4 rounded-lg border-2 transition ${
                      paymentEnv.environment === 'SANDBOX'
                        ? 'border-amber-500 bg-amber-500/10'
                        : 'border-gray-700 hover:border-amber-500/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <TestTube className="h-6 w-6 text-amber-400" />
                      <div className="text-left">
                        <p className="font-medium text-white">Sandbox Mode</p>
                        <p className="text-sm text-gray-400">Test payments without real money</p>
                      </div>
                      {paymentEnv.environment === 'SANDBOX' && (
                        <CheckCircle className="h-5 w-5 text-amber-400 ml-auto" />
                      )}
                    </div>
                  </button>

                  <button
                    onClick={() => paymentEnv.environment !== 'PRODUCTION' && togglePaymentEnvironment()}
                    disabled={envLoading || paymentEnv.environment === 'PRODUCTION'}
                    className={`p-4 rounded-lg border-2 transition ${
                      paymentEnv.environment === 'PRODUCTION'
                        ? 'border-green-500 bg-green-500/10'
                        : 'border-gray-700 hover:border-green-500/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Zap className="h-6 w-6 text-green-400" />
                      <div className="text-left">
                        <p className="font-medium text-white">Production Mode</p>
                        <p className="text-sm text-gray-400">Process real payments</p>
                      </div>
                      {paymentEnv.environment === 'PRODUCTION' && (
                        <CheckCircle className="h-5 w-5 text-green-400 ml-auto" />
                      )}
                    </div>
                  </button>
                </div>

                {paymentEnv.isSandbox && (
                  <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-lg">
                    <h4 className="font-medium text-amber-400 mb-2">🧪 Sandbox Testing Tips</h4>
                    <ul className="text-sm text-gray-400 space-y-1">
                      <li>• Go to <strong>Transactions</strong> tab to see pending payments</li>
                      <li>• Click <strong>Simulate</strong> button to test payment success</li>
                      <li>• Subscription will be activated automatically</li>
                      <li>• No real money is charged in sandbox mode</li>
                    </ul>
                  </div>
                )}

                {!paymentEnv.isSandbox && (
                  <div className="p-4 bg-red-500/5 border border-red-500/20 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <ShieldAlert className="h-5 w-5 text-red-400" />
                      <h4 className="font-medium text-red-400">Production Warning</h4>
                    </div>
                    <ul className="text-sm text-gray-400 space-y-1">
                      <li>• Real payments are being processed via DirectPay/NexusPay</li>
                      <li>• Users will be charged actual money</li>
                      <li>• Funds will be deposited to your merchant account</li>
                      <li>• Switch to Sandbox mode for testing</li>
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* API Information */}
          <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
            <h3 className="text-lg font-semibold text-white mb-4">API Configuration</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-gray-800">
                <span className="text-gray-400">API Base URL</span>
                <code className="text-sm text-violet-400 bg-gray-800 px-2 py-1 rounded">
                  {paymentEnv?.baseUrl || 'Loading...'}
                </code>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-800">
                <span className="text-gray-400">Webhook URL</span>
                <code className="text-sm text-violet-400 bg-gray-800 px-2 py-1 rounded">
                  https://voice.innovatehub.site/api/payments/webhook
                </code>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-400">Redirect URL</span>
                <code className="text-sm text-violet-400 bg-gray-800 px-2 py-1 rounded">
                  https://voice.innovatehub.site/dashboard?payment=success
                </code>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* User Detail Modal */}
      {showUserModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-xl p-6 max-w-md w-full border border-gray-800">
            <h3 className="text-xl font-bold text-white mb-4">User Details</h3>
            <div className="space-y-3">
              <div>
                <p className="text-gray-400 text-sm">Email</p>
                <p className="text-white">{selectedUser.email}</p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Name</p>
                <p className="text-white">{selectedUser.name || 'Not set'}</p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Role</p>
                <p className="text-white">{selectedUser.role}</p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Plan</p>
                <span className={`px-2 py-1 rounded text-xs font-medium text-white ${getPlanColor(selectedUser.subscription.plan)}`}>
                  {selectedUser.subscription.plan}
                </span>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Usage</p>
                <p className="text-white">
                  {formatNumber(selectedUser.subscription.charsUsed)} / {formatNumber(selectedUser.subscription.charsLimit)} chars
                </p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Joined</p>
                <p className="text-white">{formatDate(selectedUser.createdAt)}</p>
              </div>
            </div>
            <button
              onClick={() => setShowUserModal(false)}
              className="mt-6 w-full py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-white transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCard({ title, value, icon: Icon, subtitle, color, trend }: {
  title: string;
  value: string;
  icon: any;
  subtitle: string;
  color: 'green' | 'blue' | 'violet' | 'amber';
  trend?: 'up' | 'down';
}) {
  const colors = {
    green: 'from-green-500/20 to-green-500/5 border-green-500/30',
    blue: 'from-blue-500/20 to-blue-500/5 border-blue-500/30',
    violet: 'from-violet-500/20 to-violet-500/5 border-violet-500/30',
    amber: 'from-amber-500/20 to-amber-500/5 border-amber-500/30',
  };

  const iconColors = {
    green: 'text-green-400',
    blue: 'text-blue-400',
    violet: 'text-violet-400',
    amber: 'text-amber-400',
  };

  return (
    <div className={`bg-gradient-to-br ${colors[color]} rounded-xl p-5 border`}>
      <div className="flex items-start justify-between">
        <Icon className={`h-6 w-6 ${iconColors[color]}`} />
        {trend && (
          <span className={trend === 'up' ? 'text-green-400' : 'text-red-400'}>
            {trend === 'up' ? <TrendingUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-white mt-3">{value}</p>
      <p className="text-sm text-gray-400 mt-1">{title}</p>
      <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
    </div>
  );
}
