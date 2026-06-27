import { CheckCircle, Clock, AlertTriangle, Play, CheckSquare } from 'lucide-react';
import { LessonStep } from '../types';

interface LessonViewerProps {
  lesson: LessonStep;
  technologyName: string;
  completed: boolean;
  onStartSimulation: () => void;
  activeTab: 'theory' | 'terminal';
  setActiveTab: (tab: 'theory' | 'terminal') => void;
}

export default function LessonViewer({
  lesson,
  technologyName,
  completed,
  onStartSimulation,
  activeTab,
  setActiveTab
}: LessonViewerProps) {
  return (
    <div className="flex flex-col h-full bg-[#1E293B] border border-slate-800/80 rounded overflow-hidden shadow-2xl text-slate-100">
      {/* Chapter Header */}
      <div className="p-6 border-b border-slate-800 bg-[#1E293B]/60 flex items-start justify-between">
        <div>
          <div className="flex items-center space-x-2 text-xs text-blue-400 font-mono font-bold uppercase tracking-widest">
            <span>{technologyName} Bootcamp</span>
            <span>•</span>
            <span>Chapter {lesson.title.split('-')[0]}</span>
          </div>
          <h2 className="text-lg font-bold mt-1 tracking-tight text-white capitalize uppercase tracking-wide">
            {lesson.title.split('-').slice(1).join(' ') || lesson.title}
          </h2>
          <p className="text-xs text-slate-400 mt-2 max-w-xl leading-relaxed">
            {lesson.description}
          </p>
        </div>
        <div className="flex flex-col items-end space-y-2">
          <div className="flex items-center space-x-1 px-2.5 py-1 bg-slate-800 border border-slate-750 rounded text-xs text-slate-300 font-medium font-mono">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>{lesson.duration}m duration</span>
          </div>
          {completed && (
            <span className="flex items-center space-x-1 px-2.5 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-400 rounded font-semibold font-mono uppercase tracking-widest">
              <CheckCircle className="w-3.5 h-3.5" />
              <span>Certified Complete</span>
            </span>
          )}
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-slate-800 bg-slate-950/20 px-6 shrink-0">
        <button
          onClick={() => setActiveTab('theory')}
          className={`px-4 py-3 text-xs font-bold uppercase tracking-widest border-b-2 transition-all ${
            activeTab === 'theory'
              ? 'border-blue-500 text-blue-400 bg-blue-950/10'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Lesson Manual & Drills
        </button>
        <button
          onClick={() => {
            setActiveTab('terminal');
            onStartSimulation();
          }}
          className={`px-4 py-3 text-xs font-bold uppercase tracking-widest border-b-2 transition-all flex items-center space-x-2 ${
            activeTab === 'terminal'
              ? 'border-emerald-500 text-emerald-400 bg-emerald-950/10'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Play className="w-3.5 h-3.5" />
          <span>Interactive Terminal</span>
        </button>
      </div>

      {/* Chapter Contents Scroll */}
      <div className="flex-1 p-6 overflow-y-auto space-y-6">
        {activeTab === 'theory' ? (
          <>
            {/* Objectives */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 font-mono mb-3">Objectives</h3>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {lesson.objectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start space-x-2.5 text-xs leading-relaxed text-slate-300">
                    <span className="flex-shrink-0 w-5 h-5 bg-blue-950/40 border border-blue-800 text-blue-400 text-[10px] rounded-full flex items-center justify-center font-mono font-bold mt-0.5">{idx + 1}</span>
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Prerequisites */}
            {lesson.prerequisites.length > 0 && (
              <div className="pt-4 border-t border-slate-800/60">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 font-mono mb-2">Prerequisites</h3>
                <div className="flex flex-wrap gap-2">
                  {lesson.prerequisites.map((prereq, idx) => (
                    <span key={idx} className="text-[10px] font-bold px-2.5 py-1 bg-slate-800/60 border border-slate-700/60 rounded text-slate-300 font-mono uppercase tracking-wide">
                      {prereq}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Structured Drill Commands Table */}
            <div className="pt-4 border-t border-slate-800/60">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 font-mono mb-3">CLI Drill Tasks</h3>
              <div className="space-y-4">
                {lesson.commands.map((cmd, idx) => (
                  <div key={idx} className="bg-slate-950 border border-slate-800/80 rounded overflow-hidden font-mono">
                    <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                      <span>Task {idx + 1}: {cmd.description}</span>
                      <span className="px-2 py-0.5 bg-blue-950/50 text-blue-400 border border-blue-800 rounded text-[10px] uppercase font-bold tracking-widest">Command</span>
                    </div>
                    <div className="p-4 bg-slate-950/80 flex items-center justify-between text-xs">
                      <code className="text-blue-400 select-all font-semibold">{cmd.command}</code>
                      <span className="text-[10px] text-slate-500 font-sans italic">Manually type this inside Terminal</span>
                    </div>
                    {cmd.expectedOutput && (
                      <div className="px-4 py-3 bg-[#0F172A] border-t border-slate-800/40 text-xs">
                        <span className="text-slate-500 font-bold block mb-1 uppercase tracking-widest text-[9px]">Expected Output:</span>
                        <pre className="text-emerald-400 whitespace-pre-wrap leading-relaxed font-mono">{cmd.expectedOutput}</pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Deep Explanation */}
            <div className="pt-6 border-t border-slate-800/60 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 font-mono">How It Works</h3>
              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/45 p-4 rounded border border-slate-800/60 font-sans">
                {lesson.explanation}
              </p>
            </div>

            {/* Common Mistakes */}
            {lesson.commonMistakes.length > 0 && (
              <div className="pt-6 border-t border-slate-800/60 bg-red-950/10 p-5 rounded border border-red-900/30">
                <h3 className="text-xs font-bold uppercase tracking-widest text-red-400 font-mono flex items-center space-x-1.5 mb-3">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <span>Common Mistakes</span>
                </h3>
                <ul className="space-y-2.5 text-xs text-slate-300">
                  {lesson.commonMistakes.map((mistake, idx) => (
                    <li key={idx} className="flex items-start space-x-2">
                      <span className="text-red-400 font-bold select-none">•</span>
                      <span>{mistake}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Cleanup Instructions */}
            <div className="pt-6 border-t border-slate-800/60 bg-yellow-950/10 p-5 rounded border border-yellow-900/20">
              <h3 className="text-xs font-bold uppercase tracking-widest text-yellow-500 font-mono mb-2">Cleanup Protocol</h3>
              <p className="text-xs text-slate-300 leading-relaxed font-mono bg-slate-950/30 p-3 rounded border border-yellow-900/10">
                {lesson.cleanup}
              </p>
            </div>

            {/* Secondary Practice Exercises */}
            {lesson.exercises.length > 0 && (
              <div className="pt-6 border-t border-slate-800/60">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 font-mono mb-3">Deliberate Muscle Exercises</h3>
                <ul className="space-y-2.5 text-xs text-slate-300">
                  {lesson.exercises.map((ex, idx) => (
                    <li key={idx} className="flex items-start space-x-2">
                      <CheckSquare className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                      <span>{ex}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Verification Checklist */}
            <div className="pt-6 border-t border-slate-800/60">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 font-mono mb-3">Verification Checklist</h3>
              <ul className="space-y-2.5">
                {lesson.verificationChecklist.map((item, idx) => (
                  <li key={idx} className="flex items-center space-x-2 text-xs text-slate-300">
                    <span className="w-4 h-4 rounded-full border border-emerald-500 flex items-center justify-center text-[10px] text-emerald-400 bg-emerald-950/20">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Run to start button */}
            <div className="pt-6 text-center">
              <button
                onClick={() => {
                  setActiveTab('terminal');
                  onStartSimulation();
                }}
                className="w-full md:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 font-bold uppercase tracking-widest text-xs rounded transition-colors shadow-lg hover:shadow-blue-600/10 flex items-center justify-center space-x-2"
              >
                <Play className="w-4 h-4" />
                <span>Launch Interactive Terminal & Start Drills</span>
              </button>
            </div>
          </>
        ) : (
          <div className="text-center py-20 text-slate-400 font-mono">
            <Play className="w-12 h-12 mx-auto text-emerald-400 opacity-60 animate-pulse mb-4" />
            <p className="uppercase tracking-widest text-xs font-bold text-slate-300">Interactive Terminal Active</p>
            <p className="text-[10px] text-slate-500 mt-2 font-medium">ENTER DIAGNOSTIC COMMANDS INSIDE THE TERMINAL INTERFACE ON THE RIGHT PANEL.</p>
          </div>
        )}
      </div>
    </div>
  );
}
