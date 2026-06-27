import { LessonStep } from '../types';

export const kubernetesLessons: { [key: string]: LessonStep } = {
  '00-introduction': {
    id: 'k8s-00',
    title: '00-introduction',
    description: 'Explain Kubernetes container orchestration, control plane components, and architecture.',
    objectives: [
      'Understand why orchestration is needed when scaling past single nodes.',
      'Explain control plane roles (api-server, etcd, controller-manager, scheduler).',
      'Explain worker node agents (kubelet, kube-proxy, container runtime).'
    ],
    prerequisites: ['Basic Docker understanding.'],
    duration: 15,
    commands: [
      {
        command: 'kubectl version --client',
        description: 'Check the Kubernetes CLI version.',
        expectedOutput: 'Client Version: v1.28.2\nKustomize Version: v5.0.4-0.20230601165947-6ce0bb390c38'
      },
      {
        command: 'kubectl cluster-info',
        description: 'Verify the connection to the Kubernetes cluster.',
        expectedOutput: 'Kubernetes control plane is running at https://127.0.0.1:6443\nCoreDNS is running at https://127.0.0.1:6443/api/v1/namespaces/kube-system/services/kube-dns:dns/proxy'
      }
    ],
    explanation: 'Kubernetes is a declarative system. You describe your desired state (e.g. "I want 3 replicas of my web app running"), and the Control Plane continuously reconciles the actual state to match it. Key controllers monitor Node failures, schedule Pods to available capacity, and handle load balancing automatically.',
    commonMistakes: [
      'Confusing Pods with containers. A Pod is the smallest deployable unit in Kubernetes and can host one or more tightly coupled containers sharing network and storage namespaces.'
    ],
    cleanup: 'No resources created.',
    exercises: [
      'Explain the lifecycle of a Pod from Pending to Running.',
      'Research how etcd uses Raft consensus to guarantee high availability.'
    ],
    challenge: {
      title: 'Cluster Status Check',
      description: 'Your Kubernetes client cannot talk to the cluster. Diagnose if the problem is server-side or configuration-related.',
      difficulty: 'Easy',
      initialState: 'cluster_unreachable',
      hints: [
        'Check if your KUBECONFIG is correct.',
        'Ensure the local cluster (e.g., Minikube or Docker Desktop Kubernetes) is started.'
      ],
      correctCommands: ['kubectl cluster-info'],
      simulatedFailureOutput: 'The connection to the server localhost:8080 was refused - did you specify the right host or port?',
      simulatedSuccessOutput: 'Kubernetes control plane is running at https://kubernetes.docker.internal:6443\nCoreDNS is running...'
    },
    verificationChecklist: ['kubectl is present.', 'Can communicate with control plane api-server.']
  },
  '01-installation': {
    id: 'k8s-01',
    title: '01-installation',
    description: 'Set up a local single-node cluster using Minikube or Docker Desktop.',
    objectives: [
      'Enable Kubernetes in Docker Desktop or install minikube.',
      'Understand the kubeconfig configuration structure.'
    ],
    prerequisites: ['Homebrew installed.'],
    duration: 20,
    commands: [
      {
        command: 'brew install minikube',
        description: 'Install Minikube for local cluster administration.',
        expectedOutput: '==> Downloading minikube...\n🍺  minikube was successfully installed!'
      },
      {
        command: 'minikube start --driver=docker',
        description: 'Start a single-node local Kubernetes cluster inside Docker.',
        expectedOutput: '😄  minikube v1.31.2 on Darwin 14.1\n✨  Using the docker driver based on user configuration\n👍  Starting control plane node minikube in cluster minikube\n🔗  Configured local host tunnel...'
      }
    ],
    explanation: 'Minikube runs a virtual cluster using a Docker container or VM. It configures the kubectl client on your host system by writing credentials and server endpoints into `~/.kube/config`.',
    commonMistakes: ['Trying to run minikube with virtualbox driver when no virtualbox is installed. Prefer the docker driver.'],
    cleanup: 'minikube delete',
    exercises: ['Examine the contents of your kubeconfig file using `cat ~/.kube/config`.'],
    challenge: {
      title: 'Context Verification',
      description: 'Switch your current kubectl context to point to the "minikube" cluster to start managing deployments.',
      difficulty: 'Easy',
      initialState: 'wrong_context',
      hints: ['Use `kubectl config use-context minikube`.'],
      correctCommands: ['kubectl config use-context minikube'],
      simulatedFailureOutput: 'Switched context to "aws-prod" instead of minikube.',
      simulatedSuccessOutput: 'Switched to context "minikube".'
    },
    verificationChecklist: ['minikube status shows active.', 'kubectl context matches minikube cluster.']
  },
  '02-first-steps': {
    id: 'k8s-02',
    title: '02-first-steps',
    description: 'Deploy your first Pod and inspect state using basic kubectl commands.',
    objectives: [
      'Create and manage lightweight Pods.',
      'Understand declarative versus imperative setups.'
    ],
    prerequisites: ['Active cluster.'],
    duration: 15,
    commands: [
      {
        command: 'kubectl run web-pod --image=nginx:alpine',
        description: 'Run an Nginx pod imperatively.',
        expectedOutput: 'pod/web-pod created'
      },
      {
        command: 'kubectl get pods',
        description: 'List all pods in the default namespace.',
        expectedOutput: 'NAME      READY   STATUS    RESTARTS   AGE\nweb-pod   1/1     Running   0          12s'
      }
    ],
    explanation: '`kubectl run` is an imperative shortcut to immediately launch a simple Pod. In production, we write declarative YAML manifests and deploy them using `kubectl apply -f manifest.yaml`.',
    commonMistakes: ['Forgetting that imperative pods are not self-healing; if they crash or node dies, they are not rescheduled. Use Deployments instead.'],
    cleanup: 'kubectl delete pod web-pod',
    exercises: ['Examine the raw JSON/YAML state of your pod using `kubectl get pod web-pod -o yaml`.'],
    challenge: {
      title: 'Pod Logs Diagnostic',
      description: 'A newly deployed pod named "logger-pod" is exiting. Fetch the stdout logs to inspect what the container wrote to console.',
      difficulty: 'Easy',
      initialState: 'unfetched_logs',
      hints: ['Use `kubectl logs logger-pod`.'],
      correctCommands: ['kubectl logs logger-pod'],
      simulatedFailureOutput: 'Did you forget to read pod logs?',
      simulatedSuccessOutput: '2026-06-26 20:20:01 INFO Starting application logger...\n2026-06-26 20:20:02 ERROR Missing DB_PASSWORD env var. Aborting!'
    },
    verificationChecklist: ['Logs successfully read and reason of failure identified.']
  },
  '03-core-concepts': {
    id: 'k8s-03',
    title: '03-core-concepts',
    description: 'Deployments, ReplicaSets, Services, and Namespaces.',
    objectives: [
      'Create multi-replica self-healing applications with Deployments.',
      'Configure cluster load balancing and routing using Services.'
    ],
    prerequisites: [],
    duration: 25,
    commands: [
      {
        command: 'kubectl create namespace development',
        description: 'Create an isolated logical namespace.',
        expectedOutput: 'namespace/development created'
      }
    ],
    explanation: 'A Deployment manages a ReplicaSet, which ensures a specified number of Pod replicas are running at all times. A Service provides a stable IP address and DNS name to route load-balanced traffic across these dynamic Pod replicas.',
    commonMistakes: ['Exposing pods using ClusterIP service and trying to access them directly from the internet. Use NodePort or LoadBalancer instead.'],
    cleanup: 'kubectl delete ns development',
    exercises: ['Deploy a 3-replica web app deployment and scale it up and down using `kubectl scale`.'],
    challenge: {
      title: 'Service Port Wiring',
      description: 'Your deployment is running but the ClusterIP service cannot route requests to the pods. The web containers inside pods listen on port 8080. Create a Service named "app-service" pointing to container port 8080.',
      difficulty: 'Medium',
      initialState: 'broken_port_mapping',
      hints: [
        'The targetPort of the Service MUST match the containerPort of your Deployment Pod template.'
      ],
      correctCommands: ['kubectl expose deployment web-app --name=app-service --port=80 --target-port=8080'],
      simulatedFailureOutput: 'Error: Connection refused. Service routed to default targetPort 80 but container listens on 8080.',
      simulatedSuccessOutput: 'service/app-service exposed successfully mapping service port 80 -> target port 8080.'
    },
    verificationChecklist: ['Service endpoints show active Pod IP addresses.']
  },
  '04-real-project': {
    id: 'k8s-04',
    title: '04-real-project',
    description: 'Write complete declarative manifests for full-stack apps with ConfigMaps and Secrets.',
    objectives: [
      'Externalize configuration variables using ConfigMaps.',
      'Handle sensitive credentials securely using Secrets.',
      'Integrate environmental variables in Deployment templates.'
    ],
    prerequisites: [],
    duration: 30,
    commands: [],
    explanation: 'ConfigMaps store non-sensitive key-value pairs used by app processes. Secrets store Base64-encoded strings (like tokens or passwords). Both are injected as environment variables or mounted files inside containers, promoting separation of code and configuration.',
    commonMistakes: ['Committing plain text passwords inside deployment YAML configurations.'],
    cleanup: 'kubectl delete secrets,configmaps --all',
    exercises: ['Create a database credential secret and read it inside a test container.'],
    challenge: {
      title: 'Inject Secure Environment',
      description: 'Your backend app deployment "api-deploy" is crashing because it lacks the database password environment variable. Inject a secret named "db-credentials" containing "password=super-secret" as an environment variable named "DB_PASS" inside the deployment template.',
      difficulty: 'Hard',
      initialState: 'missing_secret_mapping',
      hints: [
        'Reference the secret inside the container spec: env -> valueFrom -> secretKeyRef.'
      ],
      correctCommands: [
        'kubectl create secret generic db-credentials --from-literal=password=super-secret',
        'kubectl set env deployment/api-deploy --from=secret/db-credentials'
      ],
      simulatedFailureOutput: 'Fatal error: NullPointerException when reading password configuration.',
      simulatedSuccessOutput: 'Environment variable DB_PASS successfully injected from secret db-credentials! Pod runs stably.'
    },
    verificationChecklist: ['Credentials secret exists.', 'Deployment processes read environment variables correctly.']
  },
  '05-debugging': {
    id: 'k8s-05',
    title: '05-debugging',
    description: 'Diagnose CrashLoopBackOff, ImagePullBackOff, Pending Pods, and broken probes.',
    objectives: [
      'Debug ImagePullBackOff due to misspelled image tags or registry credentials.',
      'Fix CrashLoopBackOff due to bad startup configurations.',
      'Trace unschedulable Pending Pods (resource limits, node selectors).'
    ],
    prerequisites: [],
    duration: 30,
    commands: [
      {
        command: 'kubectl describe pod error-pod',
        description: 'Read detailed events and controller logs for an unhealthy Pod.',
        expectedOutput: 'Events:\n  Type     Reason     Age                  From               Message\n  ----     ------     ---                  ----               -------\n  Normal   Scheduled  41s                  default-scheduler  Successfully assigned default/error-pod to minikube\n  Warning  Failed     12s (x3 over 38s)    kubelet            Failed to pull image "nginx:alpne": rpc error: code = NotFound'
      }
    ],
    explanation: 'Kubernetes states tell the story:\n- `ImagePullBackOff`: Registry cannot be reached, image tag does not exist, or authentication is required.\n- `CrashLoopBackOff`: Container starts but repeatedly crashes on boot (check container stdout logs!).\n- `Pending`: No node has sufficient resources (CPU/Memory) or matches labels.',
    commonMistakes: ['Running `kubectl describe` and forgetting to check container stdout logs using `kubectl logs` for CrashLoopBackoffs.'],
    cleanup: 'kubectl delete pod error-pod',
    exercises: ['Simulate an OutOfMemory (OOMKilled) container termination and find it in pod status.'],
    challenge: {
      title: 'CrashLoopBackOff Deep Dive',
      description: 'A deployment "broken-api" has status CrashLoopBackOff. Identify and fix the problem. The container is exiting immediately because the liveness health probe is querying "/healthz" but the server only listens on "/health". Fix the liveness probe path.',
      difficulty: 'Hard',
      initialState: 'probe_failure_state',
      hints: [
        'Describe the pod to verify if liveness probes are failing.',
        'Edit the Deployment yaml and change livenessProbe.httpGet.path to "/health".'
      ],
      correctCommands: ['kubectl patch deployment broken-api --type="json" -p=\'[{"op": "replace", "path": "/spec/template/spec/containers/0/livenessProbe/httpGet/path", "value": "/health"}]\''],
      simulatedFailureOutput: 'Liveness probe failed: HTTP probe failed with statuscode: 404',
      simulatedSuccessOutput: 'Liveness probe successfully updated to /health. Pod transitioned to READY state!'
    },
    verificationChecklist: ['Pod completes readiness and liveness checks.', 'Controller marks status as active.']
  },
  '06-production': {
    id: 'k8s-06',
    title: '06-production',
    description: 'Configure HPA (Horizontal Pod Autoscaler), rolling updates, resource limits, and affinity.',
    objectives: [
      'Establish robust resource requests and limits to prevent noisy-neighbor syndromes.',
      'Configure Horizontal Pod Autoscaler based on CPU usage parameters.',
      'Configure graceful termination lifecycles.'
    ],
    prerequisites: [],
    duration: 35,
    commands: [],
    explanation: 'In production, containers must have CPU/Memory resource constraints. Running without limits risks a memory leak crash bringing down entire cluster nodes. Autoscaling policies monitor limits to trigger horizontal scales automatically.',
    commonMistakes: ['OMITTING resource requests, which causes Kubernetes scheduler to allocate pods blindly, leading to node starvation.'],
    cleanup: 'kubectl delete hpa --all',
    exercises: ['Apply resource limit constraints and test a rolling restart.'],
    challenge: {
      title: 'HPA CPU Utilization Target',
      description: 'Configure a Horizontal Pod Autoscaler for deployment "scalable-app" targeting 80% average CPU utilization, with replicas ranging from 2 to 10.',
      difficulty: 'Hard',
      initialState: 'unscaled_hpa',
      hints: ['Use `kubectl autoscale deployment scalable-app --min=2 --max=10 --cpu-percent=80`.'],
      correctCommands: ['kubectl autoscale deployment scalable-app --min=2 --max=10 --cpu-percent=80'],
      simulatedFailureOutput: 'Autoscaler configuration missing target metrics.',
      simulatedSuccessOutput: 'horizontalpodautoscaler.autoscaling/scalable-app autoscaled successfully!'
    },
    verificationChecklist: ['HPA is active and monitors metrics.', 'Replicas respond to workload pressures.']
  },
  '07-challenges': {
    id: 'k8s-07',
    title: '07-challenges',
    description: 'Advanced real-world cluster troubleshooting scenarios.',
    objectives: ['Examine and solve complex multi-resource production outages.'],
    prerequisites: [],
    duration: 30,
    commands: [],
    explanation: 'This section tests your diagnostic workflow: checking events, logs, services, selectors, endpoints, and configs in tandem.',
    commonMistakes: [],
    cleanup: 'kubectl delete ns staging-env',
    exercises: [],
    challenge: {
      title: 'Production: The Silent Endpoint Outage',
      description: 'Your public load balancer is returning 503 Service Unavailable for namespace "prod". The deployment "web-server" is fully running. Identify why the Service cannot find the pods. (Hint: The Service selector labels do not match the labels on the Deployment Pod template). Fix the Service selector using patch.',
      difficulty: 'Production',
      initialState: 'service_selector_mismatch',
      hints: [
        'Run `kubectl get ep` to list service endpoints. If endpoints is empty, labels are mismatched.',
        'Verify service selectors match deployment labels: app=web-server.'
      ],
      correctCommands: ['kubectl patch service web-service -p \'{"spec":{"selector":{"app":"web-server"}}}\''],
      simulatedFailureOutput: 'Endpoints list: <none>. Traffic is routed to black hole.',
      simulatedSuccessOutput: 'Endpoints: 10.244.1.5:80,10.244.1.6:80. Traffic routed successfully! Status: 200 OK.'
    },
    verificationChecklist: ['Service endpoints contains all replica IPs.', 'Selector wiring is matched.']
  },
  '08-cheatsheets': {
    id: 'k8s-08',
    title: '08-cheatsheets',
    description: 'Essential commands for quick cluster navigation and diagnostic lookups.',
    objectives: ['Master command shortcuts for fast incident troubleshooting.'],
    prerequisites: [],
    duration: 10,
    commands: [
      {
        command: 'kubectl get po -A',
        description: 'List all running pods across all namespaces.',
        expectedOutput: 'NAMESPACE     NAME                               READY   STATUS    RESTARTS   AGE\nkube-system   coredns-5c6b6c8f4f-m8nwx           1/1     Running   0          5d\nkube-system   etcd-minikube                      1/1     Running   0          5d'
      }
    ],
    explanation: 'Quick references prevent manual lookup delay when systems are down in staging or production.',
    commonMistakes: [],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Force Delete Hung Pod',
      description: 'A pod is stuck in "Terminating" state due to missing volume unmount confirmations. Force delete it with zero grace-period.',
      difficulty: 'Medium',
      initialState: 'terminating_hang',
      hints: ['Use `kubectl delete pod stuck-pod --force --grace-period=0`.'],
      correctCommands: ['kubectl delete pod stuck-pod --force --grace-period=0'],
      simulatedFailureOutput: 'Pod is still stuck in Terminating status.',
      simulatedSuccessOutput: 'Warning: Immediate deletion does not wait for confirmation. pod "stuck-pod" force deleted.'
    },
    verificationChecklist: ['Stuck resources are cleared from namespace lists.']
  },
  '09-interview': {
    id: 'k8s-09',
    title: '09-interview',
    description: 'Prepare for Kubernetes operations and systems architecture interview questions.',
    objectives: [
      'Answer high-level architecture design queries.',
      'Master troubleshooting steps for complex systems.'
    ],
    prerequisites: [],
    duration: 20,
    commands: [],
    explanation: 'Senior infrastructure interviews assess deep system behavior. Be prepared to explain kube-scheduler node selection algorithms, etcd write-ahead logs, and CNI (Container Network Interface) routing maps.',
    commonMistakes: [],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Explain Kubelet Self-Healing',
      description: 'If the Control Plane goes down, do containers on worker nodes crash? Answer the core recovery mechanic by typing the command to verify Kubelet is running locally.',
      difficulty: 'Hard',
      initialState: 'theory_check',
      hints: ['Worker nodes continue running containers. Kubelet operates independently. Check process: `systemctl status kubelet` or equivalent.'],
      correctCommands: ['systemctl status kubelet'],
      simulatedFailureOutput: 'Error tracking node daemon status.',
      simulatedSuccessOutput: '● kubelet.service - Kubernetes Node Agent\n   Active: active (running) since Fri 2026-06-26.'
    },
    verificationChecklist: ['Understands worker-node autonomy and control plane isolation.']
  },
  '10-final-project': {
    id: 'k8s-10',
    title: '10-final-project',
    description: 'Deploy, secure, and scale a multi-service web application in local Kubernetes.',
    objectives: [
      'Establish robust cluster namespace topologies.',
      'Deploy PostgreSQL database stateful pods backed by secrets.',
      'Deploy multi-replica backend with services and autoscalers.'
    ],
    prerequisites: ['All Kubernetes chapters completed.'],
    duration: 45,
    commands: [],
    explanation: 'The Kubernetes final project brings together manifests, scaling policies, diagnostics, and configurations into a functional deployment cluster environment.',
    commonMistakes: [],
    cleanup: 'kubectl delete all --all',
    exercises: [],
    challenge: {
      title: 'Complete Multi-Service Deployment',
      description: 'Deploy the complete production stack in namespace "prod"! Provision "prod-secrets", expose "db-service" on port 5432, run 3 replicas of "web-service" load-balanced on port 80, and activate HPA autoscaling.',
      difficulty: 'Production',
      initialState: 'empty_cluster_namespace',
      hints: [
        'Apply namespace, database service, backend deployment, public routing, and HPA in proper dependency order.'
      ],
      correctCommands: [
        'kubectl create ns prod',
        'kubectl create secret generic prod-secrets -n prod --from-literal=pg-pass=admin123',
        'kubectl apply -f postgres-db.yaml -n prod',
        'kubectl apply -f web-backend.yaml -n prod'
      ],
      simulatedFailureOutput: 'Error: Cannot establish link between web pods and database. Services are unresolvable.',
      simulatedSuccessOutput: 'Production stack fully online! Secrets are mounted, database service is active, web replicas are scalable, and autoscaling policies monitor workload targets!'
    },
    verificationChecklist: ['All components report READY states.', 'Traffic scales cleanly under metrics thresholds.']
  }
};
