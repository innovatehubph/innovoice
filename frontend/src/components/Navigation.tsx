import { useState, useEffect } from 'react';
import { 
  Mic, 
  MessageSquare, 
  Bot, 
  Wand2, 
  Settings,
  LogIn,
  LogOut,
  Key,
  CreditCard,
  Shield,
  Menu,
  X,
  Book,
  Code,
  ChevronDown,
  BarChart3
} from 'lucide-react';

interface NavigationProps {
  currentPage: string;
  currentTab: string;
  user: any | null;
  onNavigate: (page: string) => void;
  onTabChange: (tab: string) => void;
  onLogout: () => void;
}

const mainTabs = [
  { id: 'tts', name: 'TTS', fullName: 'Text to Speech', icon: Mic },
  { id: 'chat', name: 'Chat', fullName: 'Voice Chat', icon: MessageSquare },
  { id: 'agent', name: 'Agents', fullName: 'AI Agents', icon: Bot },
  { id: 'clone', name: 'Clone', fullName: 'Voice Cloning', icon: Wand2 },
  { id: 'settings', name: 'Settings', fullName: 'Settings', icon: Settings },
];

export default function Navigation({ 
  currentPage, 
  currentTab, 
  user, 
  onNavigate, 
  onTabChange,
  onLogout 
}: NavigationProps) {
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Close menus on click outside
  useEffect(() => {
    const handleClick = () => {
      setShowUserMenu(false);
      setShowMobileMenu(false);
    };
    if (showUserMenu || showMobileMenu) {
      document.addEventListener('click', handleClick);
      return () => document.removeEventListener('click', handleClick);
    }
  }, [showUserMenu, showMobileMenu]);

  return (
    <>
      {/* Top Header */}
      <header className="sticky top-0 z-50 border-b border-gray-800 bg-gray-900/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-14 md:h-16">
            {/* Logo */}
            <button 
              onClick={() => onNavigate('landing')}
              className="flex items-center gap-2 md:gap-3 min-h-[44px]"
            >
              <img 
                src="/innovatehub-logo.png" 
                alt="InnoVoice" 
                className="h-9 w-9 md:h-10 md:w-10 rounded-xl object-cover"
              />
              <div className="hidden xs:block">
                <h1 className="text-lg md:text-xl font-bold bg-gradient-to-r from-violet-400 to-purple-400 bg-clip-text text-transparent">
                  InnoVoice
                </h1>
              </div>
            </button>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1">
              {currentPage === 'app' && mainTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    currentTab === tab.id
                      ? 'bg-violet-600 text-white'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                >
                  <tab.icon className="h-4 w-4" />
                  {tab.fullName}
                </button>
              ))}
            </nav>

            {/* Right Side Actions */}
            <div className="flex items-center gap-2">
              {/* Desktop: Docs & API */}
              <div className="hidden md:flex items-center gap-1">
                <button
                  onClick={() => onNavigate('docs')}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition min-h-[44px]"
                >
                  <Book className="h-4 w-4" />
                  Docs
                </button>
                <button
                  onClick={() => onNavigate('swagger')}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition min-h-[44px]"
                >
                  <Code className="h-4 w-4" />
                  API
                </button>
              </div>

              {/* User Menu */}
              {user ? (
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowUserMenu(!showUserMenu);
                    }}
                    className="flex items-center gap-2 px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition min-h-[44px]"
                  >
                    <div className="h-7 w-7 rounded-full bg-violet-600 flex items-center justify-center">
                      <span className="text-sm font-medium text-white">
                        {user.name?.[0] || user.email?.[0] || 'U'}
                      </span>
                    </div>
                    <span className="hidden sm:block text-sm text-white max-w-[100px] truncate">
                      {user.name || 'User'}
                    </span>
                    <ChevronDown className="h-4 w-4 text-gray-400" />
                  </button>

                  {/* User Dropdown */}
                  {showUserMenu && (
                    <div 
                      className="absolute right-0 top-full mt-2 w-56 bg-gray-900 border border-gray-800 rounded-xl shadow-xl overflow-hidden z-50"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="p-3 border-b border-gray-800">
                        <p className="font-medium text-white truncate">{user.name || 'User'}</p>
                        <p className="text-sm text-gray-400 truncate">{user.email}</p>
                        {user.role === 'ADMIN' && (
                          <span className="inline-block mt-1 px-2 py-0.5 bg-amber-500/20 text-amber-400 text-xs rounded-full">
                            Admin
                          </span>
                        )}
                      </div>
                      <div className="p-2">
                        <button
                          onClick={() => { onNavigate('dashboard'); setShowUserMenu(false); }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 text-left text-gray-300 hover:bg-gray-800 rounded-lg transition"
                        >
                          <BarChart3 className="h-4 w-4" />
                          Dashboard
                        </button>
                        <button
                          onClick={() => { onNavigate('dashboard'); setShowUserMenu(false); }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 text-left text-gray-300 hover:bg-gray-800 rounded-lg transition"
                        >
                          <Key className="h-4 w-4" />
                          API Keys
                        </button>
                        <button
                          onClick={() => { onNavigate('dashboard'); setShowUserMenu(false); }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 text-left text-gray-300 hover:bg-gray-800 rounded-lg transition"
                        >
                          <CreditCard className="h-4 w-4" />
                          Billing
                        </button>
                        {user.role === 'ADMIN' && (
                          <button
                            onClick={() => { onNavigate('admin'); setShowUserMenu(false); }}
                            className="w-full flex items-center gap-3 px-3 py-2.5 text-left text-amber-400 hover:bg-gray-800 rounded-lg transition"
                          >
                            <Shield className="h-4 w-4" />
                            Admin Panel
                          </button>
                        )}
                      </div>
                      <div className="p-2 border-t border-gray-800">
                        <button
                          onClick={() => { onLogout(); setShowUserMenu(false); }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 text-left text-red-400 hover:bg-gray-800 rounded-lg transition"
                        >
                          <LogOut className="h-4 w-4" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => onNavigate('auth')}
                  className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition min-h-[44px]"
                >
                  <LogIn className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign In</span>
                </button>
              )}

              {/* Mobile Menu Toggle */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMobileMenu(!showMobileMenu);
                }}
                className="md:hidden flex items-center justify-center w-11 h-11 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition"
              >
                {showMobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Slide Menu */}
        {showMobileMenu && (
          <div 
            className="md:hidden border-t border-gray-800 bg-gray-900 animate-fadeIn"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 space-y-2">
              <button
                onClick={() => { onNavigate('docs'); setShowMobileMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-gray-300 hover:bg-gray-800 rounded-lg transition"
              >
                <Book className="h-5 w-5" />
                Documentation
              </button>
              <button
                onClick={() => { onNavigate('swagger'); setShowMobileMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-gray-300 hover:bg-gray-800 rounded-lg transition"
              >
                <Code className="h-5 w-5" />
                API Reference
              </button>
              <button
                onClick={() => { onNavigate('app'); setShowMobileMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-gray-300 hover:bg-gray-800 rounded-lg transition"
              >
                <Mic className="h-5 w-5" />
                TTS Playground
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Bottom Navigation (only on app page) */}
      {currentPage === 'app' && isMobile && (
        <nav className="fixed bottom-0 left-0 right-0 z-50 bg-gray-900/95 backdrop-blur-md border-t border-gray-800 safe-area-bottom">
          <div className="flex items-center justify-around">
            {mainTabs.slice(0, 5).map((tab) => (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex flex-col items-center justify-center py-2 px-3 min-h-[60px] min-w-[60px] transition-colors ${
                  currentTab === tab.id
                    ? 'text-violet-400'
                    : 'text-gray-500'
                }`}
              >
                <tab.icon className={`h-5 w-5 mb-1 ${currentTab === tab.id ? 'scale-110' : ''} transition-transform`} />
                <span className="text-xs font-medium">{tab.name}</span>
                {currentTab === tab.id && (
                  <span className="absolute bottom-1 h-1 w-8 bg-violet-500 rounded-full" />
                )}
              </button>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}
