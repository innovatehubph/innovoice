import { useRef, useMemo, Suspense, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { 
  OrbitControls, 
  Sphere, 
  MeshDistortMaterial, 
  Float,
  Stars,
  Sparkles
} from '@react-three/drei';
import * as THREE from 'three';
import { 
  Mic, 
  Zap, 
  ArrowRight,
  Volume2,
  Languages,
  Bot,
  Wand2,
  Code,
  Play,
  Menu,
  X
} from 'lucide-react';

// Check if mobile for performance optimization
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);
  
  return isMobile;
}

// Animated sphere with audio visualization effect
function AudioSphere({ isMobile }: { isMobile: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.getElapsedTime() * 0.2;
      meshRef.current.rotation.y = state.clock.getElapsedTime() * 0.3;
    }
  });

  return (
    <Float speed={2} rotationIntensity={1} floatIntensity={isMobile ? 1 : 2}>
      <Sphere ref={meshRef} args={[1, isMobile ? 50 : 100, isMobile ? 50 : 100]} scale={isMobile ? 1.8 : 2.2}>
        <MeshDistortMaterial
          color="#8b5cf6"
          attach="material"
          distort={isMobile ? 0.3 : 0.5}
          speed={isMobile ? 1.5 : 2}
          roughness={0.2}
          metalness={0.8}
        />
      </Sphere>
    </Float>
  );
}

// Floating particles around the sphere
function Particles({ isMobile }: { isMobile: boolean }) {
  const count = isMobile ? 200 : 500;
  const positions = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 3 + Math.random() * 2;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    return positions;
  }, [count]);

  const ref = useRef<THREE.Points>(null);
  
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.getElapsedTime() * 0.05;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial size={isMobile ? 0.03 : 0.02} color="#a78bfa" transparent opacity={0.8} />
    </points>
  );
}

// Glowing ring
function GlowRing() {
  const ref = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.z = state.clock.getElapsedTime() * 0.5;
    }
  });

  return (
    <mesh ref={ref} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[3, 0.02, 16, 100]} />
      <meshBasicMaterial color="#8b5cf6" transparent opacity={0.6} />
    </mesh>
  );
}

// 3D Scene
function Scene({ isMobile }: { isMobile: boolean }) {
  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={1} />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#8b5cf6" />
      
      <Stars radius={50} depth={50} count={isMobile ? 500 : 1000} factor={4} fade speed={1} />
      {!isMobile && <Sparkles count={100} scale={10} size={2} speed={0.4} color="#8b5cf6" />}
      
      <AudioSphere isMobile={isMobile} />
      <Particles isMobile={isMobile} />
      {!isMobile && <GlowRing />}
      
      <OrbitControls 
        enableZoom={false} 
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.5}
        enableRotate={!isMobile}
      />
    </>
  );
}

interface LandingPageProps {
  onGetStarted: () => void;
  onViewDocs: () => void;
  onViewSwagger: () => void;
}

