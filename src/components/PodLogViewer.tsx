import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Search, Play, Pause, Copy, Check, Download, 
  Terminal, ShieldAlert, Activity, FileText, Filter, Trash2
} from 'lucide-react';
import { K8sObject } from './ClusterVisualizer';

interface PodLogViewerProps {
  pod: K8sObject;
  onClose: () => void;
}

interface LogEntry {
  timestamp: string;
  stream: 'stdout' | 'stderr';
  message: string;
}

// Generate starting logs for different types of pods to provide contextual training content
function getInitialLogs(pod: K8sObject): LogEntry[] {
  const now = new Date();
  const logs: LogEntry[] = [];
  
  const minutesAgo = (m: number) => {
    const d = new Date(now.getTime() - m * 60 * 1000);
    return d.toISOString().replace('T', ' ').substring(0, 19);
  };

  // 1. Logger-pod (Missing environment variables scenario)
  if (pod.name === 'logger-pod' || pod.id.includes('logger')) {
    return [
      { timestamp: minutesAgo(5), stream: 'stdout', message: '🚀 Starting up logger-service version v1.0.0...' },
      { timestamp: minutesAgo(4.8), stream: 'stdout', message: '🔍 Environment check initiated...' },
      { timestamp: minutesAgo(4.5), stream: 'stderr', message: '⚠️  WARNING: DB_PORT was undefined. Falling back to default port 5432.' },
      { timestamp: minutesAgo(4.2), stream: 'stderr', message: '🛑 FATAL ERROR: Required environment variable "DB_HOST" is missing!' },
      { timestamp: minutesAgo(4.1), stream: 'stderr', message: '💥 Process exited with status code 1. Diagnostics dump:' },
      { timestamp: minutesAgo(4.0), stream: 'stderr', message: '   at bootstrap (/app/server.js:14:11)' },
      { timestamp: minutesAgo(4.0), stream: 'stderr', message: '   at Object.<anonymous> (/app/server.js:32:1)' },
      { timestamp: minutesAgo(3.8), stream: 'stdout', message: '🔄 Container restart initiated by Kubernetes supervisor (Restart count: 1)' },
      { timestamp: minutesAgo(3.5), stream: 'stdout', message: '🚀 Starting up logger-service version v1.0.0...' },
      { timestamp: minutesAgo(3.4), stream: 'stderr', message: '🛑 FATAL ERROR: Required environment variable "DB_HOST" is missing!' },
      { timestamp: minutesAgo(3.3), stream: 'stderr', message: '💥 Process exited with status code 1. Entering CrashLoopBackOff...' }
    ];
  }

  // 2. Broken-api (Liveness Probe Failures scenario)
  if (pod.name.includes('broken-api') || pod.id.includes('broken')) {
    return [
      { timestamp: minutesAgo(10), stream: 'stdout', message: '⚡ Microservice application listening on port 8080' },
      { timestamp: minutesAgo(9.8), stream: 'stdout', message: '📈 Healthcheck framework successfully registered at HTTP GET /health' },
      { timestamp: minutesAgo(9.5), stream: 'stdout', message: 'Connected to primary stateful cluster.' },
      { timestamp: minutesAgo(9.0), stream: 'stdout', message: '10.244.1.1 - - "GET / HTTP/1.1" 200 1204' },
      { timestamp: minutesAgo(8.0), stream: 'stdout', message: '10.244.1.1 - - "GET /api/v1/users HTTP/1.1" 200 4502' },
      { timestamp: minutesAgo(7.5), stream: 'stderr', message: '🔍 Kubelet livenessProbe checking GET /healthz...' },
      { timestamp: minutesAgo(7.5), stream: 'stderr', message: '🛑 127.0.0.1 - - "GET /healthz HTTP/1.1" 404 148 (Endpoint not configured)' },
      { timestamp: minutesAgo(7.0), stream: 'stderr', message: '⚠️  WARNING: Liveness probe failed. Received HTTP 404.' },
      { timestamp: minutesAgo(6.5), stream: 'stderr', message: '🔍 Kubelet livenessProbe checking GET /healthz...' },
      { timestamp: minutesAgo(6.5), stream: 'stderr', message: '🛑 127.0.0.1 - - "GET /healthz HTTP/1.1" 404 148' },
      { timestamp: minutesAgo(6.0), stream: 'stderr', message: '⚠️  WARNING: Liveness probe failed (Attempt 2/3).' },
      { timestamp: minutesAgo(5.5), stream: 'stderr', message: '🔍 Kubelet livenessProbe checking GET /healthz...' },
      { timestamp: minutesAgo(5.5), stream: 'stderr', message: '🛑 127.0.0.1 - - "GET /healthz HTTP/1.1" 404 148' },
      { timestamp: minutesAgo(5.0), stream: 'stderr', message: '💥 ERROR: Liveness probe failed 3 consecutive times. Kubelet is killing container.' },
      { timestamp: minutesAgo(4.8), stream: 'stdout', message: '📥 SIGTERM signal received. Gracing connections down...' },
      { timestamp: minutesAgo(4.5), stream: 'stdout', message: '🔄 Container restarted (Restart count: 4)' },
      { timestamp: minutesAgo(4.2), stream: 'stdout', message: '⚡ Microservice application listening on port 8080' }
    ];
  }

  // 3. Stuck-pod (Terminating scenario)
  if (pod.name.includes('stuck') || pod.status === 'Terminating') {
    return [
      { timestamp: minutesAgo(6), stream: 'stdout', message: '📦 Background jobs server operating smoothly.' },
      { timestamp: minutesAgo(5), stream: 'stdout', message: '⚙️  Processing 3 long-running compute jobs in parallel...' },
      { timestamp: minutesAgo(4), stream: 'stdout', message: '📥 Received SIGTERM from container host orchestration system.' },
      { timestamp: minutesAgo(3.8), stream: 'stdout', message: '⏳ Initiating graceful shutdown sequence. Waiting up to 30s...' },
      { timestamp: minutesAgo(3.5), stream: 'stdout', message: '💼 [Worker-1] Gracefully saving current compute states...' },
      { timestamp: minutesAgo(3.0), stream: 'stdout', message: '⏳ Shutdown check: 3 background tasks still in progress.' },
      { timestamp: minutesAgo(2.0), stream: 'stdout', message: '⏳ Shutdown check: 2 background tasks still in progress.' },
      { timestamp: minutesAgo(1.0), stream: 'stdout', message: '⏳ Shutdown check: 1 background task still in progress (Job ID: chunk-891a-f3).' },
      { timestamp: minutesAgo(0.5), stream: 'stderr', message: '⚠️  WARNING: Terminating duration threshold reached (30s limits exceeded)!' },
      { timestamp: minutesAgo(0.1), stream: 'stderr', message: '🛑 Process SIGKILL signal forced. Evicting container threads immediately.' }
    ];
  }

  // 4. Standard running pods (Deployments/Nginx/Node)
  if (pod.image?.includes('nginx')) {
    return [
      { timestamp: minutesAgo(8), stream: 'stdout', message: '10.244.2.32 - - "GET /index.html HTTP/1.1" 200 3426 "-" "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"' },
      { timestamp: minutesAgo(7.5), stream: 'stdout', message: '10.244.2.32 - - "GET /css/styles.css HTTP/1.1" 200 4531' },
      { timestamp: minutesAgo(7.0), stream: 'stdout', message: '10.244.2.14 - - "GET /api/v1/health HTTP/1.1" 200 15' },
      { timestamp: minutesAgo(6.5), stream: 'stdout', message: '10.244.2.14 - - "GET /api/v1/metrics HTTP/1.1" 200 1845' },
      { timestamp: minutesAgo(5.0), stream: 'stdout', message: '10.244.2.32 - - "GET /assets/logo.png HTTP/1.1" 200 95430' },
      { timestamp: minutesAgo(4.0), stream: 'stdout', message: '10.244.2.45 - - "GET /admin/dashboard HTTP/1.1" 403 241 (Permission denied)' },
      { timestamp: minutesAgo(3.0), stream: 'stdout', message: '10.244.2.14 - - "GET /api/v1/health HTTP/1.1" 200 15' },
      { timestamp: minutesAgo(1.5), stream: 'stdout', message: '10.244.2.89 - - "GET /static/bundle.js HTTP/1.1" 200 412903' }
    ];
  }

  // Generic backup logs
  return [
    { timestamp: minutesAgo(10), stream: 'stdout', message: `Initializing container runtime process inside namespace: ${pod.namespace || 'default'}` },
    { timestamp: minutesAgo(9), stream: 'stdout', message: `Pulled image successfully: "${pod.image || 'app-container:latest'}"` },
    { timestamp: minutesAgo(8.5), stream: 'stdout', message: 'Executing docker entrypoint startup scripts...' },
    { timestamp: minutesAgo(8), stream: 'stdout', message: 'Service bootstrap initiated. Binding telemetry ports...' },
    { timestamp: minutesAgo(7), stream: 'stdout', message: 'Ready to service incoming load balancer requests.' },
    { timestamp: minutesAgo(5), stream: 'stdout', message: `10.244.0.5 - - "GET /healthz HTTP/1.1" 200 OK` },
    { timestamp: minutesAgo(1), stream: 'stdout', message: 'Service heartbeat check: healthy. CPU usage: 4%, Memory usage: 48MB.' }
  ];
}

