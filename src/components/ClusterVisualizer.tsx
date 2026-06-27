import React from 'react';
import { Layers, Cpu, Network, Database, ShieldAlert, Sparkles, HelpCircle, Terminal } from 'lucide-react';

export interface K8sObject {
  id: string;
  name: string;
  type: 'Node' | 'Pod' | 'Service' | 'Deployment' | 'ConfigMap' | 'Secret';
  status: 'Running' | 'Pending' | 'CrashLoopBackOff' | 'Error' | 'Terminating' | 'Created' | 'Active';
  replicas?: { current: number; desired: number };
  image?: string;
  namespace?: string;
  details?: string;
  ready?: boolean;
}

interface ClusterVisualizerProps {
  objects: K8sObject[];
  activeNamespace?: string;
  onPodClick?: (pod: K8sObject) => void;
}

export default function ClusterVisualizer({ objects, activeNamespace = 'default', onPodClick }: ClusterVisualizerProps) {
  // Filter objects by namespace if applicable (Nodes are cluster-wide)
  const filteredObjects = objects.filter(
    obj => obj.type === 'Node' || !obj.namespace || obj.namespace === activeNamespace || activeNamespace === 'all'
  );

  const nodes = filteredObjects.filter(o => o.type === 'Node');
  const deployments = filteredObjects.filter(o => o.type === 'Deployment');
  const services = filteredObjects.filter(o => o.type === 'Service');
  const pods = filteredObjects.filter(o => o.type === 'Pod');
  const configMapsAndSecrets = filteredObjects.filter(o => o.type === 'ConfigMap' || o.type === 'Secret');

  const getStatusColor = (obj: K8sObject) => {
    if (obj.type === 'Pod' && obj.status === 'Running' && obj.ready === false) {
      return 'bg-amber-500/10 border-amber-550/40 text-amber-400 animate-pulse';
    }
    const status = obj.status;
    switch (status) {
      case 'Running':
      case 'Active':
        return 'bg-emerald-550 border-emerald-500 text-emerald-400';
      case 'Pending':
        return 'bg-amber-500/10 border-amber-550 text-amber-400 animate-pulse';
      case 'CrashLoopBackOff':
      case 'Error':
        return 'bg-rose-500/15 border-rose-500 text-rose-400 animate-pulse-fast';
      case 'Terminating':
        return 'bg-slate-700/50 border-slate-600 text-slate-400 animate-pulse';
      default:
        return 'bg-blue-500/10 border-blue-500/30 text-blue-400';
    }
  };

  const getStatusDot = (obj: K8sObject) => {
    if (obj.type === 'Pod' && obj.status === 'Running' && obj.ready === false) {
      return 'bg-amber-500';
    }
    const status = obj.status;
    switch (status) {
      case 'Running':
      case 'Active':
        return 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]';
      case 'Pending':
        return 'bg-amber-500 animate-ping';
      case 'CrashLoopBackOff':
      case 'Error':
        return 'bg-rose-500 animate-ping';
      case 'Terminating':
        return 'bg-slate-500';
      default:
        return 'bg-blue-500';
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#1E293B]/90 border border-slate-800/80 rounded overflow-hidden shadow-2xl text-slate-100 font-sans">
      {/* Visualizer Title Bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#1E293B] border-b border-slate-800/60 shrink-0">
        <div className="flex items-center space-x-2">
          <Layers className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-200">
            KUBERNETES LIVE TOPOLOGY MAP
          </span>
        </div>
        <div className="flex items-center space-x-2 px-2.5 py-0.5 bg-slate-800 border border-slate-700 rounded font-mono text-[10px] text-slate-400 uppercase tracking-widest">
          Namespace: <span className="text-emerald-400 font-bold ml-1">{activeNamespace}</span>
        </div>
      </div>

      {/* Main Grid Map Canvas */}
      <div className="flex-1 p-4 overflow-y-auto space-y-6 bg-[#0B0F19] min-h-0 relative select-none">
        {/* SVG Flow Connections Overlay in background */}
        <div className="absolute inset-0 pointer-events-none opacity-20">
          <svg className="w-full h-full">
            {/* Draw connectors from Services to Pods */}
            {services.map((svc, sIdx) =>
              pods.map((pod, pIdx) => (
                <line
                  key={`link-${svc.id}-${pod.id}-${sIdx}-${pIdx}`}
                  x1={`${20 + (sIdx % 3) * 30}%`}
                  y1="25%"
                  x2={`${15 + (pIdx % 4) * 25}%`}
                  y2="60%"
                  stroke="#10B981"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  className="animate-[dash_10s_linear_infinite]"
                />
              ))
            )}
            {/* Draw connectors from Deployments to Pods */}
            {deployments.map((dep, dIdx) =>
              pods.map((pod, pIdx) => (
                <line
                  key={`dep-link-${dep.id}-${pod.id}`}
                  x1={`${10 + (dIdx % 2) * 50}%`}
                  y1="45%"
                  x2={`${15 + (pIdx % 4) * 25}%`}
                  y2="60%"
                  stroke="#3B82F6"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
              ))
            )}
          </svg>
        </div>

        {/* 1. Cluster Nodes (Worker Hardware Layer) */}
        <div className="space-y-2 relative z-10">
          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block font-mono">
            Nodes Layer (Infrastructure)
          </span>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {nodes.length === 0 ? (
              <div className="p-3 border border-dashed border-slate-800 rounded text-center text-xs text-slate-500 font-mono">
                No active cluster nodes detected. Switch to minikube or start the cluster.
              </div>
            ) : (
              nodes.map(node => (
                <div
                  key={node.id}
                  className="p-3 bg-slate-900/80 border border-slate-800 rounded flex items-center justify-between"
                >
                  <div className="flex items-center space-x-2.5">
                    <div className="p-1.5 bg-blue-500/10 border border-blue-500/20 rounded text-blue-400">
                      <Cpu className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white font-mono">{node.name}</h4>
                      <p className="text-[10px] text-slate-500 font-mono">IP: {node.details || '10.96.0.1'}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-[10px] font-mono font-bold text-emerald-400">READY</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 2. Services Layer (Networking & Routing ingress) */}
        <div className="space-y-2 relative z-10">
          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block font-mono">
            Services Layer (Routing / Load Balancers)
          </span>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {services.length === 0 ? (
              <div className="p-3 border border-dashed border-slate-800/40 rounded text-center text-xs text-slate-600 font-mono">
                No Services configured. Expose deployments to route traffic.
              </div>
            ) : (
              services.map(svc => (
                <div
                  key={svc.id}
                  className="p-3 bg-emerald-950/10 border border-emerald-900/30 rounded flex items-center justify-between hover:border-emerald-500/30 transition-all"
                >
                  <div className="flex items-center space-x-2.5">
                    <div className="p-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded text-emerald-400">
                      <Network className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white font-mono">{svc.name}</h4>
                      <p className="text-[10px] text-slate-500 font-mono">Port: {svc.details || '80 -> 8080'}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"></span>
                    <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wide">ACTIVE</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 3. Deployments Controller Layer */}
        <div className="space-y-2 relative z-10">
          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block font-mono">
            Deployments Layer (State Managers)
          </span>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {deployments.length === 0 ? (
              <div className="p-3 border border-dashed border-slate-800/40 rounded text-center text-xs text-slate-600 font-mono">
                No active deployments. Create one to scale Pods.
              </div>
            ) : (
              deployments.map(dep => (
                <div
                  key={dep.id}
                  className="p-3 bg-blue-950/10 border border-blue-900/30 rounded flex items-center justify-between hover:border-blue-500/30 transition-all"
                >
                  <div className="flex items-center space-x-2.5">
                    <div className="p-1.5 bg-blue-500/10 border border-blue-500/20 rounded text-blue-400">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white font-mono">{dep.name}</h4>
                      <p className="text-[10px] text-slate-500 font-mono truncate max-w-[130px]">Img: {dep.image || 'nginx'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-blue-400">
                      {dep.replicas?.current}/{dep.replicas?.desired} UP
                    </span>
                    <span className="text-[9px] block text-slate-500 font-mono uppercase font-bold">REPLICAS</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 4. Pods Layer (Compute workload workloads) */}
        <div className="space-y-2 relative z-10">
          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block font-mono">
            Pods Layer (Application Containers)
          </span>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {pods.length === 0 ? (
              <div className="col-span-full p-4 border border-dashed border-slate-800/50 rounded text-center text-xs text-slate-500 font-mono">
                No pods running in the current namespace scope. Run kubectl run or apply manifests.
              </div>
            ) : (
              pods.map(pod => (
                <div
                  key={pod.id}
                  onClick={() => onPodClick?.(pod)}
                  className={`p-3 rounded border transition-all duration-300 relative overflow-hidden flex flex-col justify-between h-[85px] group select-none ${
                    onPodClick ? 'cursor-pointer hover:scale-[1.03] active:scale-[0.98] hover:border-slate-500/50 hover:shadow-lg' : ''
                  } ${getStatusColor(
                    pod
                  )}`}
                  title={onPodClick ? 'Click to inspect container logs' : undefined}
                >
                  {/* Flashing red warning icon if crashing, or small terminal logs icon on hover */}
                  {pod.status === 'CrashLoopBackOff' || pod.status === 'Error' ? (
                    <div className="absolute top-1.5 right-1.5 text-rose-500 animate-pulse flex items-center space-x-1 z-10">
                      <span className="text-[7px] font-mono font-bold uppercase tracking-tighter bg-rose-500/10 px-1 py-0.5 rounded border border-rose-500/20">LOGS</span>
                      <ShieldAlert className="w-3.5 h-3.5" />
                    </div>
                  ) : (
                    <div className="absolute top-1.5 right-1.5 text-slate-500 group-hover:text-emerald-400 transition-colors flex items-center space-x-1 z-10">
                      <span className="text-[7px] font-mono font-bold uppercase tracking-tighter opacity-0 group-hover:opacity-100 transition-opacity bg-emerald-500/10 px-1 py-0.5 rounded border border-emerald-500/20 text-emerald-400">LOGS</span>
                      <Terminal className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100" />
                    </div>
                  )}

                  <div className="flex items-start justify-between">
                    <div className="truncate pr-8">
                      <h4 className="text-xs font-bold font-mono text-white truncate" title={pod.name}>
                        {pod.name}
                      </h4>
                      <p className="text-[9px] text-slate-400 truncate max-w-[110px] font-mono mt-0.5" title={pod.image}>
                        {pod.image || 'nginx'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/30">
                    <span className="text-[9px] font-mono uppercase tracking-tighter text-slate-400 font-bold">
                      {pod.type === 'Pod' ? (pod.ready ? '1/1 READY' : '0/1 READY') : pod.status}
                    </span>
                    <div className="flex items-center space-x-1.5">
                      <span className="text-[7px] font-mono font-bold tracking-tight text-slate-500 group-hover:text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        View Logs
                      </span>
                      <span className={`w-2 h-2 rounded-full ${getStatusDot(pod)}`}></span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 5. Auxiliary configs (ConfigMaps / Secrets) */}
        <div className="space-y-2 relative z-10">
          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block font-mono">
            Configuration & Secret Stores
          </span>
          <div className="flex flex-wrap gap-2">
            {configMapsAndSecrets.length === 0 ? (
              <span className="text-[10px] text-slate-600 font-mono italic">No Secrets or ConfigMaps instantiated.</span>
            ) : (
              configMapsAndSecrets.map(obj => (
                <div
                  key={obj.id}
                  className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded flex items-center space-x-2 text-[10px] font-mono hover:border-slate-700 transition-all"
                >
                  <Database className={`w-3.5 h-3.5 ${obj.type === 'Secret' ? 'text-amber-500' : 'text-blue-400'}`} />
                  <span className="text-slate-200 font-bold">{obj.name}</span>
                  <span className="text-slate-500 font-normal">({obj.type})</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Polish styles for dash links */}
      <style>{`
        @keyframes dash {
          to {
            stroke-dashoffset: -40;
          }
        }
        .animate-pulse-fast {
          animation: pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}</style>
    </div>
  );
}
