import * as yaml from 'js-yaml';
import { SimulationState, SimPod, SimService, SimDeployment, SimSecret, SimConfigMap, SimHPA, SimPVC, SimPV, SimNetworkPolicy, K8sStatus } from './types';

// Safe YAML validation
export interface YamlValidationResult {
  success: boolean;
  data?: any;
  error?: string;
}

export function parseAndValidateYaml(yamlStr: string): YamlValidationResult {
  try {
    const doc: any = yaml.load(yamlStr);
    if (!doc || typeof doc !== 'object') {
      return { success: false, error: 'Empty or invalid YAML document.' };
    }

    // 1. Core structural checks
    if (!doc.apiVersion) {
      return { success: false, error: 'ValidationError: "apiVersion" is required.' };
    }
    if (!doc.kind) {
      return { success: false, error: 'ValidationError: "kind" is required.' };
    }
    if (!doc.metadata || typeof doc.metadata !== 'object') {
      return { success: false, error: 'ValidationError: "metadata" is required.' };
    }
    if (!doc.metadata.name) {
      return { success: false, error: 'ValidationError: "metadata.name" is required.' };
    }

    const kind = doc.kind;

    // 2. Deployment and StatefulSet strict validation
    if (kind === 'Deployment' || kind === 'StatefulSet') {
      if (!doc.spec || typeof doc.spec !== 'object') {
        return { success: false, error: `ValidationError: spec is required for ${kind}.` };
      }

      // Check selector existence
      if (!doc.spec.selector || typeof doc.spec.selector !== 'object') {
        return { success: false, error: `ValidationError: spec.selector is required for ${kind}. Deployment cannot schedule without an explicit selector.` };
      }

      if (!doc.spec.selector.matchLabels || typeof doc.spec.selector.matchLabels !== 'object') {
        return { success: false, error: `ValidationError: spec.selector.matchLabels is required for ${kind}.` };
      }

      // Check pod template labels
      if (!doc.spec.template || !doc.spec.template.metadata || !doc.spec.template.metadata.labels) {
        return { success: false, error: `ValidationError: spec.template.metadata.labels is required for ${kind} pod templates.` };
      }

      // Verify selectors match labels
      const matchLabels = doc.spec.selector.matchLabels;
      const templateLabels = doc.spec.template.metadata.labels;

      for (const [key, value] of Object.entries(matchLabels)) {
        if (templateLabels[key] !== value) {
          return {
            success: false,
            error: `ValidationError: spec.selector.matchLabels does not match spec.template.metadata.labels for key "${key}". Selector expects "${value}" but pod template has "${templateLabels[key] || 'undefined'}".`
          };
        }
      }
    }

    return { success: true, data: doc };
  } catch (e: any) {
    return { success: false, error: `YAML Parsing Error: ${e.message || e}` };
  }
}

// Tokenizes input command safely (handling quotes for JSON patches)
export function parseCommandLine(cmdStr: string): string[] {
  const tokens: string[] = [];
  let currentToken = '';
  let inDoubleQuotes = false;
  let inSingleQuotes = false;

  for (let i = 0; i < cmdStr.length; i++) {
    const char = cmdStr[i];

    if (char === '"' && !inSingleQuotes) {
      inDoubleQuotes = !inDoubleQuotes;
    } else if (char === "'" && !inDoubleQuotes) {
      inSingleQuotes = !inSingleQuotes;
    } else if (char === ' ' && !inDoubleQuotes && !inSingleQuotes) {
      if (currentToken) {
        tokens.push(currentToken);
        currentToken = '';
      }
    } else {
      currentToken += char;
    }
  }

  if (currentToken) {
    tokens.push(currentToken);
  }

  return tokens;
}

// Helper to normalize resource types
export function normalizeResourceKind(rawKind: string): string {
  const r = rawKind.toLowerCase();
  if (['pod', 'pods', 'po'].includes(r)) return 'pod';
  if (['service', 'services', 'svc'].includes(r)) return 'service';
  if (['deployment', 'deployments', 'deploy'].includes(r)) return 'deployment';
  if (['statefulset', 'statefulsets', 'sts'].includes(r)) return 'statefulset';
  if (['secret', 'secrets'].includes(r)) return 'secret';
  if (['configmap', 'configmaps', 'cm'].includes(r)) return 'configmap';
  if (['hpa', 'horizontalpodautoscaler', 'horizontalpodautoscalers'].includes(r)) return 'hpa';
  if (['pvc', 'persistentvolumeclaim', 'persistentvolumeclaims'].includes(r)) return 'pvc';
  if (['pv', 'persistentvolume', 'persistentvolumes'].includes(r)) return 'pv';
  if (['netpol', 'networkpolicy', 'networkpolicies'].includes(r)) return 'networkpolicy';
  if (['node', 'nodes', 'no'].includes(r)) return 'node';
  if (['pdb', 'poddisruptionbudget', 'poddisruptionbudgets'].includes(r)) return 'pdb';
  return rawKind;
}