// Simulated real-time streaming additions
const ACCESS_LOG_TEMPLATES = [
  '10.244.2.15 - - "GET /api/v1/health HTTP/1.1" 200 15 "-" "kube-probe/1.24"',
  '10.244.2.112 - - "GET /api/v2/items?limit=20 HTTP/1.1" 200 1482 "-" "Axios/0.21.1"',
  '10.244.2.221 - - "POST /api/v1/auth/login HTTP/1.1" 201 120 "-" "Mozilla/5.0"',
  '10.244.2.98 - - "GET /static/chunks/main-ab534d.js HTTP/1.1" 200 48192 "-" "Chrome/109"',
  '10.244.2.15 - - "GET /api/v1/health HTTP/1.1" 200 15 "-" "kube-probe/1.24"'
];

const ERROR_LOG_TEMPLATES = [
  '⚠️  DB_CONNECTION: Retrying database socket bind pool... (Attempt 2/5)',
  '❌ REDIS_ERROR: Failed to update cache key "auth:session:9a11". Connection timed out.',
  '⚠️  RATE_LIMIT: Client IP 10.244.2.14 triggered API threshold. Throttling applied.',
  '❌ EXCEPTION: TypeError: Cannot read properties of undefined (reading \'id\') at /app/routes/user.js:29:43',
  '⚠️  RESOURCE_WARN: High microsecond delay in event loop dispatch (45.12ms).'
];

