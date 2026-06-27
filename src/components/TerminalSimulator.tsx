import React, { useState, useRef, useEffect } from 'react';
import { 
  Terminal, Send, HelpCircle, RefreshCw, Sparkles, CheckCircle2, 
  FileCode, Play, Award, RotateCcw, Brain, ShieldAlert, CheckCircle, 
  ChevronRight, AlertTriangle, AlertCircle, Bookmark, BookmarkCheck,
  Activity, BookOpen, Clock, Heart, Star
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LessonStep, TerminalLine } from '../types';
import { K8sObject } from './ClusterVisualizer';
import { isCommandEquivalent } from '../utils/commandMatcher';

// Import our advanced simulation assets
import { 
  executeKubectl, 
  parseAndValidateYaml, 
  normalizeResourceKind 
} from '../simulation/k8sEngine';
import { 
  kubernetesScenarios 
} from '../simulation/scenarios';
import { 
  initialSpacedRepetitionCards 
} from '../simulation/spacedRepetitionData';
import { 
  ChallengeScenario, 
  SimulationState, 
  SpacedRepetitionCard,
  VerificationRule
} from '../simulation/types';

export const INCIDENT_MANIFESTS: Record<string, Record<string, string>> = {
  'scen-cpu-starvation': {
    'payment-processor.yaml': `apiVersion: v1
kind: Pod
metadata:
  name: payment-processor
  namespace: default
spec:
  containers:
  - name: batch-worker
    image: payment-app:v1.2
    resources:
      requests:
        cpu: 4000m
        memory: 512Mi
      limits:
        cpu: 4000m
        memory: 1Gi`
  },
  'scen-oomkilled': {
    'api-gateway.yaml': `apiVersion: v1
kind: Pod
metadata:
  name: api-gateway
  namespace: default
spec:
  containers:
  - name: gateway
    image: api-gateway:v3.0
    resources:
      requests:
        cpu: 100m
        memory: 64Mi
      limits:
        cpu: 200m
        memory: 128Mi`
  },
  'scen-imagepull': {
    'web-portal.yaml': `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-portal
  namespace: default
spec:
  replicas: 1
  selector:
    matchLabels:
      app: web-portal
  template:
    metadata:
      labels:
        app: web-portal
    spec:
      containers:
      - name: portal-web
        image: nginx:alpne`
  },
  'scen-readiness': {
    'order-service.yaml': `apiVersion: v1
kind: Pod
metadata:
  name: order-service-82b4
  namespace: default
  labels:
    app: order-service
spec:
  containers:
  - name: api
    image: order-api:v2.1
    readinessProbe:
      httpGet:
        path: /readiness
        port: 8080`
  },
  'scen-selector-mismatch': {
    'service.yaml': `apiVersion: v1
kind: Service
metadata:
  name: db-service
  namespace: default
spec:
  type: ClusterIP
  selector:
    app: db-helper
  ports:
  - port: 5432
    targetPort: 5432`
  },
  'scen-targetport-mismatch': {
    'dashboard-svc.yaml': `apiVersion: v1
kind: Service
metadata:
  name: dashboard-svc
  namespace: default
spec:
  type: NodePort
  selector:
    app: dashboard
  ports:
  - port: 80
    targetPort: 8`
  },
  'scen-coredns-outage': {},
  'scen-networkpolicy': {},
  'scen-pvc-pending': {
    'mysql-claim.yaml': `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: mysql-data-claim
  namespace: default
spec:
  storageClassName: premium-ssd-storage
  resources:
    requests:
      storage: 10Gi`
  },
  'scen-hpa-unknown': {
    'scalable-web.yaml': `apiVersion: apps/v1
kind: Deployment
metadata:
  name: scalable-web
  namespace: default
spec:
  replicas: 1
  selector:
    matchLabels:
      app: scalable-web
  template:
    metadata:
      labels:
        app: scalable-web
    spec:
      containers:
      - name: nginx
        image: nginx:alpine`
  },
  'scen-rbac-forbidden': {
    'rbac.yaml': `apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: pod-reader
  namespace: default
rules:
- apiGroups: [""]
  resources: ["pods"]
  verbs: ["list"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: collector-binding
  namespace: default
subjects:
- kind: ServiceAccount
  name: collector-sa
  namespace: default
roleRef:
  kind: Role
  name: pod-reader
  apiGroup: rbac.authorization.k8s.io`
  },
  'scen-rollout-stuck': {
    'payment-api.yaml': `apiVersion: apps/v1
kind: Deployment
metadata:
  name: payment-api
  namespace: default
spec:
  replicas: 1
  selector:
    matchLabels:
      app: payment-api
  template:
    metadata:
      labels:
        app: payment-api
    spec:
      containers:
      - name: payment-api
        image: payment-api:v2.5-broken`
  }
};

interface TerminalSimulatorProps {
  technologyId: string;
  technologyName: string;
  activeLessonKey: string;
  lesson: LessonStep;
  onLessonComplete: () => void;
  onAskMentor: (contextString: string) => void;
  // Simulated Kubernetes hooks
  objects?: K8sObject[];
  setObjects?: React.Dispatch<React.SetStateAction<K8sObject[]>>;
  manifests?: Record<string, string>;
  setManifests?: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  activeNamespace?: string;
  setActiveNamespace?: (ns: string) => void;
}

