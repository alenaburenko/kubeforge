export type LearningMode = 'learn' | 'recall' | 'practice' | 'incident' | 'exam';

export type K8sStatus = 'Running' | 'Pending' | 'Error' | 'CrashLoopBackOff' | 'Terminating' | 'Completed' | 'OOMKilled' | 'ImagePullBackOff';

export interface K8sContainer {
  name: string;
  image: string;
  ports?: number[];
  env?: Record<string, string>;
  envFromSecret?: { secretName: string; key: string; envVarName: string }[];
  livenessProbe?: {
    httpGet?: { path: string; port: number };
    initialDelaySeconds?: number;
    periodSeconds?: number;
  };
  readinessProbe?: {
    httpGet?: { path: string; port: number };
    initialDelaySeconds?: number;
    periodSeconds?: number;
  };
  resources?: {
    requests?: { cpu?: string; memory?: string };
    limits?: { cpu?: string; memory?: string };
  };
}

export interface SimPod {
  name: string;
  namespace: string;
  status: K8sStatus;
  ready: boolean;
  image: string;
  labels: Record<string, string>;
  containers: K8sContainer[];
  restarts: number;
  message?: string;
  createdAt: string;
  cpuUsage?: string; // e.g. "15m"
  memoryUsage?: string; // e.g. "45Mi"
}

export interface SimService {
  name: string;
  namespace: string;
  type: 'ClusterIP' | 'NodePort' | 'LoadBalancer';
  selector: Record<string, string>;
  ports: { port: number; targetPort: number; protocol?: string }[];
  endpoints?: string[]; // list of pod IPs or descriptive endpoint list
}

export interface SimDeployment {
  name: string;
  namespace: string;
  replicas: number;
  desiredReplicas: number;
  selector: { matchLabels: Record<string, string> };
  templateLabels: Record<string, string>;
  containers: K8sContainer[];
  image: string;
  rolloutRevision: number;
  rolloutHistory: string[];
  status: 'Active' | 'Progressing' | 'Failed';
}

export interface SimStatefulSet {
  name: string;
  namespace: string;
  replicas: number;
  selector: Record<string, string>;
  templateLabels: Record<string, string>;
  containers: K8sContainer[];
  volumeClaimTemplates?: any[];
}

export interface SimConfigMap {
  name: string;
  namespace: string;
  data: Record<string, string>;
}

export interface SimSecret {
  name: string;
  namespace: string;
  type: string;
  data: Record<string, string>; // raw un-encoded values, we base64 them on inspect if needed
}

export interface SimHPA {
  name: string;
  namespace: string;
  scaleTargetRef: { kind: string; name: string };
  minReplicas: number;
  maxReplicas: number;
  targetCPU?: number;
  currentCPU?: number;
  status?: string;
}

export interface SimPVC {
  name: string;
  namespace: string;
  storageClass?: string;
  status: 'Bound' | 'Pending' | 'Lost';
  volumeName?: string;
  requestStorage: string;
}

export interface SimPV {
  name: string;
  capacity: string;
  storageClass?: string;
  status: 'Available' | 'Bound' | 'Released';
  claimRef?: { name: string; namespace: string };
}

export interface SimNetworkPolicy {
  name: string;
  namespace: string;
  podSelector: Record<string, string>;
  ingress?: any[];
}

export interface SimPDB {
  name: string;
  namespace: string;
  minAvailable: string | number;
  currentHealthy: number;
  desiredHealthy: number;
}

export interface SimNode {
  name: string;
  status: 'Ready' | 'NotReady';
  details: string;
  cpuCapacity: string;
  cpuAllocated: string;
}

export interface SimRBAC {
  serviceAccounts: { name: string; namespace: string }[];
  roles: { name: string; namespace: string; rules: any[] }[];
  roleBindings: { name: string; namespace: string; roleName: string; subjectName: string }[];
}

export interface SimulationState {
  currentContext: 'minikube' | 'aws-prod-worker-1';
  currentNamespace: string;
  nodes: SimNode[];
  pods: SimPod[];
  services: SimService[];
  deployments: SimDeployment[];
  statefulSets: SimStatefulSet[];
  configMaps: SimConfigMap[];
  secrets: SimSecret[];
  hpas: SimHPA[];
  pvcs: SimPVC[];
  pvs: SimPV[];
  networkPolicies: SimNetworkPolicy[];
  pdbs: SimPDB[];
  rbac: SimRBAC;
  executedCommands: string[];
  metricsServerActive: boolean;
  dnsServerActive: boolean;
}

export type VerificationRuleType =
  | 'resourceExists'
  | 'resourceDoesNotExist'
  | 'fieldEquals'
  | 'podStatus'
  | 'podReady'
  | 'replicasReady'
  | 'serviceHasEndpoints'
  | 'environmentVariableExists'
  | 'hpaConfigured'
  | 'pvcBound'
  | 'rolloutHealthy'
  | 'dnsResolvable'
  | 'commandWasExecuted';

export interface VerificationRule {
  type: VerificationRuleType;
  targetKind: 'Pod' | 'Service' | 'Deployment' | 'Secret' | 'ConfigMap' | 'HPA' | 'PVC' | 'PV' | 'NetworkPolicy' | 'Node' | 'StatefulSet' | 'RoleBinding' | 'Role';
  targetName: string;
  targetNamespace?: string;
  fieldPath?: string; // dotted path for fieldEquals
  expectedValue?: any;
  failMessage: string;
  successMessage: string;
}

export interface ChallengeScenario {
  id: string;
  title: string;
  description: string;
  symptoms: string[];
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Production' | 'Expert';
  initialState: Partial<SimulationState>;
  verificationRules: VerificationRule[];
  hints: string[];
  rootCause: string;
  explanation: string;
  postIncidentQuestions: {
    question: string;
    choices: string[];
    correctAnswerIndex: number;
    explanation: string;
  }[];
}

export interface SpacedRepetitionCard {
  id: string;
  task: string;
  command: string;
  explanation: string;
  missingPartTemplate: string; // e.g. "kubectl ___ pod logger-pod"
  missingPartAnswer: string; // e.g. "logs"
  studiedCount: number;
  correctStreak: number;
  lastRepetition?: string;
  nextRepetition?: string;
  repetitionInterval: number; // in days: 1, 3, 7
  isWeak: boolean;
}
