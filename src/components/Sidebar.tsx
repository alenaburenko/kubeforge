import { Sparkles, Terminal, ShieldAlert, Award, FileSpreadsheet, Package, Layers, GitBranch, Share2, Container, Network, LogOut } from 'lucide-react';
import { Technology } from '../types';

interface SidebarProps {
  technologies: Technology[];
  activeTechId: string;
  setActiveTechId: (id: string) => void;
  activeLessonKey: string;
  setActiveLessonKey: (key: string) => void;
  activeMode: 'lessons' | 'interview' | 'export';
  setActiveMode: (mode: 'lessons' | 'interview' | 'export') => void;
  completedLessons: { [key: string]: boolean };
}

export default function Sidebar({
  technologies,
  activeTechId,
  setActiveTechId,
  activeLessonKey,
  setActiveLessonKey,
  activeMode,
  setActiveMode,
  completedLessons
}: SidebarProps) {
  const activeTech = technologies.find(t => t.id === activeTechId) || technologies[0];

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Container': return <Container className="w-4 h-4" />;
      case 'Network': return <Network className="w-4 h-4" />;
      case 'Package': return <Package className="w-4 h-4" />;
      case 'Layers': return <Layers className="w-4 h-4" />;
      case 'GitBranch': return <GitBranch className="w-4 h-4" />;
      case 'Terminal': return <Terminal className="w-4 h-4" />;
      case 'Share2': return <Share2 className="w-4 h-4" />;
      default: return <Terminal className="w-4 h-4" />;
    }
  };

  const handleResetEnvironment = () => {
    if (confirm("Are you sure you want to reset all bootcamp exercise flags and clear your progress certification?")) {
      localStorage.removeItem('sandbox_completed_lessons');
      window.location.reload();
    }
  };

  return (
    <div className="w-80 bg-[#0F172A] border-r border-slate-800/80 flex flex-col h-full text-slate-200">
      {/* Sidebar Header */}
      <div className="p-6 border-b border-slate-800/60 bg-[#1E293B]/40">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-blue-600/10 border border-blue-500/30 rounded text-blue-400">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-widest text-white leading-tight uppercase">Engineering Sandbox</h1>
            <span className="text-[10px] text-blue-400 font-mono font-bold uppercase tracking-wider">Technical Bootcamp v1.0</span>
          </div>
        </div>
      </div>

      {/* Select Technology Section */}
      <div className="p-4 border-b border-slate-800/60 bg-[#0F172A]">
        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2 font-mono">Select Technology</label>
        <div className="space-y-1">
          {technologies.map(tech => (
            <button
              key={tech.id}
              onClick={() => {
                setActiveTechId(tech.id);
                // Reset active lesson to first available key
                const keys = Object.keys(tech.lessons);
                if (keys.length > 0) {
                  setActiveLessonKey(keys[0]);
                }
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded text-xs font-semibold tracking-wide transition-all ${
                activeTechId === tech.id
                  ? 'bg-blue-600/10 text-blue-400 border border-blue-500/30 font-bold'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40 border border-transparent'
              }`}
            >
              <div className="flex items-center space-x-2">
                {getIcon(tech.icon)}
                <span>{tech.name}</span>
              </div>
              <span className="text-[10px] font-mono bg-[#1E293B] px-1.5 py-0.5 rounded text-slate-400 border border-slate-700">
                {Object.keys(tech.lessons).length} Ch
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Modes Toggles */}
      <div className="px-4 py-3 border-b border-slate-800/60 bg-[#0F172A]">
        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2 font-mono">Modes</label>
        <div className="grid grid-cols-3 gap-1 bg-slate-900/60 p-1 rounded border border-slate-800/60">
          <button
            onClick={() => setActiveMode('lessons')}
            className={`px-2 py-1.5 text-xs font-semibold rounded transition-all ${
              activeMode === 'lessons'
                ? 'bg-[#1E293B] text-white shadow border border-slate-700/50'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Practice
          </button>
          <button
            onClick={() => setActiveMode('interview')}
            className={`px-2 py-1.5 text-xs font-semibold rounded transition-all flex items-center justify-center space-x-1 ${
              activeMode === 'interview'
                ? 'bg-[#1E293B] text-white shadow border border-slate-700/50'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Sparkles className="w-3 h-3 text-blue-400" />
            <span>Interview</span>
          </button>
          <button
            onClick={() => setActiveMode('export')}
            className={`px-2 py-1.5 text-xs font-semibold rounded transition-all ${
              activeMode === 'export'
                ? 'bg-[#1E293B] text-white shadow border border-slate-700/50'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Export
          </button>
        </div>
      </div>

      {/* Chapters Roadmap List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeMode === 'lessons' ? (
          <>
            <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 pl-2">Path: /sandbox/{activeTech.id}/</div>
            <div className="space-y-1">
              {Object.keys(activeTech.lessons).map(lessonKey => {
                const lessonItem = activeTech.lessons[lessonKey];
                const keyCompleted = completedLessons[`${activeTechId}-${lessonKey}`];
                const isActive = activeLessonKey === lessonKey;

                return (
                  <button
                    key={lessonKey}
                    onClick={() => setActiveLessonKey(lessonKey)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded text-xs font-medium transition-all text-left ${
                      isActive
                        ? 'bg-[#1E293B] text-white border border-slate-700/60'
                        : keyCompleted
                        ? 'text-emerald-400 bg-emerald-500/5 hover:bg-emerald-500/10 rounded border border-emerald-500/10'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/30'
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className="font-mono text-[9px] text-slate-500 uppercase font-semibold">Chapter {lessonKey.split('-')[0]}</span>
                      <span className="capitalize text-slate-200 mt-0.5">{lessonKey.split('-').slice(1).join(' ') || lessonKey}</span>
                    </div>
                    {keyCompleted ? (
                      <svg className="w-4 h-4 ml-auto text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-700"></span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        ) : activeMode === 'interview' ? (
          <div className="p-2 space-y-3">
            <div className="p-4 bg-blue-950/20 border border-blue-900/40 rounded">
              <h3 className="text-xs font-bold text-white flex items-center space-x-1.5 uppercase tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                <span>AI Interview Mode</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                Test systems infrastructure design skills, diagnostics operations, and standard recovery mechanisms.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-2 space-y-3">
            <div className="p-4 bg-emerald-950/10 border border-emerald-900/20 rounded">
              <h3 className="text-xs font-bold text-white flex items-center space-x-1.5 uppercase tracking-wide">
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                <span>Workspace Config</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                Review and download the actual complete folder structure and operational shell scripts.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Sidebar Footer with Reset Action Button */}
      <div className="p-4 border-t border-slate-850 bg-[#1E293B]/20 flex flex-col gap-3">
        <button
          onClick={handleResetEnvironment}
          className="w-full py-2 bg-slate-850 hover:bg-slate-800 border border-slate-700/60 text-[10px] text-slate-300 font-mono rounded transition-colors uppercase tracking-widest"
        >
          Reset Environment
        </button>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">Workspace online</span>
          </div>
          <span className="text-[10px] font-mono text-slate-500">127.0.0.1:3000</span>
        </div>
      </div>
    </div>
  );
}