// Full-fidelity verification rules runner
function checkVerificationRule(rule: VerificationRule, state: SimulationState): boolean {
  try {
    const ns = rule.targetNamespace || state.currentNamespace;
    
    if (rule.type === 'resourceExists') {
      if (rule.targetKind === 'Pod') return state.pods.some(p => p.name.startsWith(rule.targetName) && p.namespace === ns);
      if (rule.targetKind === 'Service') return state.services.some(s => s.name === rule.targetName && s.namespace === ns);
      if (rule.targetKind === 'Deployment') return state.deployments.some(d => d.name === rule.targetName && d.namespace === ns);
      if (rule.targetKind === 'Secret') return state.secrets.some(s => s.name === rule.targetName && s.namespace === ns);
      if (rule.targetKind === 'ConfigMap') return state.configMaps.some(c => c.name === rule.targetName && c.namespace === ns);
      if (rule.targetKind === 'HPA') return state.hpas.some(h => h.name === rule.targetName && h.namespace === ns);
      if (rule.targetKind === 'PVC') return state.pvcs.some(p => p.name === rule.targetName && p.namespace === ns);
    }

    if (rule.type === 'resourceDoesNotExist') {
      if (rule.targetKind === 'Pod') return !state.pods.some(p => p.name.startsWith(rule.targetName) && p.namespace === ns);
      if (rule.targetKind === 'Service') return !state.services.some(s => s.name === rule.targetName && s.namespace === ns);
      if (rule.targetKind === 'Deployment') return !state.deployments.some(d => d.name === rule.targetName && d.namespace === ns);
      if (rule.targetKind === 'NetworkPolicy') return !state.networkPolicies.some(np => np.name === rule.targetName && np.namespace === ns);
    }

    if (rule.type === 'podStatus') {
      const pods = state.pods.filter(p => p.name.startsWith(rule.targetName) && p.namespace === ns);
      if (pods.length === 0) return false;
      return pods.every(p => p.status === rule.expectedValue);
    }

    if (rule.type === 'podReady') {
      const pods = state.pods.filter(p => p.name.startsWith(rule.targetName) && p.namespace === ns);
      if (pods.length === 0) return false;
      return pods.every(p => p.status === 'Running' && p.ready === true);
    }

    if (rule.type === 'replicasReady') {
      if (rule.targetKind === 'Deployment') {
        const dep = state.deployments.find(d => d.name === rule.targetName && d.namespace === ns);
        if (!dep) return false;
        return dep.replicas === dep.desiredReplicas && dep.status === 'Active';
      }
    }

    if (rule.type === 'fieldEquals') {
      let target: any = null;
      if (rule.targetKind === 'Pod') {
        target = state.pods.find(p => p.name.startsWith(rule.targetName) && p.namespace === ns);
      } else if (rule.targetKind === 'Deployment') {
        target = state.deployments.find(d => d.name === rule.targetName && d.namespace === ns);
      } else if (rule.targetKind === 'Service') {
        target = state.services.find(s => s.name === rule.targetName && s.namespace === ns);
      } else if (rule.targetKind === 'Secret') {
        target = state.secrets.find(s => s.name === rule.targetName && s.namespace === ns);
      } else if (rule.targetKind === 'RoleBinding') {
        const rb = state.rbac.roleBindings.find(b => b.name === rule.targetName && b.namespace === ns);
        if (rb) {
          target = { ...rb, status: 'Active' };
        }
      } else if (rule.targetKind === 'HPA') {
        target = state.hpas.find(h => h.name === rule.targetName && h.namespace === ns);
      } else if (rule.targetKind === 'PVC') {
        target = state.pvcs.find(p => p.name === rule.targetName && p.namespace === ns);
      }

      if (!target) return false;

      if (rule.fieldPath) {
        const parts = rule.fieldPath.split('.');
        let current = target;
        for (const part of parts) {
          if (current === undefined || current === null) return false;
          if (/^\d+$/.test(part)) {
            current = current[parseInt(part, 10)];
          } else {
            current = current[part];
          }
        }
        return String(current) === String(rule.expectedValue);
      }
    }

    if (rule.type === 'serviceHasEndpoints') {
      const svc = state.services.find(s => s.name === rule.targetName && s.namespace === ns);
      if (!svc) return false;
      const matchingPods = state.pods.filter(p => {
        if (p.namespace !== ns) return false;
        return Object.entries(svc.selector).every(([k, v]) => p.labels[k] === v);
      });
      return matchingPods.length > 0 && matchingPods.every(p => p.status === 'Running' && p.ready === true);
    }

    if (rule.type === 'environmentVariableExists') {
      const dep = state.deployments.find(d => d.name === rule.targetName && d.namespace === ns);
      if (!dep) return false;
      const pathParts = rule.fieldPath?.split('.') || [];
      const containerIdx = pathParts[1] ? parseInt(pathParts[1], 10) : 0;
      const container = dep.containers[containerIdx];
      if (!container) return false;
      
      if (rule.expectedValue) {
        const [k, v] = Object.entries(rule.expectedValue)[0];
        if (container.env) {
          return container.env[k] === v;
        }
        if (container.envFromSecret) {
          return container.envFromSecret.some(ef => ef.envVarName === k && ef.secretName === v);
        }
      }
      return false;
    }

    if (rule.type === 'hpaConfigured') {
      const hpa = state.hpas.find(h => h.name === rule.targetName && h.namespace === ns);
      if (!hpa) return false;
      if (rule.fieldPath === 'minReplicas') return hpa.minReplicas === rule.expectedValue;
      if (rule.fieldPath === 'maxReplicas') return hpa.maxReplicas === rule.expectedValue;
      if (rule.fieldPath === 'targetCPU') return hpa.targetCPU === rule.expectedValue;
      return true;
    }

    if (rule.type === 'pvcBound') {
      const pvc = state.pvcs.find(p => p.name === rule.targetName && p.namespace === ns);
      if (!pvc) return false;
      return pvc.status === 'Bound';
    }

    if (rule.type === 'rolloutHealthy') {
      const dep = state.deployments.find(d => d.name === rule.targetName && d.namespace === ns);
      if (!dep) return false;
      return dep.replicas === dep.desiredReplicas && dep.status === 'Active' && !state.pods.some(p => p.name.startsWith(rule.targetName) && p.status !== 'Running');
    }

    if (rule.type === 'dnsResolvable') {
      return state.dnsServerActive;
    }

    if (rule.type === 'commandWasExecuted') {
      return state.executedCommands.some(c => c.includes(rule.targetName));
    }

  } catch (e) {
    console.error(e);
  }
  return false;
}

