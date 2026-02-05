import { useState, useEffect, lazy, Suspense } from 'react';
import { Loader2, Mic } from 'lucide-react';
import { Toaster } from 'react-hot-toast';
import Navigation from './components/Navigation';
import TTSPlayground from './components/TTSPlayground';
import VoiceChat from './components/VoiceChat';
import AgentBuilder from './components/AgentBuilder';
import VoiceCloning from './components/VoiceCloning';
import Settings from './components/Settings';

// Lazy load heavy components
const LandingPage = lazy(() => import('./components/LandingPage'));
const Documentation = lazy(() => import('./components/Documentation'));
const SwaggerPage = lazy(() => import('./components/SwaggerPage'));
const AuthPage = lazy(() => import('./components/AuthPage'));
const Dashboard = lazy(() => import('./components/Dashboard'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));

type Page = 'landing' | 'app' | 'docs' | 'swagger' | 'auth' | 'dashboard' | 'admin';
type Tab = 'tts' | 'chat' | 'agent' | 'clone' | 'settings';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

function LoadingSpinner() {
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center animate-pulse">
            <Mic className="h-8 w-8 text-white" />
          </div>
          <Loader2 className="absolute -bottom-2 -right-2 h-6 w-6 text-violet-400 animate-spin" />
        </div>
        <p className="text-gray-400 text-sm">Loading InnoVoice...</p>
      </div>
    </div>
  );
}

// Skeleton loader component
function SkeletonCard() {
  return (
    <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 animate-pulse">
      <div className="h-4 w-24 bg-gray-800 rounded mb-4" />
      <div className="h-8 w-32 bg-gray-800 rounded mb-2" />
      <div className="h-3 w-20 bg-gray-800 rounded" />
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState<Page>('landing');
  const [activeTab, setActiveTab] = useState<Tab>('tts');
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  // Load auth from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('innovoice_token');
    const savedUser = localStorage.getItem('innovoice_user');
    
    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem('innovoice_token');
        localStorage.removeItem('innovoice_user');
      }
    }

    // Check URL params for payment redirect
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment') === 'success') {
      setPage('dashboard');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const handleAuth = (newUser: User, newToken: string) => {
    setUser(newUser);
    setToken(newToken);
    localStorage.setItem('innovoice_token', newToken);
    localStorage.setItem('innovoice_user', JSON.stringify(newUser));
    setPage('dashboard');
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('innovoice_token');
    localStorage.removeItem('innovoice_user');
    setPage('landing');
  };

  const handleNavigate = (newPage: string) => {
    setPage(newPage as Page);
  };

  const handleTabChange = (newTab: string) => {
    setActiveTab(newTab as Tab);
  };

  // Landing page (no navigation)
  if (page === 'landing') {
    return (
      <>
        <Toaster position="top-center" />
        <Suspense fallback={<LoadingSpinner />}>
          <LandingPage 
            onGetStarted={() => setPage('app')}
            onViewDocs={() => setPage('docs')}
            onViewSwagger={() => setPage('swagger')}
          />
        </Suspense>
      </>
    );
  }

  // Documentation page
  if (page === 'docs') {
    return (
      <>
        <Toaster position="top-center" />
        <Suspense fallback={<LoadingSpinner />}>
          <Documentation onBack={() => setPage('landing')} />
        </Suspense>
      </>
    );
  }

  // Swagger page
  if (page === 'swagger') {
    return (
      <>
        <Toaster position="top-center" />
        <Suspense fallback={<LoadingSpinner />}>
          <SwaggerPage onBack={() => setPage('landing')} />
        </Suspense>
      </>
    );
  }

  // Auth page
  if (page === 'auth') {
    return (
      <>
        <Toaster position="top-center" />
        <Suspense fallback={<LoadingSpinner />}>
          <AuthPage 
            onAuth={handleAuth}
            onBack={() => setPage('landing')}
          />
        </Suspense>
      </>
    );
  }

  // Dashboard page
  if (page === 'dashboard' && user && token) {
    return (
      <div className="min-h-screen bg-gradient">
        <Toaster position="top-center" />
        <Navigation
          currentPage={page}
          currentTab={activeTab}
          user={user}
          onNavigate={handleNavigate}
          onTabChange={handleTabChange}
          onLogout={handleLogout}
        />
        <main className="max-w-7xl mx-auto px-4 py-6 md:py-8">
          <Suspense fallback={
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          }>
            <Dashboard 
              user={user}
              token={token}
              onLogout={handleLogout}
            />
          </Suspense>
        </main>
      </div>
    );
  }

  // Admin Dashboard page
  if (page === 'admin' && user && token && user.role === 'ADMIN') {
    return (
      <div className="min-h-screen bg-gradient">
        <Toaster position="top-center" />
        <Navigation
          currentPage={page}
          currentTab={activeTab}
          user={user}
          onNavigate={handleNavigate}
          onTabChange={handleTabChange}
          onLogout={handleLogout}
        />
        <main className="max-w-7xl mx-auto px-4 py-6 md:py-8">
          <Suspense fallback={
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          }>
            <AdminDashboard 
              token={token}
              onBack={() => setPage('app')}
            />
          </Suspense>
        </main>
      </div>
    );
  }

  // Main App with TTS Playground
  return (
    <div className="min-h-screen bg-gradient pb-20 md:pb-0">
      <Toaster position="top-center" />
      
      <Navigation
        currentPage={page}
        currentTab={activeTab}
        user={user}
        onNavigate={handleNavigate}
        onTabChange={handleTabChange}
        onLogout={handleLogout}
      />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6 md:py-8">
        <div className="animate-fadeIn">
          {activeTab === 'tts' && <TTSPlayground />}
          {activeTab === 'chat' && <VoiceChat />}
          {activeTab === 'agent' && <AgentBuilder />}
          {activeTab === 'clone' && <VoiceCloning />}
          {activeTab === 'settings' && <Settings />}
        </div>
      </main>

      {/* Footer (hidden on mobile due to bottom nav) */}
      <footer className="hidden md:block border-t border-gray-800 py-4 text-center text-sm text-gray-500">
        <div className="flex items-center justify-center gap-2">
          <img src="/innovatehub-logo.png" alt="InnovateHub" className="h-5 w-5 rounded" />
          <span>Built with 💜 by InnovateHub • Powered by Inworld AI</span>
        </div>
      </footer>
    </div>
  );
}