export default function PodLogViewer({ pod, onClose }: PodLogViewerProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [activeContainer, setActiveContainer] = useState<string>('main-app');
  const [activeStream, setActiveStream] = useState<'all' | 'stdout' | 'stderr'>('all');
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [wrapLines, setWrapLines] = useState<boolean>(true);
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  const logEndRef = useRef<HTMLDivElement>(null);

  // Initialize logs on load
  useEffect(() => {
    setLogs(getInitialLogs(pod));
  }, [pod]);

  // Simulate dynamic background traffic
  useEffect(() => {
    if (isPaused || pod.status === 'Terminating' || pod.status === 'CrashLoopBackOff' || pod.status === 'Error') {
      return;
    }

    const interval = setInterval(() => {
      const isError = Math.random() < 0.25;
      const templates = isError ? ERROR_LOG_TEMPLATES : ACCESS_LOG_TEMPLATES;
      const randomMsg = templates[Math.floor(Math.random() * templates.length)];
      
      const newEntry: LogEntry = {
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
        stream: isError ? 'stderr' : 'stdout',
        message: randomMsg
      };

      setLogs(prev => [...prev, newEntry]);
    }, 2800);

    return () => clearInterval(interval);
  }, [isPaused, pod]);

  // Scroll to bottom helper
  useEffect(() => {
    if (autoScroll && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  // Handle Copy to Clipboard
  const handleCopy = () => {
    const formattedLogs = filteredLogs
      .map(l => `[${l.timestamp}] [${l.stream.toUpperCase()}] ${l.message}`)
      .join('\n');
    
    navigator.clipboard.writeText(formattedLogs).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Handle Download Logs
  const handleDownload = () => {
    const formattedLogs = filteredLogs
      .map(l => `[${l.timestamp}] [${l.stream.toUpperCase()}] ${l.message}`)
      .join('\n');
    
    const blob = new Blob([formattedLogs], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `k8s-pod-${pod.name}-logs.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Helper to highlight search terms
  const highlightMessage = (msg: string, query: string) => {
    if (!query) return msg;
    const parts = msg.split(new RegExp(`(${query})`, 'gi'));
    return (
      <>
        {parts.map((part, i) => 
          part.toLowerCase() === query.toLowerCase() ? (
            <span key={i} className="bg-yellow-500/30 text-yellow-200 px-0.5 rounded font-bold">
              {part}
            </span>
          ) : (
            part
          )
        )}
      </>
    );
  };

  // Filter processes
  const filteredLogs = logs.filter(entry => {
    const streamMatches = activeStream === 'all' || entry.stream === activeStream;
    const searchMatches = !searchFilter || 
      entry.message.toLowerCase().includes(searchFilter.toLowerCase()) ||
      entry.timestamp.includes(searchFilter);
    return streamMatches && searchMatches;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm select-text">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-4xl h-[550px] bg-slate-900 border border-slate-800 rounded-lg shadow-2xl flex flex-col overflow-hidden text-slate-100 font-sans"
      >
        {/* Modal Window Titlebar */}
        <div className="flex items-center justify-between px-4 py-3 bg-slate-950/80 border-b border-slate-800 shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 bg-emerald-500/10 border border-emerald-500/25 rounded text-emerald-400">
              <Terminal className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
                  kubectl logs {pod.name}
                </h3>
                <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold uppercase ${
                  pod.status === 'Running' || pod.status === 'Active'
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-400 border border-rose-500/20 animate-pulse'
                }`}>
                  {pod.status}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                Namespace: <span className="text-slate-400">{pod.namespace || 'default'}</span> • Image: <span className="text-slate-400">{pod.image || 'nginx'}</span>
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1 bg-slate-800 hover:bg-slate-700/80 rounded transition-all text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar Section */}
        <div className="p-3 bg-slate-900 border-b border-slate-800 flex flex-col gap-3 shrink-0">
          {/* Top Line of Controls: Container and Stream select */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-1.5">
              <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest mr-1">
                Container:
              </span>
              <button
                onClick={() => setActiveContainer('main-app')}
                className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold uppercase transition-all border ${
                  activeContainer === 'main-app'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
                }`}
              >
                main-app
              </button>
              {pod.name.includes('db') || pod.name.includes('postgres') ? (
                <button
                  onClick={() => setActiveContainer('init-db')}
                  className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold uppercase transition-all border ${
                    activeContainer === 'init-db'
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  init-db
                </button>
              ) : (
                <button
                  onClick={() => setActiveContainer('istio-proxy')}
                  className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold uppercase transition-all border ${
                    activeContainer === 'istio-proxy'
                      ? 'bg-blue-500/10 border-blue-500/30 text-blue-400'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  istio-proxy
                </button>
              )}
            </div>

            {/* Stream selectors (stdout/stderr) */}
            <div className="flex items-center space-x-1">
              <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest mr-1.5">
                Stream:
              </span>
              <div className="bg-slate-950/50 p-0.5 border border-slate-800 rounded flex space-x-1">
                <button
                  onClick={() => setActiveStream('all')}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all ${
                    activeStream === 'all'
                      ? 'bg-slate-800 text-white font-extrabold'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setActiveStream('stdout')}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all ${
                    activeStream === 'stdout'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  stdout
                </button>
                <button
                  onClick={() => setActiveStream('stderr')}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all ${
                    activeStream === 'stderr'
                      ? 'bg-rose-500/15 text-rose-400'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  stderr
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Line of Controls: Search, Wrap, Scroll, Clear, Copy, Stream control */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/40">
            {/* Search Input */}
            <div className="flex-1 min-w-[200px] relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500">
                <Search className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                placeholder="Filter logs by keyword or timestamp..."
                value={searchFilter}
                onChange={e => setSearchFilter(e.target.value)}
                className="w-full pl-8 pr-3 py-1 bg-slate-950 border border-slate-800 rounded text-[11px] font-mono text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500/50"
              />
              {searchFilter && (
                <button
                  onClick={() => setSearchFilter('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[9px] font-mono text-slate-500 hover:text-slate-300 bg-slate-800 px-1 py-0.5 rounded"
                >
                  CLEAR
                </button>
              )}
            </div>

            {/* Utility Toggles */}
            <div className="flex items-center space-x-3 text-[10px] font-mono">
              <label className="flex items-center space-x-1.5 cursor-pointer select-none text-slate-400 hover:text-slate-200">
                <input
                  type="checkbox"
                  checked={wrapLines}
                  onChange={e => setWrapLines(e.target.checked)}
                  className="rounded border-slate-800 bg-slate-950 text-emerald-500 focus:ring-0 focus:ring-offset-0 w-3 h-3"
                />
                <span>Wrap</span>
              </label>

              <label className="flex items-center space-x-1.5 cursor-pointer select-none text-slate-400 hover:text-slate-200">
                <input
                  type="checkbox"
                  checked={autoScroll}
                  onChange={e => setAutoScroll(e.target.checked)}
                  className="rounded border-slate-800 bg-slate-950 text-emerald-500 focus:ring-0 focus:ring-offset-0 w-3 h-3"
                />
                <span>Autoscroll</span>
              </label>

              <div className="h-4 w-px bg-slate-800" />

              {/* Action Buttons */}
              <div className="flex items-center space-x-1.5">
                {/* Streaming toggle */}
                {pod.status !== 'Terminating' && pod.status !== 'CrashLoopBackOff' && pod.status !== 'Error' && (
                  <button
                    onClick={() => setIsPaused(!isPaused)}
                    title={isPaused ? 'Resume live streaming log updates' : 'Pause incoming log streams'}
                    className={`p-1.5 rounded transition-all border ${
                      isPaused 
                        ? 'bg-slate-800 border-slate-700 text-amber-500 hover:bg-slate-700' 
                        : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                    }`}
                  >
                    {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  </button>
                )}

                {/* Clear local logs view screen */}
                <button
                  onClick={() => setLogs([])}
                  title="Clear lines from standard display"
                  className="p-1.5 bg-slate-800 border border-slate-700 text-slate-400 hover:text-rose-400 hover:bg-slate-700 rounded transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>

                {/* Copy to clipboard */}
                <button
                  onClick={handleCopy}
                  title="Copy filtered logs to clipboard"
                  className="p-1.5 bg-slate-800 border border-slate-700 text-slate-400 hover:text-white hover:bg-slate-700 rounded transition-all flex items-center space-x-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span className="text-[9px] uppercase font-bold">{copied ? 'Copied' : 'Copy'}</span>
                </button>

                {/* Export / Download */}
                <button
                  onClick={handleDownload}
                  title="Download full log payload as a file"
                  className="p-1.5 bg-slate-800 border border-slate-700 text-slate-400 hover:text-white hover:bg-slate-700 rounded transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Console Log Screen */}
        <div className="flex-1 bg-[#090D16] p-4 overflow-auto min-h-0 select-text">
          <div className="font-mono text-[11px] leading-relaxed space-y-1">
            {filteredLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-500 space-y-2">
                <FileText className="w-8 h-8 opacity-40" />
                <p className="font-bold">No logs to display</p>
                <p className="text-[10px] text-center max-w-[280px]">
                  {searchFilter ? 'Try modifying your filter search query.' : 'This container has not emitted any outputs.'}
                </p>
              </div>
            ) : (
              filteredLogs.map((entry, idx) => (
                <div 
                  key={`${entry.timestamp}-${idx}`} 
                  className={`flex items-start ${wrapLines ? 'break-all' : 'whitespace-nowrap'}`}
                >
                  {/* Sequence line number */}
                  <span className="text-slate-600 text-right select-none w-8 shrink-0 mr-3 text-[10px]">
                    {idx + 1}
                  </span>
                  
                  {/* Timestamp */}
                  <span className="text-slate-500 select-none mr-3 text-[10px] shrink-0">
                    {entry.timestamp}
                  </span>

                  {/* Log stream marker */}
                  <span className={`select-none mr-2 font-bold shrink-0 text-[10px] ${
                    entry.stream === 'stderr' ? 'text-amber-500' : 'text-slate-600'
                  }`}>
                    [{entry.stream}]
                  </span>

                  {/* Message body */}
                  <span className={`flex-1 ${
                    entry.stream === 'stderr' 
                      ? 'text-rose-300 font-medium' 
                      : 'text-slate-300'
                  }`}>
                    {highlightMessage(entry.message, searchFilter)}
                  </span>
                </div>
              ))
            )}
            <div ref={logEndRef} />
          </div>
        </div>

        {/* Footer info/legend */}
        <div className="px-4 py-2 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between text-[9px] font-mono text-slate-500 shrink-0 select-none">
          <div className="flex items-center space-x-4">
            <span className="flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span>stdout = standard application outputs</span>
            </span>
            <span className="flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
              <span>stderr = diagnostic flags and errors</span>
            </span>
          </div>
          <div>
            Showing <span className="text-slate-300 font-bold">{filteredLogs.length}</span> of <span className="text-slate-300 font-bold">{logs.length}</span> entries
          </div>
        </div>
      </motion.div>
    </div>
  );
}
