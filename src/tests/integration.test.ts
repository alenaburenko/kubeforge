import { executeKubectl } from '../simulation/k8sEngine';
import { kubernetesScenarios } from '../simulation/scenarios';
import { INCIDENT_MANIFESTS } from '../components/TerminalSimulator';
import { SimulationState, VerificationRule } from '../simulation/types';

// Simple helper to evaluate verification rules programmatically in the test runner
function testCheckVerificationRule(rule: VerificationRule, state: SimulationState): boolean {
  try {
    const ns = rule.targetNamespace || state.currentNamespace;
    
    if (rule.type === 'resourceExists') {
      if (rule.targetKind === 'Pod') return state.pods.some(p => p.name.startsWith(rule.targetName) && p.namespace === ns);
      if (rule.targetKind === 'Service') return state.services.some(s => s.name === rule.targetName && s.namespace === ns);
      if (rule.targetKind === 'Deployment') return state.deployments.some(d => d.name === rule.targetName && d.namespace === ns);
      if (rule.targetKind === 'Secret') return state.secrets.some(s => s.name === rule.targetName && s.namespace === ns);
      if (rule.targetKind === 'RoleBinding') return state.rbac.roleBindings.some(b => b.name === rule.targetName && b.namespace === ns);
    }

    if (rule.type === 'resourceDoesNotExist') {
      if (rule.targetKind === 'Pod') return !state.pods.some(p => p.name.startsWith(rule.targetName) && p.namespace === ns);
      if (rule.targetKind === 'Service') return !state.services.some(s => s.name === rule.targetName && s.namespace === ns);
      if (rule.targetKind === 'Deployment') return !state.deployments.some(d => d.name === rule.targetName && d.namespace === ns);
      if (rule.targetKind === 'NetworkPolicy') return !state.networkPolicies.some(np => np.name === rule.targetName && np.namespace === ns);
    }

    if (rule.type === 'podStatus') {
      const p = state.pods.find(pod => pod.name.startsWith(rule.targetName) && pod.namespace === ns);
      if (!p) return false;
      return p.status === rule.expectedValue;
    }

    if (rule.type === 'podReady') {
      const p = state.pods.find(pod => pod.name.startsWith(rule.targetName) && pod.namespace === ns);
      if (!p) return false;
      return p.status === 'Running' && p.ready === true;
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

    if (rule.type === 'replicasReady') {
      const d = state.deployments.find(dep => dep.name === rule.targetName && dep.namespace === ns);
      if (!d) return false;
      return d.replicas === d.desiredReplicas && d.status === 'Active';
    }

    if (rule.type === 'serviceHasEndpoints') {
      const s = state.services.find(svc => svc.name === rule.targetName && svc.namespace === ns);
      if (!s) return false;
      const matchingPods = state.pods.filter(p => {
        if (p.namespace !== ns) return false;
        return Object.entries(s.selector).every(([k, v]) => p.labels[k] === v);
      });
      return matchingPods.length > 0 && matchingPods.every(p => p.status === 'Running' && p.ready === true);
    }

    if (rule.type === 'environmentVariableExists') {
      const dep = state.deployments.find(d => d.name === rule.targetName && d.namespace === ns);
      if (!dep) return false;
      const pathParts = rule.fieldPath?.split('.') || [];
      const containerIdx = pathParts[1] ? parseInt(pathParts[1], 10) : 0;
      const container = dep.containers?.[containerIdx];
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

    if (rule.type === 'pvcBound') {
      const p = state.pvcs.find(pvc => pvc.name === rule.targetName && pvc.namespace === ns);
      if (!p) return false;
      return p.status === 'Bound';
    }

    if (rule.type === 'hpaConfigured') {
      const hpa = state.hpas.find(h => h.name === rule.targetName && h.namespace === ns);
      if (!hpa) return false;
      if (rule.fieldPath === 'minReplicas') return hpa.minReplicas === rule.expectedValue;
      if (rule.fieldPath === 'maxReplicas') return hpa.maxReplicas === rule.expectedValue;
      if (rule.fieldPath === 'targetCPU') return hpa.targetCPU === rule.expectedValue;
      return true;
    }

    if (rule.type === 'rolloutHealthy') {
      const d = state.deployments.find(dep => dep.name === rule.targetName && dep.namespace === ns);
      if (!d) return false;
      return d.status === 'Active' && d.replicas > 0;
    }

    if (rule.type === 'dnsResolvable') {
      const coredns = state.deployments.find(dep => dep.name === 'coredns' && dep.namespace === 'kube-system');
      return !!(coredns && coredns.replicas > 0 && coredns.status === 'Active');
    }

    if (rule.type === 'commandWasExecuted') {
      return state.executedCommands.some(cmd => cmd.includes(rule.expectedValue));
    }

    return false;
  } catch (err) {
    return false;
  }
}

async function runIntegrationTest() {
  console.log('====================================================');
  console.log('      KUBERNETES INCIDENT LAB INTEGRATION TEST      ');
  console.log('====================================================\n');

  let passedAll = true;
  const results: { name: string; success: boolean; details?: string }[] = [];

  for (const scenario of kubernetesScenarios) {
    console.log(`Testing Scenario: ${scenario.title} (${scenario.id})...`);
    
    // Boot initial state and manifests
    let state = JSON.parse(JSON.stringify(scenario.initialState)) as SimulationState;
    const manifests = JSON.parse(JSON.stringify(INCIDENT_MANIFESTS[scenario.id] || {})) as Record<string, string>;

    // List of commands to execute for resolution
    const commands: string[] = [];

    // Setup and simulate user action for each scenario
    if (scenario.id === 'scen-cpu-starvation') {
      manifests['payment-processor.yaml'] = manifests['payment-processor.yaml'].replace('cpu: 4000m', 'cpu: 100m');
      commands.push('kubectl apply -f payment-processor.yaml');
    } 
    else if (scenario.id === 'scen-oomkilled') {
      manifests['api-gateway.yaml'] = manifests['api-gateway.yaml'].replace('memory: 128Mi', 'memory: 512Mi');
      commands.push('kubectl apply -f api-gateway.yaml');
    }
    else if (scenario.id === 'scen-imagepull') {
      commands.push('kubectl set image deployment/web-portal portal-web=nginx:alpine');
    }
    else if (scenario.id === 'scen-readiness') {
      manifests['order-service.yaml'] = manifests['order-service.yaml'].replace('path: /readiness', 'path: /ready');
      commands.push('kubectl apply -f order-service.yaml');
    }
    else if (scenario.id === 'scen-selector-mismatch') {
      commands.push(`kubectl patch svc db-service -p '{"spec":{"selector":{"role":"database","tier":"backend"}}}'`);
    }
    else if (scenario.id === 'scen-targetport-mismatch') {
      manifests['dashboard-svc.yaml'] = manifests['dashboard-svc.yaml'].replace('targetPort: 8', 'targetPort: 8080');
      commands.push('kubectl apply -f dashboard-svc.yaml');
    }
    else if (scenario.id === 'scen-coredns-outage') {
      commands.push('kubectl scale deployment/coredns -n kube-system --replicas=2');
    }
    else if (scenario.id === 'scen-networkpolicy') {
      commands.push('kubectl delete networkpolicy restrict-db-traffic');
    }
    else if (scenario.id === 'scen-pvc-pending') {
      manifests['mysql-claim.yaml'] = manifests['mysql-claim.yaml'].replace('storageClassName: premium-ssd-storage', 'storageClassName: standard');
      commands.push('kubectl apply -f mysql-claim.yaml');
    }
    else if (scenario.id === 'scen-hpa-unknown') {
      manifests['scalable-web.yaml'] = `apiVersion: apps/v1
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
        image: nginx:alpine
        resources:
          requests:
            cpu: 100m`;
      commands.push('kubectl apply -f scalable-web.yaml');
    }
    else if (scenario.id === 'scen-rbac-forbidden') {
      commands.push('kubectl apply -f rbac.yaml');
    }
    else if (scenario.id === 'scen-rollout-stuck') {
      commands.push('kubectl rollout undo deployment/payment-api');
    }

    // Execute each command and update the state
    for (const cmd of commands) {
      const res = executeKubectl(cmd, state, manifests);
      if (!res.isSuccess) {
        console.error(`  ❌ Command execution failed: "${cmd}". Output: ${res.output}`);
        passedAll = false;
        results.push({ name: scenario.title, success: false, details: `Command failed: "${cmd}"` });
        break;
      }
      if (res.stateUpdate) {
        state = { ...state, ...res.stateUpdate } as SimulationState;
      }
    }

    // Evaluate verification rules
    let scenarioSuccess = true;
    for (const rule of scenario.verificationRules) {
      const rulePassed = testCheckVerificationRule(rule, state);
      if (!rulePassed) {
        console.error(`  ❌ Rule failed: ${rule.failMessage} (Target: ${rule.targetKind}/${rule.targetName})`);
        scenarioSuccess = false;
        passedAll = false;
      } else {
        console.log(`  ✅ Rule passed: ${rule.successMessage}`);
      }
    }

    if (scenarioSuccess) {
      console.log(`  🎉 ${scenario.title} PASSED!\n`);
      results.push({ name: scenario.title, success: true });
    } else {
      results.push({ name: scenario.title, success: false, details: 'One or more verification rules failed' });
    }
  }

  console.log('====================================================');
  console.log('                  TEST SUMMARY                      ');
  console.log('====================================================');
  results.forEach(r => {
    const status = r.success ? '✅ PASSED' : '❌ FAILED';
    console.log(`${r.name.padEnd(50)}: ${status} ${r.details ? `(${r.details})` : ''}`);
  });
  console.log('====================================================');

  if (passedAll) {
    console.log('\n🌟 ALL 12 INCIDENT SCENARIOS PASSED INTEGRATION TESTS SUCCESSFULLY!');
    process.exit(0);
  } else {
    console.error('\n🚨 INTEGRATION TESTS FAILED. CHECK ERRORS ABOVE.');
    process.exit(1);
  }
}

runIntegrationTest();