export default function TerminalSimulator({
  technologyId,
  technologyName,
  activeLessonKey,
  lesson,
  onLessonComplete,
  onAskMentor,
  objects = [],
  setObjects,
  manifests = {},
  setManifests,
  activeNamespace = 'default',
  setActiveNamespace
}: TerminalSimulatorProps) {
  // Navigation tabs: 'drills' (Lessons), 'srs' (Command Memory), 'incidents' (Incident Lab)
  const [activeTab, setActiveTab] = useState<'drills' | 'srs' | 'incidents'>('drills');

  // Core CLI Drills State
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<TerminalLine[]>([
    { type: 'system', text: `=== INTERNAL BOOTCAMP SYSTEM ENGINE ACTIVE ===` },
    { type: 'system', text: `Workstation: dev-sandbox-macbook-pro.local` },
    { type: 'system', text: `Target technology: ${technologyName}` },
    { type: 'system', text: `Active chapter: ${lesson.title}` },
    { type: 'system', text: `------------------------------------------------` },
    { type: 'output', text: `Ready for hands-on drills. Review the guide, manually type the first command, and press Enter.` }
  ]);
  const [commandStep, setCommandStep] = useState(0);
  const [isChallengeMode, setIsChallengeMode] = useState(false);
  const [challengeStep, setChallengeStep] = useState(0);
  const [challengeCompleted, setChallengeCompleted] = useState(false);
  const [showPasteWarning, setShowPasteWarning] = useState(false);

  // Editor toggle state for YAML manifests inside 'drills' mode
  const [editorTab, setEditorTab] = useState<'terminal' | 'editor'>('terminal');
  const [editorFile, setEditorFile] = useState<string>('');

  const terminalEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Spaced Repetition (Command Memory) State
  const [cards, setCards] = useState<SpacedRepetitionCard[]>(() => {
    const saved = localStorage.getItem('sandbox_srs_cards');
    return saved ? JSON.parse(saved) : initialSpacedRepetitionCards;
  });
  const [srsIndex, setSrsIndex] = useState(0);
  const [srsInput, setSrsInput] = useState('');
  const [srsChecked, setSrsChecked] = useState(false);
  const [srsIsCorrect, setSrsIsCorrect] = useState<boolean | null>(null);
  const [srsShowExplanation, setSrsShowExplanation] = useState(false);
  const [srsStreak, setSrsStreak] = useState(0);

  // Incident Lab State
  const [activeIncident, setActiveIncident] = useState<ChallengeScenario | null>(null);
  const [incidentState, setIncidentState] = useState<SimulationState | null>(null);
  const [incidentHistory, setIncidentHistory] = useState<TerminalLine[]>([]);
  const [incidentInput, setIncidentInput] = useState('');
  const [incidentScore, setIncidentScore] = useState(100);
  const [incidentCompleted, setIncidentCompleted] = useState(false);
  const [diagnosticRun, setDiagnosticRun] = useState<Record<string, boolean>>({}); // Tracking did they describe/logs before fixing
  const [safetyViolations, setSafetyViolations] = useState<string[]>([]);
  
  // MCQ state for active incident post-mortem
  const [mcqSelected, setMcqSelected] = useState<number | null>(null);
  const [mcqAnswered, setMcqAnswered] = useState(false);
  const [mcqCorrect, setMcqCorrect] = useState<boolean | null>(null);

  // Persist spaced repetition cards
  useEffect(() => {
    localStorage.setItem('sandbox_srs_cards', JSON.stringify(cards));
  }, [cards]);

  // Pre-select first available manifest file on lesson change
  const manifestFiles = Object.keys(manifests);
  useEffect(() => {
    if (manifestFiles.length > 0) {
      setEditorFile(manifestFiles[0]);
    } else {
      setEditorFile('');
    }
  }, [activeLessonKey, manifests]);

  // Handle active lesson transition reboots
  useEffect(() => {
    setHistory([
      { type: 'system', text: `=== WORKSPACE CONTEXT SHIFT ===` },
      { type: 'system', text: `Active chapter: ${lesson.title}` },
      { type: 'system', text: `------------------------------------------------` },
      { type: 'output', text: `New context loaded. Type the command manually to build muscle memory.` }
    ]);
    setCommandStep(0);
    setIsChallengeMode(false);
    setChallengeStep(0);
    setChallengeCompleted(false);
    setInput('');
  }, [lesson]);

  // Scroll terminal automatically
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, incidentHistory]);

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    setShowPasteWarning(true);
    if (activeTab === 'drills') {
      setHistory(prev => [
        ...prev,
        { type: 'error', text: '🛑 Staff Engineer Rule: NO copy-pasting allowed in this bootcamp! Manually type the instruction to program your muscle memory.' }
      ]);
    } else {
      setIncidentHistory(prev => [
        ...prev,
        { type: 'error', text: '🛑 Staff Engineer Rule: NO copy-pasting allowed in this bootcamp! Manually type the instruction to program your muscle memory.' }
      ]);
    }
    setTimeout(() => setShowPasteWarning(false), 3000);
  };

  // Convert active incident simulation state into flat K8sObjects list for ClusterVisualizer
  const syncIncidentToVisualizer = (simState: SimulationState) => {
    if (!setObjects) return;
    const flatList: K8sObject[] = [];

    // Worker Node
    simState.nodes.forEach(node => {
      flatList.push({
        id: `node-${node.name}`,
        name: node.name,
        type: 'Node',
        status: node.status === 'Ready' ? 'Running' : 'Error',
        details: node.details
      });
    });

    // Deployments
    simState.deployments.forEach(dep => {
      flatList.push({
        id: `dep-${dep.name}`,
        name: dep.name,
        type: 'Deployment',
        status: dep.status === 'Active' ? 'Active' : 'Error',
        replicas: { current: dep.replicas, desired: dep.desiredReplicas },
        image: dep.image,
        namespace: dep.namespace
      });
    });

    // Services
    simState.services.forEach(svc => {
      flatList.push({
        id: `svc-${svc.name}`,
        name: svc.name,
        type: 'Service',
        status: 'Active',
        namespace: svc.namespace,
        details: svc.ports.map(p => `${p.port}:${p.targetPort}`).join(',')
      });
    });

    // Pods
    simState.pods.forEach(pod => {
      flatList.push({
        id: `pod-${pod.name}`,
        name: pod.name,
        type: 'Pod',
        status: pod.status as any,
        image: pod.image,
        namespace: pod.namespace,
        details: pod.message,
        ready: pod.ready
      });
    });

    // ConfigMaps
    simState.configMaps.forEach(cm => {
      flatList.push({
        id: `cm-${cm.name}`,
        name: cm.name,
        type: 'ConfigMap',
        status: 'Active',
        namespace: cm.namespace
      });
    });

    // Secrets
    simState.secrets.forEach(sec => {
      flatList.push({
        id: `sec-${sec.name}`,
        name: sec.name,
        type: 'Secret',
        status: 'Active',
        namespace: sec.namespace
      });
    });

    setObjects(flatList);
  };

  // Launch simulated Incident Lab
  const launchIncident = (incident: ChallengeScenario) => {
    setActiveIncident(incident);
    setIncidentCompleted(false);
    setIncidentScore(100);
    setSafetyViolations([]);
    setMcqSelected(null);
    setMcqAnswered(false);
    setMcqCorrect(null);
    setDiagnosticRun({});

    // Clone initial topology state from scenario
    const clonedState = JSON.parse(JSON.stringify(incident.initialState)) as SimulationState;
    setIncidentState(clonedState);
    
    // Set active namespace
    if (setActiveNamespace) {
      setActiveNamespace(clonedState.currentNamespace);
    }

    if (setManifests) {
      setManifests(INCIDENT_MANIFESTS[incident.id] || {});
    }

    setIncidentHistory([
      { type: 'system', text: `=== SIMULATED SANDBOX BOOTED: ${incident.title} ===` },
      { type: 'system', text: `Difficulty: ${incident.difficulty.toUpperCase()} | SLA Target: ${getSlaTargetForDifficulty(incident.difficulty)}` },
      { type: 'system', text: `Symptom Alert: ${incident.symptoms.join(', ')}` },
      { type: 'system', text: `----------------------------------------------------------` },
      { type: 'output', text: `Your operational terminal is now connected to the faulty cluster. Use kubectl to diagnose and fix it.` }
    ]);

    // Synchronize to visualizer graph
    syncIncidentToVisualizer(clonedState);
  };

  const getSlaTargetForDifficulty = (diff: string) => {
    const d = diff.toLowerCase();
    if (d === 'easy') return '15 minutes (Next Business Day)';
    if (d === 'medium') return '4 hours (Same Business Day)';
    if (d === 'hard') return '1 hour (Production Sev-1)';
    return '30 minutes (Severity-1 SLA)';
  };

  // Quit incident lab session
  const exitIncidentLab = () => {
    setActiveIncident(null);
    setIncidentState(null);
    setIncidentHistory([]);
    
    // Restore normal lesson objects
    if (setObjects) {
      setObjects([]);
    }
  };

  // Execute Kubectl commands against simulation engine inside Incident Labs
  const handleIncidentCommand = (cmdText: string) => {
    const trimmed = cmdText.trim();
    if (!trimmed) return;
    if (!activeIncident || !incidentState) return;

    const currentLines: TerminalLine[] = [...incidentHistory, { type: 'input', text: trimmed }];

    if (trimmed === 'clear') {
      setIncidentHistory([]);
      setIncidentInput('');
      return;
    }

    if (trimmed === 'help') {
      setIncidentHistory([
        ...currentLines,
        { type: 'output', text: 'Available incident response commands:' },
        { type: 'output', text: '  clear          - Clear terminal history screen' },
        { type: 'output', text: '  exit           - Exit active incident sandbox' },
        { type: 'output', text: '  kubectl ...    - Run core kubernetes operations' }
      ]);
      setIncidentInput('');
      return;
    }

    if (trimmed === 'exit') {
      exitIncidentLab();
      return;
    }

    // Safety and Diagnostics auditing
    const tokens = trimmed.split(/\s+/);
    const action = tokens[1];

    const isDiagnostic = ['get', 'describe', 'logs', 'top', 'auth'].includes(action);
    const isDestructive = ['delete'].includes(action);

    // Track diagnostics run for this session
    if (isDiagnostic) {
      setDiagnosticRun(prev => ({ ...prev, [action]: true }));
      setIncidentScore(prev => Math.min(110, prev + 2));
    }

    // Audit safety violations (e.g. running force delete before logs or describe)
    if (isDestructive && (trimmed.includes('--force') || trimmed.includes('grace-period=0'))) {
      const hasCheckedLogs = diagnosticRun['logs'] || diagnosticRun['describe'];
      if (!hasCheckedLogs) {
        setIncidentScore(prev => Math.max(10, prev - 15));
        setSafetyViolations(prev => [...prev, `Destructive 'kubectl delete --force' issued without checking logs/describe context!`]);
        currentLines.push({ type: 'error', text: `🚨 SAFETY VIOLATION DETECTED: Running force delete without analyzing pod descriptors/logs. SLA Score penalized!` });
      }
    }

    // Run core engine execution
    const response = executeKubectl(trimmed, incidentState, manifests);
    
    // Output response to terminal
    if (response.isSuccess) {
      currentLines.push({ type: 'success', text: response.output });
    } else {
      currentLines.push({ type: 'error', text: response.output });
    }

    // If state update was emitted by the mutation, apply and sync
    if (response.stateUpdate) {
      const nextState = {
        ...incidentState,
        ...response.stateUpdate
      } as SimulationState;
      setIncidentState(nextState);
      syncIncidentToVisualizer(nextState);

      // Evaluate verification rules for the scenario!
      let allPassed = true;

      activeIncident.verificationRules.forEach(rule => {
        const passed = checkVerificationRule(rule, nextState);
        if (!passed) allPassed = false;
      });

      // Check if all rules are satisfied!
      if (allPassed && !incidentCompleted) {
        setIncidentCompleted(true);
        currentLines.push({ type: 'system', text: `----------------------------------------------------------` });
        currentLines.push({ type: 'system', text: `🏆 VERIFICATION CHECKLIST: ALL GREEN. PRODUCTION INCIDENT RESOLVED!` });
        currentLines.push({ type: 'success', text: `Cluster metrics successfully stabilized within target limits.` });
        currentLines.push({ type: 'system', text: `Post-Mortem report unlocked below. Complete the questionnaire to close the SLA certificate.` });
      }
    }

    setIncidentHistory(currentLines);
    setIncidentInput('');
  };

  // Submit Spaced Repetition Flashcard answer
  const handleSrsSubmit = () => {
    const card = cards[srsIndex];
    if (!card) return;

    const trimmedInput = srsInput.trim().toLowerCase();
    const isCorrect = trimmedInput === card.missingPartAnswer.toLowerCase() || 
                      trimmedInput.replace(/\s+/g, '') === card.missingPartAnswer.toLowerCase().replace(/\s+/g, '');

    setSrsChecked(true);
    setSrsIsCorrect(isCorrect);
    setSrsShowExplanation(true);

    if (isCorrect) {
      setSrsStreak(prev => prev + 1);
      setCards(prev => prev.map((c, i) => i === srsIndex ? {
        ...c,
        studiedCount: c.studiedCount + 1,
        correctStreak: c.correctStreak + 1,
        repetitionInterval: c.repetitionInterval * 2,
        isWeak: false
      } : c));
    } else {
      setSrsStreak(0);
      setCards(prev => prev.map((c, i) => i === srsIndex ? {
        ...c,
        studiedCount: c.studiedCount + 1,
        correctStreak: 0,
        repetitionInterval: 1,
        isWeak: true
      } : c));
    }
  };

  // Skip or go to next spaced repetition flashcard
  const handleSrsNext = () => {
    setSrsInput('');
    setSrsChecked(false);
    setSrsIsCorrect(null);
    setSrsShowExplanation(false);
    setSrsIndex((prev) => (prev + 1) % cards.length);
  };

  // Handle MCQ Post-Mortem Answers
  const handleMcqSelect = (idx: number) => {
    if (mcqAnswered) return;
    setMcqSelected(idx);
    setMcqAnswered(true);
    const correct = idx === activeIncident?.postIncidentQuestions[0]?.correctAnswerIndex;
    setMcqCorrect(correct);
    if (correct) {
      setIncidentScore(prev => Math.min(100, prev + 10));
    } else {
      setIncidentScore(prev => Math.max(10, prev - 10));
    }
  };

  // Standard CLI Drills Commands Simulation Logic (Retaining Original lesson functionality)
  const executeDrillCommand = (cmdText: string) => {
    const trimmed = cmdText.trim();
    if (!trimmed) return;

    const currentLines: TerminalLine[] = [...history, { type: 'input', text: trimmed }];

    if (trimmed === 'clear') {
      setHistory([]);
      setInput('');
      return;
    }

    if (trimmed === 'help') {
      setHistory([
        ...currentLines,
        { type: 'output', text: 'Available commands:' },
        { type: 'output', text: '  clear          - Clear terminal history screen' },
        { type: 'output', text: '  help           - Display active CLI options' },
        { type: 'output', text: '  reset          - Reboot current simulation parameters' },
        { type: 'output', text: '  hints          - Get active debugging hints' },
        ...lesson.commands.map(c => ({ type: 'output' as const, text: `  ${c.command}  - ${c.description}` }))
      ]);
      setInput('');
      return;
    }

    if (trimmed === 'reset') {
      setCommandStep(0);
      setChallengeStep(0);
      setChallengeCompleted(false);
      setHistory([
        { type: 'system', text: `=== SIMULATION HARD REBOOT COMPLETED ===` },
        { type: 'output', text: `All container, state, and files flags refreshed. Start again!` }
      ]);
      setInput('');
      return;
    }

    if (trimmed === 'hints') {
      if (isChallengeMode) {
        setHistory([
          ...currentLines,
          { type: 'system', text: `💡 Hint: ${lesson.challenge.hints[challengeStep] || 'Think about diagnostic commands first.'}` }
        ]);
      } else {
        const activeCommand = lesson.commands[commandStep];
        setHistory([
          ...currentLines,
          { type: 'system', text: `💡 Hint: Type exactly: "${activeCommand?.command}"` }
        ]);
      }
      setInput('');
      return;
    }

    // Process Kubernetes standard starting seeds simulation
    if (technologyId === 'kubernetes' && setObjects && objects) {
      if (trimmed.startsWith('kubectl run ')) {
        const match = trimmed.match(/kubectl run\s+([\w-]+)\s+--image=([\w\d.:-]+)/);
        if (match) {
          const podName = match[1];
          const podImage = match[2];
          setObjects(prev => [...prev.filter(p => p.name !== podName), {
            id: `pod-${podName}`,
            name: podName,
            type: 'Pod',
            status: 'Running',
            image: podImage,
            namespace: activeNamespace
          }]);
        }
      }
      if (trimmed.startsWith('kubectl delete pod ')) {
        const parts = trimmed.split(/\s+/);
        const podName = parts[3];
        if (podName) {
          setObjects(prev => prev.filter(p => p.name !== podName));
        }
      }
    }

    // Validate command input matching
    if (!isChallengeMode) {
      const activeCommand = lesson.commands[commandStep];
      if (activeCommand) {
        const matchResult = isCommandEquivalent(trimmed, activeCommand.command);

        if (matchResult.equivalent) {
          const nextStep = commandStep + 1;
          setCommandStep(nextStep);

          const newHistory = [
            ...currentLines,
            { type: 'success' as const, text: activeCommand.expectedOutput }
          ];

          if (nextStep >= lesson.commands.length) {
            newHistory.push({ type: 'system', text: '------------------------------------------------' });
            newHistory.push({ type: 'system', text: '🏆 EXERCISE DRILLS COMPLETED! INITIALIZING DYNAMIC CHALLENGE...' });
            newHistory.push({ type: 'system', text: `Challenge: "${lesson.challenge.title}"` });
            newHistory.push({ type: 'output', text: lesson.challenge.description });
            newHistory.push({ type: 'output', text: `System starting status: ${lesson.challenge.initialState}` });
            newHistory.push({ type: 'output', text: `Trace logs suggest: ${lesson.challenge.simulatedFailureOutput}` });
            newHistory.push({ type: 'system', text: '------------------------------------------------' });
            newHistory.push({ type: 'output', text: 'Run diagnostics or type the resolution command to fix it.' });
            setIsChallengeMode(true);
          } else {
            newHistory.push({ type: 'output', text: `Next step: ${lesson.commands[nextStep].description}` });
          }
          setHistory(newHistory);
        } else {
          const errMsg = matchResult.feedback
            ? `🛑 Coach Diagnostics: ${matchResult.feedback}`
            : `bash: command mismatch or unrecognized args. Ready to help? Type 'hints' or click Ask Technical Mentor.`;
          setHistory([...currentLines, { type: 'error', text: errMsg }]);
        }
      } else {
        setHistory([...currentLines, { type: 'error', text: 'No active command defined.' }]);
      }
    } else {
      // Challenge validation matching
      const targetCommand = lesson.challenge.correctCommands[challengeStep];
      const matchResult = isCommandEquivalent(trimmed, targetCommand);

      if (matchResult.equivalent) {
        const nextChallengeStep = challengeStep + 1;
        setChallengeStep(nextChallengeStep);

        if (nextChallengeStep >= lesson.challenge.correctCommands.length) {
          setChallengeCompleted(true);
          setHistory([
            ...currentLines,
            { type: 'success', text: lesson.challenge.simulatedSuccessOutput },
            { type: 'system', text: '🎉 CONGRATULATIONS! CHALLENGE SUCCESSFULLY RESOLVED.' },
            { type: 'system', text: 'Verification Checklist validated: Green.' },
            { type: 'system', text: 'Click "Complete Chapter" to lock in your progress.' }
          ]);
          onLessonComplete();
        } else {
          setHistory([
            ...currentLines,
            { type: 'success', text: 'Command processed. Moving to final checkpoint validation...' }
          ]);
        }
      } else {
        const isDiagnostic =
          trimmed.includes('logs') ||
          trimmed.includes('describe') ||
          trimmed.includes('status') ||
          trimmed.includes('inspect') ||
          trimmed.includes('get') ||
          trimmed.includes('show');

        if (isDiagnostic) {
          setHistory([
            ...currentLines,
            { type: 'output', text: lesson.challenge.simulatedFailureOutput },
            { type: 'system', text: '💡 Diagnostic Info Received. Use this insight to formulate your repair command!' }
          ]);
        } else {
          const errMsg = matchResult.feedback
            ? `🛑 Coach Diagnostics: ${matchResult.feedback}`
            : `System verification check FAILED. Output remains broken. Run diagnostic checks or type 'hints' for assistance.`;
          setHistory([...currentLines, { type: 'error', text: errMsg }]);
        }
      }
    }

    setInput('');
  };

  const handleEditorContentChange = (val: string) => {
    if (setManifests && editorFile) {
      setManifests(prev => ({
        ...prev,
        [editorFile]: val
      }));
    }
  };

  const activeContent = (editorFile && manifests[editorFile]) || '';
  const lines = activeContent.split('\n');

  // Stats for SRS memory deck
  const weakCards = cards.filter(c => c.isWeak).length;

  return (
    <div className="flex flex-col h-full bg-[#1E293B]/85 border border-slate-800/90 rounded overflow-hidden shadow-2xl">
      {/* Dynamic Navigation Mode Tab Bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#0F172A] border-b border-slate-800 shrink-0 select-none">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              setActiveTab('drills');
              exitIncidentLab();
            }}
            className={`px-3 py-1.5 rounded text-xs font-semibold uppercase tracking-wider flex items-center space-x-1.5 transition-all ${
              activeTab === 'drills'
                ? 'bg-blue-600/15 border border-blue-500/30 text-blue-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Lessons & Drills</span>
          </button>
          
          <button
            onClick={() => {
              setActiveTab('srs');
              exitIncidentLab();
            }}
            className={`px-3 py-1.5 rounded text-xs font-semibold uppercase tracking-wider flex items-center space-x-1.5 transition-all ${
              activeTab === 'srs'
                ? 'bg-blue-600/15 border border-blue-500/30 text-blue-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Brain className="w-3.5 h-3.5 text-pink-400" />
            <span>Command Memory</span>
            {weakCards > 0 && (
              <span className="bg-pink-500 text-white font-mono text-[9px] px-1.5 py-0.2 rounded-full animate-pulse font-bold">
                {weakCards}
              </span>
            )}
          </button>

          {technologyId === 'kubernetes' && (
            <button
              onClick={() => setActiveTab('incidents')}
              className={`px-3 py-1.5 rounded text-xs font-semibold uppercase tracking-wider flex items-center space-x-1.5 transition-all ${
                activeTab === 'incidents'
                  ? 'bg-blue-600/15 border border-blue-500/30 text-blue-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
              <span>Incident Lab (12)</span>
            </button>
          )}
        </div>
        
        {/* Status indicator context */}
        <div className="hidden sm:flex items-center space-x-1.5 text-[10px] font-mono text-slate-500 tracking-wider">
          <span>HOST:</span>
          <span className="text-emerald-400 font-bold bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
            {activeIncident ? 'inc-sandbox' : 'dev-workstation'}
          </span>
        </div>
      </div>

      {/* RENDER MODE 1: LESSONS & DRILLS (RETAIN EXISTING EXACT FUNCTIONALITY) */}
      {activeTab === 'drills' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between px-4 py-2 bg-[#1E293B] border-b border-slate-800 shrink-0">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-1">
                <Terminal className="w-4 h-4 text-blue-400" />
                <span className="font-mono text-xs text-slate-300">workstation@sandbox</span>
              </div>
              {/* Manifest Editor Trigger */}
              {manifestFiles.length > 0 && (
                <div className="flex bg-[#0B0F19] rounded p-1 space-x-1 border border-slate-800/50">
                  <button
                    onClick={() => setEditorTab('terminal')}
                    className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold uppercase tracking-wider transition-colors ${
                      editorTab === 'terminal'
                        ? 'bg-blue-600 text-white shadow'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    CLI Terminal
                  </button>
                  <button
                    onClick={() => setEditorTab('editor')}
                    className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold uppercase tracking-wider transition-colors flex items-center space-x-1 ${
                      editorTab === 'editor'
                        ? 'bg-blue-600 text-white shadow'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <FileCode className="w-3 h-3" />
                    <span>YAML Manifests ({manifestFiles.length})</span>
                  </button>
                </div>
              )}
            </div>
            
            <div className="flex items-center space-x-3">
              {showPasteWarning && (
                <span className="text-xs text-red-400 font-mono animate-pulse uppercase tracking-wider">Copy Blocked!</span>
              )}
              <button
                onClick={() => executeDrillCommand('reset')}
                className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
                title="Reset simulation"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onAskMentor(`Active lesson: ${lesson.title}`)}
                className="flex items-center space-x-1.5 px-2 py-1 bg-blue-600/10 hover:bg-blue-600 border border-blue-500/20 rounded text-[10px] text-blue-400 hover:text-white uppercase font-bold tracking-widest"
              >
                <Sparkles className="w-3 h-3 text-blue-400" />
                <span>Ask AI</span>
              </button>
            </div>
          </div>

          {editorTab === 'terminal' ? (
            <>
              {/* Terminal Logs */}
              <div className="flex-1 p-4 overflow-y-auto font-mono text-xs space-y-2 select-text bg-[#030712] text-slate-300 min-h-0">
                {history.map((line, idx) => (
                  <div
                    key={idx}
                    className={`whitespace-pre-wrap leading-relaxed ${
                      line.type === 'input'
                        ? 'text-white'
                        : line.type === 'error'
                        ? 'text-rose-400 font-bold'
                        : line.type === 'success'
                        ? 'text-emerald-400'
                        : line.type === 'system'
                        ? 'text-blue-400 font-bold'
                        : 'text-slate-300'
                    }`}
                  >
                    {line.type === 'input' ? (
                      <span className="text-emerald-500 mr-2 font-bold">❯</span>
                    ) : null}
                    {line.text}
                  </div>
                ))}
                <div ref={terminalEndRef} />
              </div>

              {/* Suggestions quickbar */}
              {!challengeCompleted && (
                <div className="px-4 py-2 bg-[#1E293B]/45 border-t border-slate-800 flex items-center flex-wrap gap-2 shrink-0 select-none">
                  <span className="font-mono text-[10px] text-slate-500 mr-1 flex items-center uppercase tracking-widest font-bold">
                    <HelpCircle className="w-3 h-3 mr-1" /> Quick-type:
                  </span>
                  {!isChallengeMode ? (
                    lesson.commands[commandStep] && (
                      <button
                        onClick={() => { setInput(lesson.commands[commandStep].command); inputRef.current?.focus(); }}
                        className="font-mono text-xs px-2.5 py-1 bg-slate-800 text-slate-300 rounded hover:bg-slate-750 border border-slate-700 font-medium hover:text-white transition-all"
                      >
                        {lesson.commands[commandStep].command}
                      </button>
                    )
                  ) : (
                    lesson.challenge.correctCommands.map((cmd, i) => (
                      <button
                        key={i}
                        onClick={() => { setInput(cmd); inputRef.current?.focus(); }}
                        className="font-mono text-xs px-2.5 py-1 bg-blue-600/10 text-blue-400 border border-blue-500/20 rounded hover:bg-blue-600 hover:text-white font-medium transition-all animate-fade-in"
                      >
                        {cmd}
                      </button>
                    ))
                  )}
                  <button
                    onClick={() => { setInput('hints'); inputRef.current?.focus(); }}
                    className="font-mono text-xs px-2.5 py-1 bg-slate-800/40 text-slate-400 rounded hover:bg-slate-700 transition-colors"
                  >
                    hints
                  </button>
                </div>
              )}

              {/* Terminal Input */}
              <div className="flex items-center bg-[#1E293B] border-t border-slate-800 p-2 shrink-0">
                <span className="font-mono text-emerald-500 ml-2 mr-3 font-bold">❯</span>
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && executeDrillCommand(input)}
                  onPaste={handlePaste}
                  disabled={challengeCompleted}
                  placeholder={
                    challengeCompleted
                      ? 'Chapter complete. Click Complete Chapter in the sidebar!'
                      : 'Type the command here...'
                  }
                  className="flex-1 bg-transparent border-0 outline-none text-white font-mono text-xs placeholder-slate-600 focus:ring-0"
                />
                <button
                  onClick={() => executeDrillCommand(input)}
                  disabled={challengeCompleted}
                  className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            /* YAML Editor */
            <div className="flex-1 flex flex-col bg-[#030712] min-h-0">
              <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-mono text-slate-400 uppercase font-bold">ACTIVE FILE:</span>
                  <select
                    value={editorFile}
                    onChange={e => setEditorFile(e.target.value)}
                    className="bg-[#0B0F19] border border-slate-800 rounded px-2.5 py-1 text-xs font-mono text-white outline-none focus:border-blue-500"
                  >
                    {manifestFiles.map(file => (
                      <option key={file} value={file}>
                        {file}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="text-[10px] font-mono text-slate-500">
                  Apply changes: <code className="text-emerald-400 font-bold">kubectl apply -f {editorFile}</code>
                </div>
              </div>

              <div className="flex-1 flex overflow-hidden font-mono text-xs">
                <div className="w-12 bg-slate-900/40 text-slate-600 text-right pr-3 select-none py-3 border-r border-slate-850">
                  {lines.map((_, i) => (
                    <div key={i} className="h-5">
                      {i + 1}
                    </div>
                  ))}
                </div>
                <textarea
                  value={activeContent}
                  onChange={e => handleEditorContentChange(e.target.value)}
                  className="flex-1 p-3 bg-transparent text-slate-300 outline-none border-0 resize-none h-full overflow-y-auto leading-5"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* RENDER MODE 2: SPACED REPETITION (COMMAND MEMORY ENGINE) */}
      {activeTab === 'srs' && (
        <div className="flex-1 p-6 overflow-y-auto bg-[#0B0F19] flex flex-col space-y-6">
          {/* Deck Header Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-900/60 border border-slate-800 rounded flex flex-col justify-between">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-bold">Total Deck</span>
              <span className="text-2xl font-bold text-white mt-1">{cards.length} cards</span>
            </div>
            <div className="p-4 bg-slate-900/60 border border-slate-800 rounded flex flex-col justify-between">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-bold">Weak Commands</span>
              <span className="text-2xl font-bold text-pink-400 mt-1">{weakCards} flagged</span>
            </div>
            <div className="p-4 bg-slate-900/60 border border-slate-800 rounded flex flex-col justify-between">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-bold">Current Streak</span>
              <span className="text-2xl font-bold text-emerald-400 mt-1 flex items-center gap-1">
                <span>{srsStreak}</span>
                <Heart className="w-4 h-4 text-emerald-400 fill-emerald-500 animate-pulse" />
              </span>
            </div>
            <div className="p-4 bg-slate-900/60 border border-slate-800 rounded flex flex-col justify-between">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-bold">Review Queue</span>
              <span className="text-2xl font-bold text-blue-400 mt-1">Active</span>
            </div>
          </div>

          {/* Active Card Body */}
          {cards[srsIndex] ? (
            <motion.div 
              key={cards[srsIndex].id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 bg-[#1E293B]/70 border border-slate-800/80 rounded-lg flex flex-col space-y-6 shadow-xl relative"
            >
              {/* Card Label */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 bg-blue-600/10 border border-blue-500/20 text-blue-400 text-[9px] font-bold font-mono uppercase tracking-widest rounded-full">
                    Systems Flashcard
                  </span>
                  {cards[srsIndex].isWeak && (
                    <span className="px-2 py-0.5 bg-pink-500/10 border border-pink-500/20 text-pink-400 text-[9px] font-bold font-mono uppercase tracking-widest rounded-full animate-pulse">
                      Weak Command
                    </span>
                  )}
                </div>
                <span className="text-xs font-mono text-slate-500">
                  Card {srsIndex + 1} of {cards.length}
                </span>
              </div>

              {/* Task instructions */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-200">
                  {cards[srsIndex].task}
                </h3>
              </div>

              {/* Dynamic incomplete command editor prompt box */}
              <div className="p-4 bg-slate-950 border border-slate-850 rounded font-mono text-xs text-slate-300 flex items-center space-x-2">
                <span className="text-emerald-500 font-bold">❯</span>
                <div className="flex-1 flex items-center flex-wrap gap-2">
                  {cards[srsIndex].missingPartTemplate.split('___').map((segment, idx) => (
                    <React.Fragment key={idx}>
                      <span>{segment}</span>
                      {idx === 0 && (
                        <input
                          type="text"
                          value={srsInput}
                          onChange={(e) => setSrsInput(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && !srsChecked && handleSrsSubmit()}
                          disabled={srsChecked}
                          placeholder="type missing command part..."
                          className={`min-w-[140px] max-w-[280px] bg-slate-900 border ${
                            srsChecked
                              ? srsIsCorrect
                                ? 'border-emerald-500 text-emerald-400 font-bold bg-emerald-500/10'
                                : 'border-rose-500 text-rose-400 font-bold bg-rose-500/10'
                              : 'border-slate-800 text-slate-100 focus:border-blue-500'
                          } px-2.5 py-1 rounded outline-none font-mono text-xs transition-all`}
                        />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Feedback Animation Area */}
              <AnimatePresence>
                {srsChecked && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-4 pt-2"
                  >
                    <div className={`p-4 rounded-lg flex items-start space-x-3 border ${
                      srsIsCorrect 
                        ? 'bg-emerald-500/15 border-emerald-500/25 text-emerald-400'
                        : 'bg-rose-500/15 border-rose-500/25 text-rose-400'
                    }`}>
                      <div className="mt-0.5">
                        {srsIsCorrect ? <CheckCircle className="w-5 h-5 text-emerald-400" /> : <AlertCircle className="w-5 h-5 text-rose-400" />}
                      </div>
                      <div className="flex-1 space-y-1">
                        <h4 className="text-xs font-bold uppercase tracking-wider">
                          {srsIsCorrect ? 'Pristine Answer! Match Confirmed.' : 'Incorrect Answer.'}
                        </h4>
                        <p className="text-xs text-slate-300">
                          Full Command: <code className="font-mono bg-slate-900 px-1.5 py-0.5 border border-slate-800 rounded text-slate-100 font-bold">{cards[srsIndex].command}</code>
                        </p>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-900 border border-slate-800 rounded-lg space-y-2">
                      <h4 className="text-[10px] font-mono text-slate-500 uppercase tracking-wider font-bold flex items-center gap-1">
                        <BookOpen className="w-3 h-3" /> Staff Systems Educator Explanation:
                      </h4>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {cards[srsIndex].explanation}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Card Controls */}
              <div className="flex items-center justify-end space-x-3 pt-2 shrink-0">
                {!srsChecked ? (
                  <button
                    onClick={handleSrsSubmit}
                    disabled={!srsInput.trim()}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-40"
                  >
                    Verify Answer
                  </button>
                ) : (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => {
                        setCards(prev => prev.map((c, i) => i === srsIndex ? { ...c, isWeak: true } : c));
                      }}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded text-xs font-mono border border-slate-800 transition-colors"
                    >
                      Flag as Weak Command
                    </button>
                    <button
                      onClick={handleSrsNext}
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold uppercase tracking-wider flex items-center space-x-1.5 transition-colors"
                    >
                      <span>Next Card</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            <div className="text-center py-12 text-slate-500 font-mono text-xs">
              No spaced repetition cards found. Keep practicing!
            </div>
          )}
        </div>
      )}

      {/* RENDER MODE 3: INCIDENT LABS (TROUBLESHOOTING SIMULATOR) */}
      {activeTab === 'incidents' && (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#0B0F19]">
          {!activeIncident ? (
            /* Grid Selection View */
            <div className="flex-1 p-6 overflow-y-auto space-y-6">
              <div className="flex flex-col space-y-1">
                <h2 className="text-base font-bold text-slate-100 uppercase tracking-widest flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-500" />
                  <span>Kubernetes Production Incident Sandbox</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Select an enterprise-grade site reliability outage scenario. Restore SLA metrics in an isolated simulated cluster.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {kubernetesScenarios.map((incident) => (
                  <div
                    key={incident.id}
                    className="p-5 bg-slate-900/60 border border-slate-800 hover:border-slate-700 rounded-lg flex flex-col justify-between space-y-4 transition-all hover:-translate-y-0.5"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className={`px-2 py-0.5 text-[9px] font-bold font-mono uppercase tracking-widest rounded-full ${
                          incident.difficulty.toLowerCase() === 'easy' 
                            ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                            : incident.difficulty.toLowerCase() === 'medium'
                            ? 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                            : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
                        }`}>
                          {incident.difficulty}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">SLA: {getSlaTargetForDifficulty(incident.difficulty)}</span>
                      </div>
                      
                      <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">{incident.title}</h3>
                      <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-3">{incident.description}</p>
                    </div>

                    <div className="space-y-1.5 pt-2">
                      <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest font-bold block">Active Symptoms:</span>
                      <div className="flex flex-wrap gap-1">
                        {incident.symptoms.map((sym, i) => (
                          <span key={i} className="px-2 py-0.5 bg-slate-950 text-[9px] font-mono text-slate-300 rounded border border-slate-800">
                            {sym}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => launchIncident(incident)}
                      className="w-full mt-2 py-2 bg-slate-800 hover:bg-blue-600 hover:text-white border border-slate-700 text-slate-300 rounded text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center space-x-1.5"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Launch Incident Sandbox</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Active Incident Troubleshooting Workspace */
            <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 overflow-hidden">
              {/* Left Column: Symptoms, Score, Live verification checklist (4 cols) */}
              <div className="xl:col-span-4 border-r border-slate-800 flex flex-col min-h-0 bg-slate-900/50 p-4 space-y-4 overflow-y-auto">
                {/* Outage Title Card */}
                <div className="p-4 bg-slate-950 border border-slate-850 rounded-lg space-y-3 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono text-amber-500 uppercase font-bold tracking-widest flex items-center gap-1 animate-pulse">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> ACTIVE SEV-1 OUTAGE
                    </span>
                    <button
                      onClick={exitIncidentLab}
                      className="text-[10px] font-mono text-slate-500 hover:text-white underline"
                    >
                      Exit Lab
                    </button>
                  </div>
                  <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                    {activeIncident.title}
                  </h3>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-850 text-[10px] font-mono text-slate-400">
                    <div>SLA Target: <span className="text-white font-bold">{getSlaTargetForDifficulty(activeIncident.difficulty)}</span></div>
                    <div>Severity: <span className="text-red-400 font-bold uppercase">Critical</span></div>
                  </div>
                </div>

                {/* Live SLA Score Tracker */}
                <div className="p-4 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest font-bold block">Current SLA Score</span>
                    <div className="flex items-baseline gap-1">
                      <span className={`text-2xl font-bold ${incidentScore >= 90 ? 'text-emerald-400' : incidentScore >= 70 ? 'text-amber-400' : 'text-rose-400'}`}>
                        {incidentScore}
                      </span>
                      <span className="text-slate-500 text-xs font-mono">/ 100 points</span>
                    </div>
                  </div>
                  {incidentCompleted ? (
                    <div className="flex items-center gap-1 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full text-[9px] font-bold font-mono uppercase tracking-widest">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Stabilized
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 px-2.5 py-1 bg-red-500/10 border border-red-500/20 text-red-400 rounded-full text-[9px] font-bold font-mono uppercase tracking-widest animate-pulse">
                      <Activity className="w-3.5 h-3.5 text-red-400" /> Outage Live
                    </div>
                  )}
                </div>

                {/* Verification Checklist */}
                <div className="p-4 bg-slate-900 border border-slate-800 rounded-lg flex-1 flex flex-col min-h-[200px] space-y-3">
                  <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest font-bold block border-b border-slate-800 pb-2">
                    Real-time Cluster Verification Rules:
                  </span>
                  <div className="space-y-2.5 overflow-y-auto flex-1">
                    {activeIncident.verificationRules.map((rule, idx) => {
                      const passed = incidentState ? checkVerificationRule(rule, incidentState) : false;
                      return (
                        <div key={idx} className="flex items-start space-x-2.5 text-xs text-slate-300">
                          <div className="mt-0.5">
                            {passed ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 fill-emerald-500/10" />
                            ) : (
                              <div className="w-4 h-4 rounded-full border border-slate-700 flex items-center justify-center font-mono text-[9px] text-slate-500 font-bold">
                                ❌
                              </div>
                            )}
                          </div>
                          <span className={passed ? 'text-slate-400 line-through' : 'text-slate-200'}>
                            {rule.description}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column: Terminal, history, input bar, and post-mortem questionnaire (8 cols) */}
              <div className="xl:col-span-8 flex flex-col min-h-0 bg-[#030712] relative">
                {/* Active Incident Terminal Logs */}
                <div className="flex-1 p-4 overflow-y-auto font-mono text-xs space-y-2 select-text text-slate-300 min-h-0">
                  {incidentHistory.map((line, idx) => (
                    <div
                      key={idx}
                      className={`whitespace-pre-wrap leading-relaxed ${
                        line.type === 'input'
                          ? 'text-white'
                          : line.type === 'error'
                          ? 'text-rose-400 font-bold'
                          : line.type === 'success'
                          ? 'text-emerald-400'
                          : line.type === 'system'
                          ? 'text-blue-400 font-bold'
                          : 'text-slate-300'
                      }`}
                    >
                      {line.type === 'input' ? (
                        <span className="text-emerald-500 mr-2 font-bold">❯</span>
                      ) : null}
                      {line.text}
                    </div>
                  ))}
                  <div ref={terminalEndRef} />
                </div>

                {/* Static command helper suggest line */}
                {!incidentCompleted && activeIncident && (
                  <div className="px-4 py-2 bg-slate-900 border-t border-slate-800 flex items-center space-x-2 shrink-0 select-none overflow-x-auto">
                    <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest font-bold">Isolated Hint CLI:</span>
                    <button
                      onClick={() => { setIncidentInput(`kubectl get all`); }}
                      className="font-mono text-[10px] px-2 py-0.5 bg-slate-950 border border-slate-800 rounded text-slate-400 hover:text-white"
                    >
                      kubectl get all
                    </button>
                    <button
                      onClick={() => { setIncidentInput(`kubectl describe pod`); }}
                      className="font-mono text-[10px] px-2 py-0.5 bg-slate-950 border border-slate-800 rounded text-slate-400 hover:text-white"
                    >
                      kubectl describe pod
                    </button>
                    <button
                      onClick={() => { setIncidentInput(`kubectl logs`); }}
                      className="font-mono text-[10px] px-2 py-0.5 bg-slate-950 border border-slate-800 rounded text-slate-400 hover:text-white"
                    >
                      kubectl logs
                    </button>
                  </div>
                )}

                {/* Incident Terminal Input Bar */}
                {!incidentCompleted ? (
                  <div className="flex items-center bg-[#1E293B] border-t border-slate-800 p-2 shrink-0">
                    <span className="font-mono text-emerald-500 ml-2 mr-3 font-bold">❯</span>
                    <input
                      type="text"
                      value={incidentInput}
                      onChange={(e) => setIncidentInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleIncidentCommand(incidentInput)}
                      onPaste={handlePaste}
                      placeholder="Type diagnostic and repair commands..."
                      className="flex-1 bg-transparent border-0 outline-none text-white font-mono text-xs placeholder-slate-600 focus:ring-0"
                    />
                    <button
                      onClick={() => handleIncidentCommand(incidentInput)}
                      className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  /* POST MORTEM REPORT & MULTIPLE CHOICE QUESTIONNAIRE PANEL */
                  <div className="p-6 bg-[#0F172A] border-t border-slate-800 overflow-y-auto max-h-[360px] shrink-0 space-y-5 animate-slide-up">
                    <div className="border-b border-slate-800 pb-3">
                      <h4 className="text-xs font-bold text-slate-100 uppercase tracking-widest flex items-center gap-1.5">
                        <Award className="text-yellow-400 w-4 h-4 animate-bounce" />
                        <span>Incident Post-Mortem & Educational Analysis</span>
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-1">
                        SLA Score: <span className="text-emerald-400 font-bold">{incidentScore}/100</span>. Review the expert systems analysis and complete the validation quiz.
                      </p>
                    </div>

                    {/* Educational Analysis Section */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="p-4 bg-slate-950 border border-slate-850 rounded">
                        <h5 className="font-mono font-bold text-amber-500 uppercase text-[9px] tracking-wider mb-1">Root Cause Explanation</h5>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          {activeIncident.rootCause}
                        </p>
                      </div>
                      <div className="p-4 bg-slate-950 border border-slate-850 rounded">
                        <h5 className="font-mono font-bold text-blue-400 uppercase text-[9px] tracking-wider mb-1">Expert Engineering Advice</h5>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          {activeIncident.explanation}
                        </p>
                      </div>
                    </div>

                    {/* MCQ Question */}
                    {activeIncident.postIncidentQuestions && activeIncident.postIncidentQuestions[0] && (
                      <div className="p-4 bg-[#1E293B]/40 border border-slate-800/80 rounded-lg space-y-3">
                        <h4 className="text-xs font-bold text-slate-200">
                          Q: {activeIncident.postIncidentQuestions[0].question}
                        </h4>
                        <div className="grid grid-cols-1 gap-2">
                          {activeIncident.postIncidentQuestions[0].choices.map((opt, idx) => (
                            <button
                              key={idx}
                              onClick={() => handleMcqSelect(idx)}
                              className={`p-3 rounded text-left text-xs font-medium transition-all ${
                                mcqAnswered
                                  ? idx === activeIncident.postIncidentQuestions[0].correctAnswerIndex
                                    ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                                    : idx === mcqSelected
                                    ? 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
                                    : 'bg-slate-900 border border-slate-850 text-slate-500'
                                  : 'bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span>{opt}</span>
                                {mcqAnswered && idx === activeIncident.postIncidentQuestions[0].correctAnswerIndex && (
                                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                                )}
                              </div>
                            </button>
                          ))}
                        </div>

                        {mcqAnswered && (
                          <div className="p-3 bg-slate-950 border border-slate-850 rounded text-xs text-slate-400 leading-relaxed animate-fade-in">
                            <strong className="text-white">Explanation:</strong> {activeIncident.postIncidentQuestions[0].explanation}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action buttons to exit or complete */}
                    {mcqAnswered && (
                      <div className="flex items-center justify-between pt-2">
                        <div className="text-[10px] font-mono text-slate-500">
                          {safetyViolations.length > 0 ? (
                            <span className="text-pink-400">⚠️ {safetyViolations.length} safety warnings flagged.</span>
                          ) : (
                            <span className="text-emerald-400">🛡️ Perfect safety and diagnostics audit score!</span>
                          )}
                        </div>
                        <button
                          onClick={exitIncidentLab}
                          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold uppercase tracking-wider transition-colors"
                        >
                          Exit incident and earn certificate
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