export default function LandingPage({ onGetStarted, onViewDocs, onViewSwagger }: LandingPageProps) {
  const isMobile = useIsMobile();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-950 relative overflow-hidden">
      {/* 3D Background */}
      <div className="absolute inset-0 z-0">
        <Canvas 
          camera={{ position: [0, 0, isMobile ? 10 : 8], fov: isMobile ? 50 : 45 }}
          dpr={isMobile ? 1 : [1, 2]}
          performance={{ min: 0.5 }}
        >
          <Suspense fallback={null}>
            <Scene isMobile={isMobile} />
          </Suspense>
        </Canvas>
      </div>

      {/* Content Overlay */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header */}
        <header className="px-4 sm:px-6 py-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3">
              <img 
                src="/innovatehub-logo.png" 
                alt="InnoVoice" 
                className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl object-cover"
              />
              <span className="text-lg sm:text-xl font-bold text-white">InnoVoice</span>
            </div>
            
            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-6">
              <button onClick={onViewDocs} className="text-gray-300 hover:text-white transition">
                Documentation
              </button>
              <button onClick={onViewSwagger} className="text-gray-300 hover:text-white transition">
                API Reference
              </button>
              <button 
                onClick={onGetStarted}
                className="px-4 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg text-white font-medium transition"
              >
                Try Now
              </button>
            </nav>

            {/* Mobile Menu Button */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-white"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden mt-4 p-4 bg-gray-900/95 backdrop-blur rounded-xl border border-gray-800 animate-fadeIn">
              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => { onViewDocs(); setMobileMenuOpen(false); }}
                  className="text-left px-4 py-3 text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg transition"
                >
                  📚 Documentation
                </button>
                <button 
                  onClick={() => { onViewSwagger(); setMobileMenuOpen(false); }}
                  className="text-left px-4 py-3 text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg transition"
                >
                  🔧 API Reference
                </button>
                <button 
                  onClick={() => { onGetStarted(); setMobileMenuOpen(false); }}
                  className="px-4 py-3 bg-violet-600 hover:bg-violet-500 rounded-lg text-white font-medium transition text-center"
                >
                  🚀 Try Now
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Hero Section */}
        <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
          <div className="max-w-4xl mx-auto text-center">
            <div className="mb-4 sm:mb-6 inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-violet-500/10 border border-violet-500/20 rounded-full">
              <Zap className="h-3 w-3 sm:h-4 sm:w-4 text-violet-400" />
              <span className="text-xs sm:text-sm text-violet-300">Powered by Inworld AI</span>
            </div>
            
            <h1 className="text-3xl sm:text-5xl lg:text-7xl font-bold text-white mb-4 sm:mb-6 leading-tight">
              Transform Text into
              <span className="bg-gradient-to-r from-violet-400 to-purple-400 bg-clip-text text-transparent"> Natural Voice</span>
            </h1>
            
            <p className="text-base sm:text-xl text-gray-400 mb-6 sm:mb-8 max-w-2xl mx-auto px-4">
              66+ AI voices across 15 languages. Clone voices, add emotions, build AI agents — all through a simple API.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 mb-8 sm:mb-12 px-4">
              <button 
                onClick={onGetStarted}
                className="w-full sm:w-auto group flex items-center justify-center gap-2 px-6 sm:px-8 py-3.5 sm:py-4 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 rounded-xl text-white font-semibold text-base sm:text-lg transition shadow-lg shadow-violet-500/25 active:scale-95"
              >
                <Play className="h-5 w-5" />
                Get Started Free
                <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition" />
              </button>
              <button 
                onClick={onViewDocs}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 sm:px-8 py-3.5 sm:py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white font-semibold text-base sm:text-lg transition active:scale-95"
              >
                <Code className="h-5 w-5" />
                View Docs
              </button>
            </div>

            {/* Code Example - Hidden on small mobile */}
            <div className="hidden sm:block bg-gray-900/80 backdrop-blur border border-gray-800 rounded-2xl p-4 sm:p-6 text-left max-w-2xl mx-auto">
              <div className="flex items-center gap-2 mb-3 sm:mb-4">
                <div className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-red-500" />
                <div className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-yellow-500" />
                <div className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-green-500" />
                <span className="ml-2 text-xs text-gray-500">Quick Start</span>
              </div>
              <pre className="text-xs sm:text-sm overflow-x-auto">
                <code className="text-gray-300">
                  <span className="text-violet-400">curl</span> -X POST https://voice.innovatehub.site/api/tts/synthesize \{'\n'}
                  {'  '}-H <span className="text-green-400">"Content-Type: application/json"</span> \{'\n'}
                  {'  '}-d <span className="text-green-400">'{`{"text": "Hello!", "voice": "Dennis"}`}'</span>
                </code>
              </pre>
            </div>

            {/* Mobile Code Example - Simplified */}
            <div className="sm:hidden bg-gray-900/80 backdrop-blur border border-gray-800 rounded-xl p-4 text-left mx-4">
              <p className="text-xs text-gray-500 mb-2">Quick Start</p>
              <code className="text-xs text-violet-400 break-all">
                POST /api/tts/synthesize
              </code>
            </div>
          </div>
        </main>

        {/* Features Section */}
        <section className="px-4 sm:px-6 py-12 sm:py-16 bg-gray-900/50 backdrop-blur-lg border-t border-gray-800">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-white text-center mb-8 sm:mb-12">
              Everything You Need for Voice AI
            </h2>
            
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              <FeatureCard 
                icon={Volume2}
                title="66+ Voices"
                description="Professional voices with emotion control"
              />
              <FeatureCard 
                icon={Languages}
                title="15 Languages"
                description="English, Spanish, Japanese & more"
              />
              <FeatureCard 
                icon={Wand2}
                title="Voice Cloning"
                description="Clone any voice with AI"
              />
              <FeatureCard 
                icon={Bot}
                title="AI Agents"
                description="Build voice-enabled assistants"
              />
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="px-4 sm:px-6 py-8 sm:py-12 border-t border-gray-800">
          <div className="max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-8">
            <StatCard value="66+" label="AI Voices" />
            <StatCard value="15" label="Languages" />
            <StatCard value="$0.005" label="per 1K chars" />
            <StatCard value="∞" label="Text Length" />
          </div>
        </section>

        {/* CTA Section */}
        <section className="px-4 sm:px-6 py-12 sm:py-16 bg-gradient-to-b from-transparent to-violet-950/30">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3 sm:mb-4">
              Ready to Add Voice to Your App?
            </h2>
            <p className="text-gray-400 mb-6 sm:mb-8 text-sm sm:text-base">
              Start with our free tier. No credit card required.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <button 
                onClick={onGetStarted}
                className="w-full sm:w-auto px-6 sm:px-8 py-3 bg-white text-gray-900 hover:bg-gray-100 rounded-lg font-semibold transition active:scale-95"
              >
                Try TTS Playground
              </button>
              <button 
                onClick={onViewSwagger}
                className="w-full sm:w-auto px-6 sm:px-8 py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-lg font-semibold transition active:scale-95"
              >
                Explore API
              </button>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="px-4 sm:px-6 py-6 sm:py-8 border-t border-gray-800">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                <Mic className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" />
              </div>
              <span className="font-semibold text-white text-sm sm:text-base">InnoVoice</span>
            </div>
            <div className="flex items-center justify-center gap-2 text-gray-500 text-xs sm:text-sm">
              <img src="/innovatehub-logo.png" alt="InnovateHub" className="h-5 w-5 rounded" />
              <span>Built with 💜 by InnovateHub Philippines</span>
            </div>
            <div className="flex items-center gap-4 text-xs sm:text-sm">
              <button onClick={onViewDocs} className="text-gray-400 hover:text-white transition">
                Docs
              </button>
              <button onClick={onViewSwagger} className="text-gray-400 hover:text-white transition">
                API
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, description }: { 
  icon: React.ElementType; 
  title: string; 
  description: string;
}) {
  return (
    <div className="p-4 sm:p-6 bg-gray-800/50 border border-gray-700 rounded-xl sm:rounded-2xl hover:border-violet-500/50 transition group active:scale-95">
      <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-lg sm:rounded-xl bg-violet-500/10 flex items-center justify-center mb-3 sm:mb-4 group-hover:bg-violet-500/20 transition">
        <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-violet-400" />
      </div>
      <h3 className="text-sm sm:text-lg font-semibold text-white mb-1 sm:mb-2">{title}</h3>
      <p className="text-gray-400 text-xs sm:text-sm line-clamp-2">{description}</p>
    </div>
  );
}

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <div className="text-center p-3 sm:p-0">
      <div className="text-2xl sm:text-3xl md:text-4xl font-bold bg-gradient-to-r from-violet-400 to-purple-400 bg-clip-text text-transparent">
        {value}
      </div>
      <div className="text-gray-500 text-xs sm:text-sm mt-1">{label}</div>
    </div>
  );
}