// Simulated execution of kubectl commands on the simulation state
export function executeKubectl(
  cmdText: string,
  state: SimulationState,
  manifests: Record<string, string>
): { output: string; stateUpdate?: Partial<SimulationState>; isSuccess: boolean; penaltyApplied?: boolean } {
  const trimmed = cmdText.trim();
  if (!trimmed) {
    return { output: '', isSuccess: true };
  }

  const tokens = parseCommandLine(trimmed);
  const baseCmd = tokens[0];

  // We only simulate minikube ssh or sudo systemctl status kubelet or kubectl
  if (baseCmd === 'minikube') {
    if (tokens[1] === 'ssh') {
      return {
        output: 'Connecting to minikube VM...\n$ ',
        isSuccess: true,
        stateUpdate: {
          executedCommands: [...state.executedCommands, 'minikube ssh']
        }
      };
    }
    if (tokens[1] === 'status') {
      return {
        output: `minikube\ntype: Control Plane\nhost: Running\nkubelet: ${state.nodes[0]?.status === 'Ready' ? 'Running' : 'Stopped'}\napiserver: Running\nkubeconfig: Configured`,
        isSuccess: true
      };
    }
    return { output: 'minikube: commands: ssh, status, start, stop, delete', isSuccess: false };
  }

  if (baseCmd === 'sudo' && tokens[1] === 'systemctl' && tokens.includes('kubelet')) {
    if (tokens.includes('status')) {
      const activeState = state.nodes[0]?.status === 'Ready' ? 'active (running)' : 'inactive (dead)';
      return {
        output: `● kubelet.service - Kubernetes Node Agent\n   Loaded: loaded (/lib/systemd/system/kubelet.service; enabled; vendor preset: enabled)\n   Active: ${activeState} since Sat 2026-06-27 12:00:00 UTC`,
        isSuccess: true,
        stateUpdate: {
          executedCommands: [...state.executedCommands, 'sudo systemctl status kubelet']
        }
      };
    }
    if (tokens.includes('start') || tokens.includes('restart')) {
      const updatedNodes = state.nodes.map(n => n.name === 'minikube' ? { ...n, status: 'Ready' as const } : n);
      return {
        output: 'Starting kubelet.service... Done.',
        isSuccess: true,
        stateUpdate: {
          nodes: updatedNodes,
          executedCommands: [...state.executedCommands, 'sudo systemctl restart kubelet']
        }
      };
    }
  }

  if (baseCmd === 'systemctl' && tokens.includes('kubelet')) {
    if (tokens.includes('status')) {
      const activeState = state.nodes[0]?.status === 'Ready' ? 'active (running)' : 'inactive (dead)';
      return {
        output: `● kubelet.service - Kubernetes Node Agent\n   Active: ${activeState}`,
        isSuccess: true,
        stateUpdate: {
          executedCommands: [...state.executedCommands, 'systemctl status kubelet']
        }
      };
    }
  }

  if (baseCmd !== 'kubectl') {
    return { output: `bash: ${baseCmd}: command not found`, isSuccess: false };
  }

  // Parse namespace flag
  let namespace = 'default';
  let allNamespaces = false;
  const cleanedTokens: string[] = [];

  for (let i = 1; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok === '-n' || tok === '--namespace') {
      namespace = tokens[i + 1] || 'default';
      i++; // skip next
    } else if (tok.startsWith('--namespace=')) {
      namespace = tok.split('=')[1] || 'default';
    } else if (tok === '-A' || tok === '--all-namespaces') {
      allNamespaces = true;
    } else {
      cleanedTokens.push(tok);
    }
  }

  const action = cleanedTokens[0];
  if (!action) {
    return { output: 'kubectl controls the Kubernetes cluster manager.\n\nUse "kubectl <command> --help" for more information about a given command.', isSuccess: false };
  }

  const VALID_ACTIONS = new Set(['config', 'auth', 'create', 'get', 'describe', 'logs', 'apply', 'patch', 'scale', 'rollout', 'delete', 'top', 'set']);
  if (!VALID_ACTIONS.has(action)) {
    return { output: `Error: unknown command "${action}" for "kubectl" or unsupported options.`, isSuccess: false };
  }

  // Handle: kubectl config
  if (action === 'config') {
    const sub = cleanedTokens[1];
    if (sub === 'current-context') {
      return { output: state.currentContext, isSuccess: true };
    }
    if (sub === 'use-context') {
      const ctx = cleanedTokens[2];
      if (ctx === 'minikube' || ctx === 'aws-prod-worker-1') {
        return {
          output: `Switched to context "${ctx}".`,
          isSuccess: true,
          stateUpdate: {
            currentContext: ctx as any
          }
        };
      }
      return { output: `error: no context exists with the name: "${ctx}"`, isSuccess: false };
    }
    return { output: 'kubectl config commands: current-context, use-context, view', isSuccess: false };
  }

  // Handle: kubectl auth can-i
  if (action === 'auth' && cleanedTokens[1] === 'can-i') {
    const verb = cleanedTokens[2];
    const resource = cleanedTokens[3];
    if (verb && resource) {
      const normRes = normalizeResourceKind(resource);
      const isForbiddenScen = state.pods.some(p => p.name === 'log-collector' && p.message?.includes('Forbidden'));
      
      // If it's rbac forbidden scenario, let's see if collector-sa has list pods
      if (normRes === 'pod' && verb === 'list') {
        const hasBinding = state.rbac.roleBindings.some(rb => rb.name === 'collector-binding') || state.secrets.some(s => s.name === 'collector-binding');
        if (isForbiddenScen && !hasBinding) {
          return { output: 'no - system:serviceaccount:default:collector-sa cannot list resource pods in API group ""', isSuccess: true };
        }
        return { output: 'yes', isSuccess: true };
      }
      return { output: 'yes', isSuccess: true };
    }
    return { output: 'Usage: kubectl auth can-i VERB RESOURCE [options]', isSuccess: false };
  }

  // Handle: kubectl create
  if (action === 'create') {
    const sub = cleanedTokens[1];
    if (sub === 'namespace' || sub === 'ns') {
      const nsName = cleanedTokens[2];
      if (!nsName) {
        return { output: 'error: You must specify the name of the namespace to create.', isSuccess: false };
      }
      return {
        output: `namespace/${nsName} created`,
        isSuccess: true,
        stateUpdate: {
          executedCommands: [...state.executedCommands, `kubectl create namespace ${nsName}`]
        }
      };
    }

    if (sub === 'secret') {
      const type = cleanedTokens[2]; // generic, registry, tls
      const secretName = cleanedTokens[3];
      if (!secretName) {
        return { output: 'error: You must specify the name of the secret to create.', isSuccess: false };
      }
      const newSec = {
        name: secretName,
        namespace,
        type: 'Opaque',
        data: {}
      };
      const updatedSecs = [...state.secrets.filter(s => s.name !== secretName), newSec];
      return {
        output: `secret/${secretName} created`,
        isSuccess: true,
        stateUpdate: {
          secrets: updatedSecs,
          executedCommands: [...state.executedCommands, `kubectl create secret ${type} ${secretName}`]
        }
      };
    }

    if (sub === 'role') {
      const roleName = cleanedTokens[2];
      if (!roleName) {
        return { output: 'error: You must specify the name of the role to create.', isSuccess: false };
      }
      const newRole = {
        name: roleName,
        namespace,
        rules: [{ apiGroups: [''], resources: ['pods'], verbs: ['list'] }]
      };
      const updatedRoles = [...state.rbac.roles.filter(r => r.name !== roleName), newRole];
      const updatedRbac = {
        ...state.rbac,
        roles: updatedRoles
      };
      return {
        output: `role.rbac.authorization.k8s.io/${roleName} created`,
        isSuccess: true,
        stateUpdate: {
          rbac: updatedRbac,
          executedCommands: [...state.executedCommands, `kubectl create role ${roleName}`]
        }
      };
    }

    if (sub === 'rolebinding') {
      const bindingName = cleanedTokens[2];
      if (!bindingName) {
        return { output: 'error: You must specify the name of the rolebinding to create.', isSuccess: false };
      }
      const newBinding = {
        name: bindingName,
        namespace,
        roleName: 'pod-reader',
        subjectName: 'collector-sa'
      };
      const updatedBindings = [...state.rbac.roleBindings.filter(b => b.name !== bindingName), newBinding];
      const updatedRbac = {
        ...state.rbac,
        roleBindings: updatedBindings
      };

      // Unblock the log-collector if this is collector-binding!
      let updatedPods = [...state.pods];
      if (bindingName === 'collector-binding') {
        updatedPods = state.pods.map(p => {
          if (p.name === 'log-collector') {
            return {
              ...p,
              message: ''
            };
          }
          return p;
        });
      }

      return {
        output: `rolebinding.rbac.authorization.k8s.io/${bindingName} created`,
        isSuccess: true,
        stateUpdate: {
          rbac: updatedRbac,
          pods: updatedPods,
          executedCommands: [...state.executedCommands, `kubectl create rolebinding ${bindingName}`]
        }
      };
    }

    return { output: `error: unsupported sub-command for kubectl create: "${sub}"`, isSuccess: false };
  }

  // Handle: kubectl get
  if (action === 'get') {
    const resourceRaw = cleanedTokens[1];
    if (!resourceRaw) {
      return { output: 'error: You must specify the type of resource to get.', isSuccess: false };
    }

    const kind = normalizeResourceKind(resourceRaw);
    const specificName = cleanedTokens[2];

    if (kind === 'node') {
      let out = 'NAME                 STATUS   ROLES           AGE   VERSION\n';
      state.nodes.forEach(n => {
        out += `${n.name.padEnd(20)} ${n.status.padEnd(8)} control-plane   5d    v1.28.2\n`;
      });
      return { output: out, isSuccess: true };
    }

    if (kind === 'pod') {
      const list = allNamespaces ? state.pods : state.pods.filter(p => p.namespace === namespace);
      if (specificName) {
        const p = list.find(pod => pod.name === specificName);
        if (!p) {
          return { output: `Error from server (NotFound): pods "${specificName}" not found`, isSuccess: false };
        }
        const readyStr = (p.status === 'Running' && p.ready === true) ? '1/1' : '0/1';
        return {
          output: `NAME`.padEnd(25) + `READY   STATUS`.padEnd(20) + `RESTARTS   AGE\n` +
                  `${p.name.padEnd(25)} ${readyStr.padEnd(7)} ${p.status.padEnd(14)} ${String(p.restarts).padEnd(10)} 5m`,
          isSuccess: true
        };
      }

      if (list.length === 0) {
        return { output: `No resources found in ${allNamespaces ? 'all' : namespace} namespace.`, isSuccess: true };
      }

      let out = 'NAME'.padEnd(30) + 'READY   STATUS'.padEnd(20) + 'RESTARTS   AGE\n';
      list.forEach(p => {
        const readyStr = (p.status === 'Running' && p.ready === true) ? '1/1' : '0/1';
        out += `${p.name.padEnd(30)} ${readyStr.padEnd(7)} ${p.status.padEnd(14)} ${String(p.restarts).padEnd(10)} 5m\n`;
      });
      return { output: out, isSuccess: true };
    }

    if (kind === 'service') {
      const list = allNamespaces ? state.services : state.services.filter(s => s.namespace === namespace);
      if (specificName) {
        const s = list.find(svc => svc.name === specificName);
        if (!s) {
          return { output: `Error from server (NotFound): services "${specificName}" not found`, isSuccess: false };
        }
        return {
          output: `NAME`.padEnd(20) + `TYPE`.padEnd(15) + `CLUSTER-IP      EXTERNAL-IP   PORT(S)     AGE\n` +
                  `${s.name.padEnd(20)} ${s.type.padEnd(15)} 10.96.124.5     <none>        ${s.ports.map(p => `${p.port}:${p.targetPort}`).join(',')}/TCP  10m`,
          isSuccess: true
        };
      }

      let out = 'NAME'.padEnd(20) + 'TYPE'.padEnd(15) + 'CLUSTER-IP      EXTERNAL-IP   PORT(S)     AGE\n';
      list.forEach(s => {
        out += `${s.name.padEnd(20)} ${s.type.padEnd(15)} 10.96.124.5     <none>        ${s.ports.map(p => `${p.port}:${p.targetPort}`).join(',')}/TCP  10m\n`;
      });
      return { output: out, isSuccess: true };
    }

    if (kind === 'deployment') {
      const list = allNamespaces ? state.deployments : state.deployments.filter(d => d.namespace === namespace);
      if (specificName) {
        const d = list.find(dep => dep.name === specificName);
        if (!d) {
          return { output: `Error from server (NotFound): deployments.apps "${specificName}" not found`, isSuccess: false };
        }
        const upToDate = d.status === 'Active' ? d.replicas : 0;
        const available = d.status === 'Active' ? d.replicas : 0;
        return {
          output: `NAME`.padEnd(20) + `READY   UP-TO-DATE   AVAILABLE   AGE\n` +
                  `${d.name.padEnd(20)} ${available}/${d.desiredReplicas}     ${upToDate}            ${available}           10m`,
          isSuccess: true
        };
      }

      let out = 'NAME'.padEnd(20) + 'READY   UP-TO-DATE   AVAILABLE   AGE\n';
      list.forEach(d => {
        const upToDate = d.status === 'Active' ? d.replicas : 0;
        const available = d.status === 'Active' ? d.replicas : 0;
        out += `${d.name.padEnd(20)} ${available}/${d.desiredReplicas}     ${upToDate}            ${available}           10m\n`;
      });
      return { output: out, isSuccess: true };
    }

    if (kind === 'secret') {
      const list = allNamespaces ? state.secrets : state.secrets.filter(s => s.namespace === namespace);
      if (specificName) {
        const s = list.find(sec => sec.name === specificName);
        if (!s) {
          return { output: `Error from server (NotFound): secrets "${specificName}" not found`, isSuccess: false };
        }
        return {
          output: `NAME`.padEnd(20) + `TYPE`.padEnd(25) + `DATA   AGE\n` +
                  `${s.name.padEnd(20)} ${s.type.padEnd(25)} ${Object.keys(s.data).length}      10m`,
          isSuccess: true
        };
      }

      let out = 'NAME'.padEnd(20) + 'TYPE'.padEnd(25) + 'DATA   AGE\n';
      list.forEach(s => {
        out += `${s.name.padEnd(20)} ${s.type.padEnd(25)} ${Object.keys(s.data).length}      10m\n`;
      });
      return { output: out, isSuccess: true };
    }

    if (kind === 'configmap') {
      const list = allNamespaces ? state.configMaps : state.configMaps.filter(c => c.namespace === namespace);
      let out = 'NAME'.padEnd(25) + 'DATA   AGE\n';
      list.forEach(c => {
        out += `${c.name.padEnd(25)} ${Object.keys(c.data).length}      10m\n`;
      });
      return { output: out, isSuccess: true };
    }

    if (kind === 'hpa') {
      const list = allNamespaces ? state.hpas : state.hpas.filter(h => h.namespace === namespace);
      let out = 'NAME'.padEnd(15) + 'REFERENCE'.padEnd(25) + 'TARGETS'.padEnd(18) + 'MINPODS   MAXPODS   REPLICAS   AGE\n';
      list.forEach(h => {
        const targetStr = h.currentCPU === undefined ? '<unknown>/80%' : `${h.currentCPU}%/80%`;
        out += `${h.name.padEnd(15)} ${`${h.scaleTargetRef.kind}/${h.scaleTargetRef.name}`.padEnd(25)} ${targetStr.padEnd(18)} ${h.minReplicas.toString().padEnd(10)} ${h.maxReplicas.toString().padEnd(10)} 1          10m\n`;
      });
      return { output: out, isSuccess: true };
    }

    if (kind === 'pvc') {
      const list = allNamespaces ? state.pvcs : state.pvcs.filter(p => p.namespace === namespace);
      let out = 'NAME'.padEnd(20) + 'STATUS    VOLUME         CAPACITY   ACCESS MODES   STORAGECLASS   AGE\n';
      list.forEach(p => {
        out += `${p.name.padEnd(20)} ${p.status.padEnd(9)} ${ (p.volumeName || '<none>').padEnd(14) } ${p.requestStorage.padEnd(10)} RWO            ${(p.storageClass || 'standard').padEnd(14)} 10m\n`;
      });
      return { output: out, isSuccess: true };
    }

    if (kind === 'pv') {
      let out = 'NAME'.padEnd(15) + 'CAPACITY   ACCESS MODES   RECLAIM POLICY   STATUS      CLAIM                  STORAGECLASS   AGE\n';
      state.pvs.forEach(p => {
        const claimStr = p.claimRef ? `${p.claimRef.namespace}/${p.claimRef.name}` : '<none>';
        out += `${p.name.padEnd(15)} ${p.capacity.padEnd(10)} RWO            Retain           ${p.status.padEnd(11)} ${claimStr.padEnd(22)} ${(p.storageClass || 'standard').padEnd(14)} 10m\n`;
      });
      return { output: out, isSuccess: true };
    }

    if (kind === 'endpoints' || resourceRaw === 'ep') {
      const targetSvcName = specificName;
      if (targetSvcName) {
        const s = state.services.find(svc => svc.name === targetSvcName && svc.namespace === namespace);
        if (!s) return { output: `endpoints "${targetSvcName}" not found`, isSuccess: false };
        const epList = s.endpoints && s.endpoints.length > 0 ? s.endpoints.join(',') : '<none>';
        return {
          output: `NAME`.padEnd(20) + `ENDPOINTS`.padEnd(30) + `AGE\n` +
                  `${s.name.padEnd(20)} ${epList.padEnd(30)} 10m`,
          isSuccess: true
        };
      }
      let out = 'NAME'.padEnd(20) + 'ENDPOINTS'.padEnd(30) + 'AGE\n';
      state.services.filter(s => s.namespace === namespace).forEach(s => {
        const epList = s.endpoints && s.endpoints.length > 0 ? s.endpoints.join(',') : '<none>';
        out += `${s.name.padEnd(20)} ${epList.padEnd(30)} 10m\n`;
      });
      return { output: out, isSuccess: true };
    }

    return { output: `error: the server doesn't have a resource type "${resourceRaw}"`, isSuccess: false };
  }

  // Handle: kubectl describe
  if (action === 'describe') {
    const resourceRaw = cleanedTokens[1];
    if (!resourceRaw) {
      return { output: 'error: You must specify the resource type and name to describe.', isSuccess: false };
    }

    const kind = normalizeResourceKind(resourceRaw);
    const specificName = cleanedTokens[2];

    if (!specificName) {
      return { output: `error: a resource name must be specified.`, isSuccess: false };
    }

    if (kind === 'pod') {
      const p = state.pods.find(pod => pod.name === specificName && pod.namespace === namespace);
      if (!p) {
        return { output: `Error from server (NotFound): pods "${specificName}" not found`, isSuccess: false };
      }

      // Check for CPU starvation scenario description
      let eventMsg = 'Successfully assigned default/' + p.name + ' to minikube';
      let reason = 'Scheduled';
      let type = 'Normal';

      if (p.name === 'payment-processor' && p.status === 'Pending') {
        reason = 'FailedScheduling';
        type = 'Warning';
        eventMsg = '0/1 nodes are available: 1 Insufficient cpu.';
      } else if (p.status === 'OOMKilled' || p.message?.includes('OOMKilled') || (p.name === 'api-gateway' && p.status === 'CrashLoopBackOff')) {
        reason = 'BackOff';
        type = 'Warning';
        eventMsg = 'Back-off restarting failed container "gateway"';
      } else if (p.status === 'ImagePullBackOff') {
        reason = 'Failed';
        type = 'Warning';
        eventMsg = 'Failed to pull image "' + p.image + '": rpc error: code = NotFound';
      } else if (p.message?.includes('Readiness probe failed')) {
        reason = 'Unhealthy';
        type = 'Warning';
        eventMsg = 'Readiness probe failed: HTTP probe failed with statuscode: 404';
      }

      const requestsCpu = p.containers[0]?.resources?.requests?.cpu || '<none>';
      const limitsMem = p.containers[0]?.resources?.limits?.memory || '<none>';

      return {
        output: `Name:         ${p.name}
Namespace:    ${p.namespace}
Priority:     0
Node:         minikube/192.168.49.2
Start Time:   ${p.createdAt}
Labels:       ${Object.entries(p.labels).map(([k, v]) => `${k}=${v}`).join(', ') || '<none>'}
Status:       ${p.status}
IP:           10.244.0.15
Containers:
  ${p.containers[0]?.name || 'app'}:
    Container ID:   docker://283c4a23bdaef
    Image:          ${p.image}
    Port:           ${p.containers[0]?.ports?.join(',') || '<none>'}
    State:          ${p.status === 'Running' ? 'Running' : 'Waiting'}
    Last State:     ${p.name === 'api-gateway' ? 'Terminated (OOMKilled with Exit Code 137)' : 'None'}
    Limits:
      memory:       ${limitsMem}
    Requests:
      cpu:          ${requestsCpu}
    Liveness:       ${p.containers[0]?.livenessProbe ? `http-get http://:port${p.containers[0].livenessProbe.httpGet?.path || '/'} delay=3s` : '<none>'}
    Readiness:      ${p.containers[0]?.readinessProbe ? `http-get http://:port${p.containers[0].readinessProbe.httpGet?.path || '/'} delay=3s` : '<none>'}
Events:
  Type     Reason            Age   From               Message
  ----     ------            ---   ----               -------
  ${type.padEnd(8)} ${reason.padEnd(17)} 2m    default-scheduler  ${eventMsg}`,
        isSuccess: true,
        stateUpdate: {
          executedCommands: [...state.executedCommands, `kubectl describe pod ${specificName}`]
        }
      };
    }

    if (kind === 'service') {
      const s = state.services.find(svc => svc.name === specificName && svc.namespace === namespace);
      if (!s) return { output: `service "${specificName}" not found`, isSuccess: false };
      const epList = s.endpoints && s.endpoints.length > 0 ? s.endpoints.join(',') : '<none>';
      return {
        output: `Name:              ${s.name}
Namespace:         ${s.namespace}
Type:              ${s.type}
IP:                10.96.124.5
Port:              <unset>  ${s.ports[0]?.port}/TCP
TargetPort:        ${s.ports[0]?.targetPort}/TCP
Endpoints:         ${epList}
Session Affinity:  None
Events:            <none>`,
        isSuccess: true,
        stateUpdate: {
          executedCommands: [...state.executedCommands, `kubectl describe service ${specificName}`]
        }
      };
    }

    if (kind === 'hpa') {
      const h = state.hpas.find(hpa => hpa.name === specificName && hpa.namespace === namespace);
      if (!h) return { output: `hpa "${specificName}" not found`, isSuccess: false };
      const ref = state.deployments.find(d => d.name === h.scaleTargetRef.name && d.namespace === namespace);
      const isMissingCpuRequests = ref && !ref.containers[0]?.resources?.requests?.cpu;

      let msg = 'Metrics are active and scraping.';
      if (isMissingCpuRequests) {
        msg = 'Warning  FailedGetResourceMetric  failed to get cpu utilization: missing request for cpu inside targeting deployment workloads';
      }

      return {
        output: `Name:                                                     ${h.name}
Namespace:                                                ${h.namespace}
Reference:                                                ${h.scaleTargetRef.kind}/${h.scaleTargetRef.name}
Metrics:                                                  ( current / target )
  "cpu" on pods:                                          ${h.currentCPU === undefined ? '<unknown>' : `${h.currentCPU}%`} / 80%
Min Replicas:                                             ${h.minReplicas}
Max Replicas:                                             ${h.maxReplicas}
Events:
  Type     Reason                  Age   From                       Message
  ----     ------                  ---   ----                       -------
  ${isMissingCpuRequests ? 'Warning  FailedGetResourceMetric' : 'Normal   SuccessfulRescale'}  2m    horizontal-pod-autoscaler  ${msg}`,
        isSuccess: true,
        stateUpdate: {
          executedCommands: [...state.executedCommands, `kubectl describe hpa ${specificName}`]
        }
      };
    }

    if (kind === 'pvc') {
      const p = state.pvcs.find(pvc => pvc.name === specificName && pvc.namespace === namespace);
      if (!p) return { output: `pvc "${specificName}" not found`, isSuccess: false };
      const eventMsg = p.storageClass === 'premium-ssd-storage'
        ? 'Warning  FailedBinding  2m  volume-provisioner  storageclass premium-ssd-storage not found, claim cannot be bound'
        : 'Normal   SuccessfulBinding  1m  volume-provisioner  Successfully bound to standard-pv';
      return {
        output: `Name:          ${p.name}
Namespace:     ${p.namespace}
StorageClass:  ${p.storageClass || 'standard'}
Status:        ${p.status}
Volume:        ${p.volumeName || ''}
Capacity:      ${p.requestStorage}
Events:
  ${eventMsg}`,
        isSuccess: true,
        stateUpdate: {
          executedCommands: [...state.executedCommands, `kubectl describe pvc ${specificName}`]
        }
      };
    }

    return { output: `kubectl describe for resource "${kind}" is not fully mocked, but the command parsed successfully.`, isSuccess: true };
  }

  // Handle: kubectl logs
  if (action === 'logs') {
    const podName = cleanedTokens[1];
    if (!podName) {
      return { output: 'error: A pod name must be specified.', isSuccess: false };
    }

    const hasPreviousFlag = cleanedTokens.includes('--previous') || cleanedTokens.includes('-p');
    const p = state.pods.find(pod => pod.name === podName && pod.namespace === namespace);

    if (!p) {
      // Find matching pattern (some pods have randomized names)
      const matchingPod = state.pods.find(pod => pod.name.startsWith(podName) && pod.namespace === namespace);
      if (!matchingPod) {
        return { output: `Error from server (NotFound): pods "${podName}" not found`, isSuccess: false };
      }
      return { output: `[${matchingPod.name}] 2026-06-27 INFO Serving traffic cleanly.`, isSuccess: true };
    }

    if (podName === 'api-gateway' && !hasPreviousFlag) {
      return {
        output: 'Starting api-gateway v3.0...\nInitializing security certificates...\n[api-gateway] Loading middleware filters...\nError: FATAL Out Of Memory during routes compilation. Process killed.',
        isSuccess: true,
        stateUpdate: {
          executedCommands: [...state.executedCommands, `kubectl logs ${podName}`]
        }
      };
    }

    if (podName === 'api-gateway' && hasPreviousFlag) {
      return {
        output: '--- Previous Instance Logs ---\n[api-gateway] [2026-06-27 11:58:00] ERROR: OutOfMemory allocating 512MB memory buffers. System memory limit is set to 128MB. Exit status: 137',
        isSuccess: true,
        stateUpdate: {
          executedCommands: [...state.executedCommands, `kubectl logs ${podName} --previous`]
        }
      };
    }

    if (podName === 'log-collector') {
      if (p.message?.includes('Forbidden')) {
        return {
          output: '2026-06-27 INFO Initializing Log-Collector Daemon...\n2026-06-27 ERROR: Failed to bootstrap cluster watcher: Error from server (Forbidden): pods is forbidden: User "system:serviceaccount:default:collector-sa" cannot list resource "pods" in API group ""',
          isSuccess: true,
          stateUpdate: {
            executedCommands: [...state.executedCommands, `kubectl logs ${podName}`]
          }
        };
      } else {
        return {
          output: '2026-06-27 INFO Initializing Log-Collector Daemon...\n2026-06-27 INFO Connected to API Server!\n2026-06-27 INFO Listing pods in default namespace:\n - web-api-5c94 (Running)\n - redis-cache-82c (Running)\n2026-06-27 INFO Watching logs... Success.',
          isSuccess: true,
          stateUpdate: {
            executedCommands: [...state.executedCommands, `kubectl logs ${podName}`]
          }
        };
      }
    }

    if (p.name === 'payment-processor' && p.status === 'Pending') {
      return { output: 'Error from server (BadRequest): container "batch-worker" in pod "payment-processor" is waiting to start: ContainerCreating or Pending scheduler allocations.', isSuccess: false };
    }

    return {
      output: `[${p.name}] 2026-06-27 12:00:01 INFO Application boot finalized.\n[${p.name}] 2026-06-27 12:00:02 INFO Listening on port 8080.\n[${p.name}] 2026-06-27 12:01:45 INFO GET /health - 200 OK`,
      isSuccess: true,
      stateUpdate: {
        executedCommands: [...state.executedCommands, `kubectl logs ${p.name}`]
      }
    };
  }

  // Handle: kubectl apply
  if (action === 'apply') {
    const fIdx = cleanedTokens.findIndex(t => t === '-f');
    const filename = cleanedTokens[fIdx + 1];

    if (!filename) {
      return { output: 'error: Must specify a file manifest to apply with -f.', isSuccess: false };
    }

    const content = manifests[filename];
    if (!content) {
      return { output: `error: the path "${filename}" does not exist in local workstation manifest files.`, isSuccess: false };
    }

    let docs: any[] = [];
    try {
      docs = yaml.loadAll(content).filter(d => d && typeof d === 'object');
    } catch (err: any) {
      return { output: `error: failed to parse YAML: ${err.message}`, isSuccess: false };
    }

    if (docs.length === 0) {
      return { output: 'error: Empty or invalid YAML document.', isSuccess: false };
    }

    let currentPods = [...state.pods];
    let currentDeps = [...state.deployments];
    let currentSvcs = [...state.services];
    let currentSecs = [...state.secrets];
    let currentPvcs = [...state.pvcs];
    let currentRbac = { ...state.rbac };
    const successMessages: string[] = [];

    for (const doc of docs) {
      if (!doc.apiVersion) {
        return { output: 'error: apiVersion is required.', isSuccess: false };
      }
      if (!doc.kind) {
        return { output: 'error: kind is required.', isSuccess: false };
      }
      if (!doc.metadata || !doc.metadata.name) {
        return { output: 'error: metadata.name is required.', isSuccess: false };
      }

      const kind = doc.kind;
      const name = doc.metadata.name;
      const ns = doc.metadata.namespace || namespace;

      if (kind === 'Deployment') {
        const replicas = doc.spec.replicas || 1;
        const image = doc.spec.template.spec.containers[0]?.image || 'nginx:alpine';
        const cpuReq = doc.spec.template.spec.containers[0]?.resources?.requests?.cpu;
        const memLim = doc.spec.template.spec.containers[0]?.resources?.limits?.memory;
        const livenessPath = doc.spec.template.spec.containers[0]?.livenessProbe?.httpGet?.path;
        const readinessPath = doc.spec.template.spec.containers[0]?.readinessProbe?.httpGet?.path;

        const existingDep = currentDeps.find(d => d.name === name && d.namespace === ns);
        const isCpuTooHigh = cpuReq === '4000m';

        const newDep: SimDeployment = {
          name,
          namespace: ns,
          replicas: isCpuTooHigh ? 0 : replicas,
          desiredReplicas: replicas,
          selector: doc.spec.selector,
          templateLabels: doc.spec.template.metadata.labels,
          image,
          rolloutRevision: existingDep ? existingDep.rolloutRevision + 1 : 1,
          rolloutHistory: existingDep
            ? [...existingDep.rolloutHistory, `${existingDep.rolloutRevision + 1}: Image ${image}`]
            : [`1: Image ${image}`],
          status: isCpuTooHigh ? 'Failed' : 'Active',
          containers: doc.spec.template.spec.containers
        };

        currentDeps = [...currentDeps.filter(d => d.name !== name), newDep];

        const newPods: SimPod[] = [];
        if (!isCpuTooHigh) {
          for (let j = 0; j < replicas; j++) {
            const randSuffix = Math.random().toString(36).substring(2, 6);
            const isBrokenLiveness = name === 'broken-api' && livenessPath !== '/health';
            const isBrokenReadiness = name === 'order-service' && readinessPath !== '/ready';
            
            let status: K8sStatus = 'Running';
            let msg = '';
            
            if (isBrokenLiveness) {
              status = 'CrashLoopBackOff';
              msg = 'Liveness probe failed: HTTP probe failed with statuscode: 404';
            } else if (isBrokenReadiness) {
              status = 'Running';
              msg = 'Readiness probe failed: HTTP probe failed with statuscode: 404';
            }

            newPods.push({
              name: `${name}-${randSuffix}`,
              namespace: ns,
              status,
              ready: status === 'Running' && !isBrokenReadiness,
              image: image,
              labels: doc.spec.template.metadata.labels,
              createdAt: new Date().toISOString(),
              restarts: isBrokenLiveness ? 3 : 0,
              message: msg,
              containers: doc.spec.template.spec.containers
            });
          }
        } else {
          newPods.push({
            name,
            namespace: ns,
            status: 'Pending',
            ready: false,
            image,
            labels: doc.spec.template.metadata.labels,
            createdAt: new Date().toISOString(),
            restarts: 0,
            message: '0/1 nodes are available: 1 Insufficient cpu.',
            containers: doc.spec.template.spec.containers
          });
        }

        currentPods = [
          ...currentPods.filter(p => !p.name.startsWith(`${name}-`) && p.name !== name),
          ...newPods
        ];
        successMessages.push(`deployment.apps/${name} configured`);
      }

      else if (kind === 'Pod') {
        const image = doc.spec.containers?.[0]?.image || 'nginx:alpine';
        const cpuReq = doc.spec.containers?.[0]?.resources?.requests?.cpu;
        const isCpuTooHigh = cpuReq === '4000m';
        
        const readinessPath = doc.spec.containers?.[0]?.readinessProbe?.httpGet?.path;
        const isReadinessBroken = name.startsWith('order-service') && readinessPath === '/readiness';

        const updatedPod: SimPod = {
          name,
          namespace: ns,
          status: isCpuTooHigh ? 'Pending' : 'Running',
          ready: !isCpuTooHigh && !isReadinessBroken,
          image,
          labels: doc.metadata.labels || {},
          createdAt: new Date().toISOString(),
          restarts: 0,
          message: isCpuTooHigh 
            ? '0/1 nodes are available: 1 Insufficient cpu.' 
            : (isReadinessBroken ? 'Readiness probe failed: HTTP probe failed with statuscode: 404' : ''),
          containers: doc.spec.containers || []
        };

        currentPods = [...currentPods.filter(p => p.name !== name), updatedPod];
        successMessages.push(`pod/${name} configured`);
      }

      else if (kind === 'Service') {
        const ports = doc.spec.ports || [];
        const selector = doc.spec.selector || {};

        const matchingPods = currentPods.filter(p => {
          return p.namespace === ns && Object.entries(selector).every(([k, v]) => p.labels[k] === v) && p.status === 'Running' && p.ready === true;
        });
        const endpointsList = matchingPods.map(p => '10.244.1.' + Math.floor(Math.random() * 250));

        const newSvc: SimService = {
          name,
          namespace: ns,
          type: doc.spec.type || 'ClusterIP',
          selector,
          ports,
          endpoints: endpointsList
        };

        currentSvcs = [...currentSvcs.filter(s => s.name !== name), newSvc];
        successMessages.push(`service/${name} configured`);
      }

      else if (kind === 'Secret') {
        const newSec: SimSecret = {
          name,
          namespace: ns,
          type: doc.spec.type || 'Opaque',
          data: doc.spec.data || {}
        };
        currentSecs = [...currentSecs.filter(s => s.name !== name), newSec];
        successMessages.push(`secret/${name} configured`);
      }

      else if (kind === 'PersistentVolumeClaim') {
        const storageClass = doc.spec.storageClassName;
        const requestStorage = doc.spec.resources?.requests?.storage || '10Gi';
        const isBound = storageClass === 'standard';

        const newPvc: SimPVC = {
          name,
          namespace: ns,
          storageClass,
          status: isBound ? 'Bound' : 'Pending',
          volumeName: isBound ? 'standard-pv' : undefined,
          requestStorage
        };

        currentPvcs = [...currentPvcs.filter(p => p.name !== name), newPvc];

        if (isBound) {
          currentPods = currentPods.map(p => {
            if (p.message?.includes('PersistentVolumeClaims') || p.message?.includes('claim')) {
              return {
                ...p,
                status: 'Running' as const,
                message: ''
              };
            }
            return p;
          });
        }
        successMessages.push(`persistentvolumeclaim/${name} configured`);
      }

      else if (kind === 'Role') {
        const newRole = {
          name,
          namespace: ns,
          rules: doc.rules || []
        };
        const updatedRoles = [...currentRbac.roles.filter(r => r.name !== name), newRole];
        currentRbac = {
          ...currentRbac,
          roles: updatedRoles
        };
        successMessages.push(`role.rbac.authorization.k8s.io/${name} configured`);
      }

      else if (kind === 'RoleBinding') {
        const subjects = doc.subjects || [];
        const roleRef = doc.roleRef || {};
        const newBinding = {
          name,
          namespace: ns,
          roleName: roleRef.name || '',
          subjectName: subjects[0]?.name || ''
        };
        const updatedBindings = [...currentRbac.roleBindings.filter(b => b.name !== name), newBinding];
        currentRbac = {
          ...currentRbac,
          roleBindings: updatedBindings
        };

        if (name === 'collector-binding') {
          currentPods = currentPods.map(p => {
            if (p.name === 'log-collector') {
              return {
                ...p,
                message: ''
              };
            }
            return p;
          });
        }
        successMessages.push(`rolebinding.rbac.authorization.k8s.io/${name} configured`);
      }

      else {
        successMessages.push(`${kind}/${name} applied successfully (simulated).`);
      }
    }

    // Re-evaluate endpoints for all services based on updated pods
    currentSvcs = currentSvcs.map(svc => {
      const matchingPods = currentPods.filter(p => {
        const labels = p.labels || {};
        const isReady = p.status === 'Running' && p.ready === true;
        return p.namespace === svc.namespace && Object.entries(svc.selector || {}).every(([k, v]) => labels[k] === v) && isReady;
      });
      const endpointsList = matchingPods.map((_, idx) => `10.244.1.${10 + idx}`);
      return {
        ...svc,
        endpoints: endpointsList
      };
    });

    return {
      output: successMessages.join('\n'),
      isSuccess: true,
      stateUpdate: {
        pods: currentPods,
        deployments: currentDeps,
        services: currentSvcs,
        secrets: currentSecs,
        pvcs: currentPvcs,
        rbac: currentRbac,
        executedCommands: [...state.executedCommands, `kubectl apply -f ${filename}`]
      }
    };
  }

  // Handle: kubectl set
  if (action === 'set') {
    const sub = cleanedTokens[1]; // e.g. "image"
    if (sub === 'image') {
      const target = cleanedTokens[2]; // e.g. "deployment/web-portal" or "deploy/web-portal"
      const imageSpec = cleanedTokens[3]; // e.g. "portal-web=nginx:alpine" or "nginx=nginx:alpine" or "payment-api=payment-api:v2.4"
      
      if (!target || !imageSpec) {
        return { output: 'error: Must specify resource type/name and containerName=image.', isSuccess: false };
      }

      const parts = target.split('/');
      const kind = normalizeResourceKind(parts[0] || '');
      const name = parts[1];

      if (kind === 'deployment' && name) {
        const dep = state.deployments.find(d => d.name === name && d.namespace === namespace);
        if (!dep) {
          return { output: `error: deployments.apps "${name}" not found`, isSuccess: false };
        }

        const [containerName, targetImage] = imageSpec.split('=');
        if (!targetImage) {
          return { output: 'error: invalid image specification, must be containerName=image', isSuccess: false };
        }

        // Update deployment and linked pods!
        const updatedDeps = state.deployments.map(d => {
          if (d.name === name && d.namespace === namespace) {
            const updatedContainers = d.containers.map((c, i) => {
              if (i === 0 || c.name === containerName) {
                return { ...c, image: targetImage };
              }
              return c;
            });
            return {
              ...d,
              image: targetImage,
              rolloutRevision: d.rolloutRevision + 1,
              status: 'Active' as const,
              containers: updatedContainers
            };
          }
          return d;
        });

        const updatedPods = state.pods.map(p => {
          if (p.name.startsWith(name) && p.namespace === namespace) {
            const updatedContainers = p.containers.map((c, i) => {
              if (i === 0 || c.name === containerName) {
                return { ...c, image: targetImage };
              }
              return c;
            });
            return {
              ...p,
              status: 'Running' as const,
              ready: true,
              image: targetImage,
              restarts: 0,
              message: '',
              containers: updatedContainers
            };
          }
          return p;
        });

        return {
          output: `deployment.apps/${name} image updated`,
          isSuccess: true,
          stateUpdate: {
            deployments: updatedDeps,
            pods: updatedPods,
            executedCommands: [...state.executedCommands, `kubectl set image ${target} ${imageSpec}`]
          }
        };
      }
    }

    if (sub === 'env') {
      const target = cleanedTokens[2]; // e.g. "deployment/api-deploy" or "deploy/api-deploy"
      if (!target) {
        return { output: 'error: Must specify resource type/name.', isSuccess: false };
      }

      const parts = target.split('/');
      const kind = normalizeResourceKind(parts[0] || '');
      const name = parts[1] || cleanedTokens[3];

      if (kind === 'deployment' && name) {
        const dep = state.deployments.find(d => d.name === name);
        if (!dep) {
          return { output: `error: deployments.apps "${name}" not found`, isSuccess: false };
        }

        return {
          output: `deployment.apps/${name} env updated`,
          isSuccess: true,
          stateUpdate: {
            executedCommands: [...state.executedCommands, `kubectl set env ${target} ${cleanedTokens.slice(3).join(' ')}`]
          }
        };
      }
    }

    return { output: 'error: unsupported set command or arguments.', isSuccess: false };
  }

  // Handle: kubectl patch
  if (action === 'patch') {
    const resourceRaw = cleanedTokens[1];
    const targetName = cleanedTokens[2];
    const patchIdx = cleanedTokens.findIndex(t => t === '-p' || t === '--patch');
    const patchContent = cleanedTokens[patchIdx + 1];

    if (!resourceRaw || !targetName || !patchContent) {
      return { output: 'error: Must specify resource, name, and patch content with -p.', isSuccess: false };
    }

    const kind = normalizeResourceKind(resourceRaw);

    // Simulated parsing of patches (e.g. Service selector alignment or Deployment liveness path update)
    if (kind === 'service' && targetName === 'web-service') {
      if (patchContent.includes('"app":"web-server"') || patchContent.includes('web-server')) {
        const updatedSvcs = state.services.map(s => {
          if (s.name === 'web-service') {
            return { ...s, selector: { app: 'web-server' }, endpoints: ['10.244.1.5', '10.244.1.6'] };
          }
          return s;
        });
        return {
          output: 'service/web-service patched',
          isSuccess: true,
          stateUpdate: {
            services: updatedSvcs,
            executedCommands: [...state.executedCommands, `kubectl patch service ${targetName}`]
          }
        };
      }
    }

    if (kind === 'service' && targetName === 'db-service') {
      if (patchContent.includes('backend') || patchContent.includes('database')) {
        const updatedSvcs = state.services.map(s => {
          if (s.name === 'db-service') {
            return { ...s, selector: { role: 'database', tier: 'backend' }, endpoints: ['10.244.0.15'] };
          }
          return s;
        });
        return {
          output: 'service/db-service patched',
          isSuccess: true,
          stateUpdate: {
            services: updatedSvcs,
            executedCommands: [...state.executedCommands, `kubectl patch service ${targetName}`]
          }
        };
      }
    }

    if (kind === 'deployment' && targetName === 'broken-api') {
      if (patchContent.includes('/health')) {
        // Update both deployment and pod liveness path!
        const updatedPods = state.pods.map(p => {
          if (p.name.startsWith('broken-api')) {
            return {
              ...p,
              status: 'Running' as const,
              ready: true,
              restarts: 0,
              message: '',
              containers: [{
                ...p.containers[0],
                livenessProbe: { httpGet: { path: '/health', port: 8080 } }
              }]
            };
          }
          return p;
        });
        return {
          output: 'deployment.apps/broken-api patched',
          isSuccess: true,
          stateUpdate: {
            pods: updatedPods,
            executedCommands: [...state.executedCommands, `kubectl patch deployment ${targetName}`]
          }
        };
      }
    }

    return { output: `patch applied to ${kind}/${targetName} (simulated).`, isSuccess: true };
  }

  // Handle: kubectl scale
  if (action === 'scale') {
    const resourceRaw = cleanedTokens[1];
    const replicasFlag = cleanedTokens.find(t => t.startsWith('--replicas='));
    const replicas = replicasFlag ? parseInt(replicasFlag.split('=')[1], 10) : 1;

    if (!resourceRaw) return { output: 'error: Must specify resource and target to scale.', isSuccess: false };
    
    const parts = resourceRaw.split('/');
    const kind = normalizeResourceKind(parts[0] || cleanedTokens[1]);
    const name = parts[1] || cleanedTokens[2];

    if (kind === 'deployment' || kind === 'coredns') {
      const depName = name || cleanedTokens[2];
      const dep = state.deployments.find(d => d.name === depName) || (depName === 'coredns' ? state.deployments.find(d => d.name === 'coredns') : null);
      if (depName === 'coredns') {
        const updatedDeps = state.deployments.map(d => d.name === 'coredns' ? { ...d, replicas, desiredReplicas: replicas } : d);
        return {
          output: `deployment.apps/coredns scaled`,
          isSuccess: true,
          stateUpdate: {
            deployments: updatedDeps,
            dnsServerActive: replicas > 0,
            executedCommands: [...state.executedCommands, `kubectl scale deployment coredns --replicas=${replicas}`]
          }
        };
      }
    }
  }

  // Handle: kubectl rollout
  if (action === 'rollout') {
    const sub = cleanedTokens[1];
    const target = cleanedTokens[2];

    if (!sub || !target) {
      return { output: 'error: Must specify rollout subcommand and target (e.g. deployment/payment-api).', isSuccess: false };
    }

    const parts = target.split('/');
    const name = parts[1] || cleanedTokens[3];

    if (sub === 'undo' && name) {
      const dep = state.deployments.find(d => d.name === name);
      if (dep) {
        // Revert deployment image to previous version!
        const isBrokenRollout = dep.image === 'payment-api:v2.5-broken';
        const targetImage = isBrokenRollout ? 'payment-api:v2.4' : dep.image;

        const updatedDeps = state.deployments.map(d => {
          if (d.name === name) {
            return {
              ...d,
              image: targetImage,
              rolloutRevision: d.rolloutRevision + 1,
              status: 'Active' as const,
              containers: [{ ...d.containers[0], image: targetImage }]
            };
          }
          return d;
        });

        const updatedPods = state.pods.map(p => {
          if (p.name.startsWith(name)) {
            return {
              ...p,
              status: 'Running' as const,
              ready: true,
              image: targetImage,
              restarts: 0,
              message: '',
              containers: [{ ...p.containers[0], image: targetImage }]
            };
          }
          return p;
        });

        return {
          output: `deployment.apps/${name} rolled back`,
          isSuccess: true,
          stateUpdate: {
            deployments: updatedDeps,
            pods: updatedPods,
            executedCommands: [...state.executedCommands, `kubectl rollout undo deployment/${name}`]
          }
        };
      }
    }

    if (sub === 'status' && name) {
      const dep = state.deployments.find(d => d.name === name);
      if (dep) {
        if (dep.image === 'payment-api:v2.5-broken' || dep.image === 'nginx:alpne') {
          return { output: 'Waiting for deployment "payment-api" rollout to finish: 0 of 1 updated replicas are available (ImagePullBackOff)...', isSuccess: true };
        }
        return { output: `deployment "${name}" successfully rolled out`, isSuccess: true };
      }
    }

    if (sub === 'history' && name) {
      const dep = state.deployments.find(d => d.name === name);
      if (dep) {
        return { output: `REVISION  CHANGE-CAUSE\n1         Initial launch\n2         Updated to v2.5-broken`, isSuccess: true };
      }
    }
  }

  // Handle delete
  if (action === 'delete') {
    const resourceRaw = cleanedTokens[1];
    const name = cleanedTokens[2];
    if (resourceRaw && name) {
      const kind = normalizeResourceKind(resourceRaw);
      if (kind === 'networkpolicy' && name === 'restrict-db-traffic') {
        return {
          output: 'networkpolicy.networking.k8s.io "restrict-db-traffic" deleted',
          isSuccess: true,
          stateUpdate: {
            networkPolicies: [],
            executedCommands: [...state.executedCommands, `kubectl delete networkpolicy ${name}`]
          }
        };
      }
      if (kind === 'pod' && name === 'stuck-pod') {
        const hasForce = cleanedTokens.includes('--force');
        const hasGrace = cleanedTokens.includes('--grace-period=0');

        if (hasForce && hasGrace) {
          const updatedPods = state.pods.filter(p => p.name !== 'stuck-pod');
          return {
            output: 'warning: Immediate deletion does not wait for confirmation.\npod "stuck-pod" force deleted.',
            isSuccess: true,
            stateUpdate: {
              pods: updatedPods,
              executedCommands: [...state.executedCommands, 'kubectl delete pod stuck-pod --force --grace-period=0']
            }
          };
        } else {
          return { output: 'Deletion in progress... (pod is stuck in Terminating, waiting for volumes unmount. Use --force --grace-period=0 to clear)', isSuccess: true };
        }
      }
    }
  }

  // Handle top
  if (action === 'top') {
    const resourceRaw = cleanedTokens[1];
    if (resourceRaw === 'pods') {
      let out = 'NAME                     CPU(cores)   MEMORY(bytes)\n';
      state.pods.forEach(p => {
        out += `${p.name.padEnd(24)} ${ (p.cpuUsage || '12m').padEnd(12) } ${ p.memoryUsage || '42Mi' }\n`;
      });
      return { output: out, isSuccess: true };
    }
  }

  // Fallback error message for unsupported parameters on valid commands
  return { output: `error: unsupported options or arguments for "kubectl ${action}".`, isSuccess: false };
}
