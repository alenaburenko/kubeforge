import { useState, useEffect, useRef } from 'react';
import { SidebarClose, SidebarOpen, Sparkles, Send, MessageSquare, Terminal, RefreshCw, X, HelpCircle } from 'lucide-react';
import Sidebar from './components/Sidebar';
import LessonViewer from './components/LessonViewer';
import TerminalSimulator from './components/TerminalSimulator';
import ClusterVisualizer, { K8sObject } from './components/ClusterVisualizer';
import PodLogViewer from './components/PodLogViewer';
import InterviewPrep from './components/InterviewPrep';
import RepoGenerator from './components/RepoGenerator';
import { technologies } from './data';
import { TerminalLine } from './types';
import { getStartingK8sObjects, getDefaultManifests } from './utils/k8sSeed';

export default function App() {
  const [activeTechId, setActiveTechId] = useState('docker');
  const [activeLessonKey, setActiveLessonKey] = useState('00-introduction');
  const [activeMode, setActiveMode] = useState<'lessons' | 'interview' | 'export'>('lessons');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Kubernetes visualizer and manifest editor state
  const [k8sObjects, setK8sObjects] = useState<K8sObject[]>([]);
  const [manifests, setManifests] = useState<Record<string, string>>({});
  const [activeNamespace, setActiveNamespace] = useState<string>('default');
  const [selectedPod, setSelectedPod] = useState<K8sObject | null>(null);

  useEffect(() => {
    if (activeTechId === 'kubernetes') {
      setK8sObjects(getStartingK8sObjects(activeLessonKey));
      setManifests(getDefaultManifests(activeLessonKey));
      setActiveNamespace('default');
      setSelectedPod(null);
    } else {
      setK8sObjects([]);
      setManifests({});
      setSelectedPod(null);
    }
  }, [activeTechId, activeLessonKey]);

  // Lesson Viewer Active Tab (theory or terminal)
  const [lessonTab, setLessonTab] = useState<'theory' | 'terminal'>('theory');

  // Track completed lessons key-value mapped in local storage
  const [completedLessons, setCompletedLessons] = useState<{ [key: string]: boolean }>(() => {
    const saved = localStorage.getItem('sandbox_completed_lessons');
    return saved ? JSON.parse(saved) : {};
  });

  // AI Technical Mentor Sidebar Drawer Panel state
  const [showChatDrawer, setShowChatDrawer] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('sandbox_completed_lessons', JSON.stringify(completedLessons));
  }, [completedLessons]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isChatLoading]);

  const activeTech = technologies.find(t => t.id === activeTechId) || technologies[0];
  const activeLesson = activeTech.lessons[activeLessonKey] || Object.values(activeTech.lessons)[0];

  // Progress metrics calculations
  const completedCount = Object.keys(completedLessons).filter(k => k.startsWith(activeTechId)).length;
  const totalCount = Object.keys(activeTech.lessons).length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleLessonComplete = () => {
    setCompletedLessons(prev => ({
      ...prev,
      [`${activeTechId}-${activeLessonKey}`]: true
    }));
  };

  const handleAskMentor = (contextString: string) => {
    setShowChatDrawer(true);
    // Initialize welcome message if history is empty
    if (chatHistory.length === 0) {
      setChatHistory([
        {
          role: 'assistant',
          content: `Hello! I'm your Staff Engineer Technical Mentor. I see you are working on the ${activeTech.name} chapter "${activeLesson.title}". What diagnostic metrics or command outputs are you observing? Let's debug together!`
        }
      ]);
    }
  };

  const sendChatMessage = async () => {
    const text = chatInput.trim();
    if (!text) return;

    const newHistory = [...chatHistory, { role: 'user' as const, content: text }];
    setChatHistory(newHistory);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newHistory,
          context: `Active Technology: ${activeTech.name}\nActive Lesson: ${activeLesson.title}\nObjectives: ${activeLesson.objectives.join(', ')}`
        })
      });

      if (response.ok) {
        const data = await response.json();
        setChatHistory(prev => [...prev, { role: 'assistant', content: data.reply || 'No response returned.' }]);
      } else {
        throw new Error('Chat response failed.');
      }
    } catch (err: any) {
      setChatHistory(prev => [
        ...prev,
        {
          role: 'assistant',
          content: `⚠️ Error communicating with AI Mentor: ${err?.message || 'Server connection issue.'}\n\nMake sure GEMINI_API_KEY is configured in your Settings > Secrets panel.`
        }
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleResetChat = () => {
    setChatHistory([
      {
        role: 'assistant',
        content: `Workspace chat reset. Ask me any systems engineering diagnostic or conceptual questions about ${activeTech.name}!`
      }
    ]);
  };

  return (
    <div className="flex h-screen bg-[#0F172A] text-slate-100 overflow-hidden font-sans">
      {/* Sidebar toggle for responsive layouts */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="fixed bottom-4 left-4 z-50 p-3 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg transition-transform hover:scale-105 md:hidden"
      >
        {sidebarOpen ? <SidebarClose className="w-5 h-5" /> : <SidebarOpen className="w-5 h-5" />}
      </button>

      {/* Main Sidebar Panel Component */}
      <div className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} fixed md:static inset-y-0 left-0 z-40 transition-transform duration-300 md:translate-x-0`}>
        <Sidebar
          technologies={technologies}
          activeTechId={activeTechId}
          setActiveTechId={(id) => {
            setActiveTechId(id);
            setLessonTab('theory');
          }}
          activeLessonKey={activeLessonKey}
          setActiveLessonKey={(key) => {
            setActiveLessonKey(key);
            setLessonTab('theory');
          }}
          activeMode={activeMode}
          setActiveMode={setActiveMode}
          completedLessons={completedLessons}
        />
      </div>

      {/* Master Content Area Wrapper */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Universal Top Branding Navbar */}
        <header className="h-16 flex items-center justify-between px-6 border-b border-slate-700/50 bg-[#1E293B] shrink-0">
          <div className="flex items-center gap-4">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-blue-600 font-bold text-white shadow-lg shadow-blue-500/20">ES</div>
            <h1 className="text-base font-semibold tracking-tight uppercase tracking-widest text-slate-300 flex items-center gap-2">
              <span>Engineering Sandbox</span>
              <span className="text-slate-500 font-normal">/</span>
              <span className="text-blue-400 capitalize">{activeTech.name}</span>
            </h1>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 px-3 py-1 bg-slate-800 rounded-full border border-slate-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse"></span>
              <span className="text-xs font-mono text-slate-400 uppercase tracking-tighter">Status: Connected</span>
            </div>
            <div className="w-px h-6 bg-slate-700"></div>
            <div className="text-slate-400 font-mono text-xs">Progress: {progressPercent}%</div>
            
            <button
              onClick={() => handleAskMentor('General conceptual support requested')}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600/10 hover:bg-blue-600 border border-blue-500/30 rounded-lg text-xs font-medium text-blue-400 hover:text-white transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-400 hover:text-white animate-pulse" />
              <span>Ask AI Mentor</span>
            </button>
          </div>
        </header>

        {/* Dynamic Mode Renderer */}
        <main className="flex-1 overflow-hidden p-6">
          {activeMode === 'lessons' ? (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 h-full overflow-hidden">
              {/* Left Column: Interactive Lesson Manual */}
              <div className="h-full overflow-hidden">
                <LessonViewer
                  lesson={activeLesson}
                  technologyName={activeTech.name}
                  completed={!!completedLessons[`${activeTechId}-${activeLessonKey}`]}
                  onStartSimulation={() => setLessonTab('terminal')}
                  activeTab={lessonTab}
                  setActiveTab={setLessonTab}
                />
              </div>

              {/* Right Column: High-fidelity Terminal Simulator / Cluster Visualizer */}
              <div className="h-full overflow-hidden flex flex-col gap-4">
                {activeTechId === 'kubernetes' && (
                  <div className="h-[280px] min-h-[220px] shrink-0">
                    <ClusterVisualizer
                      objects={k8sObjects}
                      activeNamespace={activeNamespace}
                      onPodClick={(pod) => setSelectedPod(pod)}
                    />
                  </div>
                )}
                <div className="flex-1 min-h-0">
                  <TerminalSimulator
                    technologyId={activeTechId}
                    technologyName={activeTech.name}
                    activeLessonKey={activeLessonKey}
                    lesson={activeLesson}
                    onLessonComplete={handleLessonComplete}
                    onAskMentor={handleAskMentor}
                    objects={k8sObjects}
                    setObjects={setK8sObjects}
                    manifests={manifests}
                    setManifests={setManifests}
                    activeNamespace={activeNamespace}
                    setActiveNamespace={setActiveNamespace}
                  />
                </div>
              </div>
            </div>
          ) : activeMode === 'interview' ? (
            <div className="h-full">
              <InterviewPrep technology={activeTech} />
            </div>
          ) : (
            <div className="h-full">
              <RepoGenerator technologies={technologies} activeTech={activeTech} />
            </div>
          )}
        </main>
      </div>

      {/* AI Mentor Chat Drawer Drawer */}
      {showChatDrawer && (
        <div className="fixed inset-y-0 right-0 w-96 z-50 bg-[#0F172A] border-l border-slate-800 shadow-2xl flex flex-col justify-between animate-slide-in">
          {/* Drawer Header */}
          <div className="p-4 bg-[#1E293B] border-b border-slate-800/60 flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <span className="font-mono text-xs font-bold text-slate-200 uppercase tracking-widest">AI Technical Mentor</span>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleResetChat}
                className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                title="Reset conversation"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setShowChatDrawer(false)}
                className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Drawer Scroll Chat history */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 font-sans text-xs bg-[#030712]">
            {chatHistory.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col space-y-1 ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest font-bold">
                  {msg.role === 'user' ? 'student' : 'staff educator'}
                </span>
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-tr-none shadow-lg shadow-blue-600/10'
                      : 'bg-[#1E293B] border border-slate-800 text-slate-200 rounded-tl-none'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {isChatLoading && (
              <div className="flex flex-col space-y-1 items-start">
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest font-bold">staff educator</span>
                <div className="bg-[#1E293B] border border-slate-800 px-3.5 py-2.5 rounded rounded-tl-none flex items-center space-x-1 text-xs text-slate-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce delay-100"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce delay-200"></span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Drawer Input */}
          <div className="p-3 bg-[#1E293B] border-t border-slate-800/60 flex items-center space-x-2 shrink-0">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendChatMessage()}
              placeholder="Ask me how to solve conflicts, debug logs..."
              className="flex-1 px-3 py-2 bg-[#0F172A] border border-slate-800 rounded text-xs text-white outline-none focus:border-blue-500 transition-colors"
            />
            <button
              onClick={sendChatMessage}
              disabled={isChatLoading || !chatInput.trim()}
              className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors disabled:opacity-40"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Interactive Kubernetes Pod Log Viewer Overlay */}
      {selectedPod && (
        <PodLogViewer
          pod={selectedPod}
          onClose={() => setSelectedPod(null)}
        />
      )}
    </div>
  );
}
