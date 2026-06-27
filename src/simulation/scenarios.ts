import { ChallengeScenario, SimulationState } from './types';

// Helper to create basic default simulation states
export const createBaseState = (): Partial<SimulationState> => ({
  currentContext: 'minikube',
  currentNamespace: 'default',
  metricsServerActive: true,
  dnsServerActive: true,
  nodes: [
    {
      name: 'minikube',
      status: 'Ready',
      details: '192.168.49.2',
      cpuCapacity: '2000m',
      cpuAllocated: '1200m'
    }
  ],
  pods: [],
  services: [],
  deployments: [],
  statefulSets: [],
  configMaps: [],
  secrets: [],
  hpas: [],
  pvcs: [],
  pvs: [],
  networkPolicies: [],
  pdbs: [],
  rbac: {
    serviceAccounts: [],
    roles: [],
    roleBindings: []
  },
  executedCommands: []
});

export const kubernetesScenarios: ChallengeScenario[] = [
  {
    id: 'scen-cpu-starvation',
    title: 'Incident #1: Pending Pod (Insufficient CPU)',
    difficulty: 'Easy',
    description: 'A critical batch processor pod "payment-processor" is stuck in Pending state. The developers suspect a cluster failure. Investigate why the pod cannot be scheduled and resolve the bottleneck.',
    symptoms: [
      'Pod status is stuck in Pending.',
      'Replica counts in Deployment show 0/1 ready.'
    ],
    initialState: {
      ...createBaseState(),
      pods: [
        {
          name: 'payment-processor',
          namespace: 'default',
          status: 'Pending',
          ready: false,
          image: 'payment-app:v1.2',
          labels: { app: 'payment-processor' },
          createdAt: new Date(Date.now() - 300000).toISOString(),
          restarts: 0,
          message: '0/1 nodes are available: 1 Insufficient cpu.',
          containers: [
            {
              name: 'batch-worker',
              image: 'payment-app:v1.2',
              resources: {
                requests: { cpu: '4000m', memory: '512Mi' },
                limits: { cpu: '4000m', memory: '1Gi' }
              }
            }
          ]
        }
      ]
    },
    verificationRules: [
      {
        type: 'podStatus',
        targetKind: 'Pod',
        targetName: 'payment-processor',
        expectedValue: 'Running',
        failMessage: 'Pod payment-processor is still not Running (it is Pending or missing).',
        successMessage: 'Pod payment-processor successfully scheduled and transitions to Running!'
      },
      {
        type: 'fieldEquals',
        targetKind: 'Pod',
        targetName: 'payment-processor',
        fieldPath: 'containers.0.resources.requests.cpu',
        expectedValue: '100m',
        failMessage: 'CPU request is still too high. Make sure to lower it to "100m".',
        successMessage: 'CPU requests correctly reduced to fit on the minikube worker node!'
      }
    ],
    hints: [
      'Inspect the pod using "kubectl describe pod payment-processor" and look at the events.',
      'Check the node capacity. Our minikube node only has 2000m total CPU capacity.',
      'The payment-processor container requests 4000m CPU. That is larger than the entire node capacity!',
      'Fix the manifest "payment-processor.yaml" by reducing CPU request to "100m" and run "kubectl apply -f payment-processor.yaml".'
    ],
    rootCause: 'The pod specifies container CPU requests of 4000m (4 cores), which exceeds the physical or allocatable CPU capacity of the single-node Minikube cluster (2000m / 2 cores). Because no node can satisfy this CPU requirement, the kube-scheduler leaves the pod in Pending state.',
    explanation: 'Kubernetes scheduling is resource-aware. The kube-scheduler filters nodes based on whether their allocatable resources can satisfy the Pod\'s resource requests (cpu and memory). Setting unrealistic resource requests leads to unschedulable pods. In production, always perform load testing to determine tight, realistic requests.',
    postIncidentQuestions: [
      {
        question: 'Which component is responsible for assigning Pending pods to suitable worker nodes?',
        choices: [
          'kube-controller-manager',
          'kube-apiserver',
          'kube-scheduler',
          'kubelet'
        ],
        correctAnswerIndex: 2,
        explanation: 'The kube-scheduler watches for newly created pods that have no node assigned, finds the best node for them based on resources, taints/tolerations, affinity, etc., and binds them.'
      }
    ]
  },
  {
    id: 'scen-oomkilled',
    title: 'Incident #2: Memory Limit Outage (OOMKilled)',
    difficulty: 'Medium',
    description: 'The api-gateway pod repeatedly transitions to "Running", then crashes. Review the diagnostics, identify the termination reason, and edit the parameters so the gateway is stable.',
    symptoms: [
      'Pod status transitions: Running -> CrashLoopBackOff.',
      'Restart count increases quickly.',
      'Logs cut off suddenly with exit code 137.'
    ],
    initialState: {
      ...createBaseState(),
      pods: [
        {
          name: 'api-gateway',
          namespace: 'default',
          status: 'CrashLoopBackOff',
          ready: false,
          image: 'api-gateway:v3.0',
          labels: { app: 'api-gateway' },
          createdAt: new Date(Date.now() - 400000).toISOString(),
          restarts: 4,
          message: 'Back-off restarting failed container api-gateway in pod api-gateway',
          containers: [
            {
              name: 'gateway',
              image: 'api-gateway:v3.0',
              resources: {
                requests: { cpu: '100m', memory: '64Mi' },
                limits: { cpu: '200m', memory: '128Mi' }
              }
            }
          ]
        }
      ]
    },
    verificationRules: [
      {
        type: 'podStatus',
        targetKind: 'Pod',
        targetName: 'api-gateway',
        expectedValue: 'Running',
        failMessage: 'Pod api-gateway continues to crash or is missing.',
        successMessage: 'Pod api-gateway is stable and Running!'
      },
      {
        type: 'fieldEquals',
        targetKind: 'Pod',
        targetName: 'api-gateway',
        fieldPath: 'containers.0.resources.limits.memory',
        expectedValue: '512Mi',
        failMessage: 'Memory limit is still too low. Increase container memory limit to "512Mi".',
        successMessage: 'Memory limit successfully elevated to 512Mi to prevent OOM termination!'
      }
    ],
    hints: [
      'Use "kubectl describe pod api-gateway" to inspect the Last State and exit status.',
      'Note that the container terminated with Status "OOMKilled" and Exit Code "137".',
      'The current memory limit is only 128Mi. The application is hitting this limit on boot and getting terminated.',
      'Edit your deployment manifest to increase the container limit.memory to "512Mi" and re-apply using "kubectl apply -f api-gateway.yaml".'
    ],
    rootCause: 'The application container exceeds its hard memory limit of 128Mi during initialization. The Linux kernel Out-Of-Memory (OOM) killer intervenes and sends a SIGKILL (exit code 137) to the primary container process to protect the host system memory integrity.',
    explanation: 'When a container exceeds its memory limit, the operating system kernel terminates it with exit code 137 (OOMKilled). Unlike CPU, which is throttled when limits are exceeded, memory cannot be squeezed. If a process demands more physical RAM than its container limit allows, it is instantly terminated. Always configure realistic margins between requests and limits.',
    postIncidentQuestions: [
      {
        question: 'What exit code does a container return when it is terminated due to OOMKilled?',
        choices: ['0', '1', '137', '143'],
        correctAnswerIndex: 2,
        explanation: 'Exit code 137 indicates a process was killed by a SIGKILL signal. 128 + 9 (SIGKILL) = 137. This is the hallmark of OOMKilled.'
      }
    ]
  },
  {
    id: 'scen-imagepull',
    title: 'Incident #3: Deployment Typo (ImagePullBackOff)',
    difficulty: 'Easy',
    description: 'A rolling update was triggered for the web-portal, but users report the portal remains unreachable. Check the deployment status, locate the spelling or tag issue, and complete the rollout.',
    symptoms: [
      'Pod status shows ImagePullBackOff or ErrImagePull.',
      'Deployment rollout is suspended.'
    ],
    initialState: {
      ...createBaseState(),
      deployments: [
        {
          name: 'web-portal',
          namespace: 'default',
          replicas: 1,
          desiredReplicas: 1,
          selector: { matchLabels: { app: 'web-portal' } },
          templateLabels: { app: 'web-portal' },
          image: 'nginx:alpne',
          rolloutRevision: 1,
          rolloutHistory: ['1: Initial deployment'],
          status: 'Progressing',
          containers: [
            {
              name: 'portal-web',
              image: 'nginx:alpne'
            }
          ]
        }
      ],
      pods: [
        {
          name: 'web-portal-5bc8a1',
          namespace: 'default',
          status: 'ImagePullBackOff',
          ready: false,
          image: 'nginx:alpne',
          labels: { app: 'web-portal' },
          createdAt: new Date().toISOString(),
          restarts: 0,
          message: 'rpc error: code = NotFound desc = failed to pull and unpack image "docker.io/library/nginx:alpne": not found',
          containers: [
            {
              name: 'portal-web',
              image: 'nginx:alpne'
            }
          ]
        }
      ]
    },
    verificationRules: [
      {
        type: 'rolloutHealthy',
        targetKind: 'Deployment',
        targetName: 'web-portal',
        failMessage: 'web-portal deployment rollout is still stuck or has incorrect image.',
        successMessage: 'web-portal deployment has correct image and is fully online!'
      },
      {
        type: 'fieldEquals',
        targetKind: 'Deployment',
        targetName: 'web-portal',
        fieldPath: 'containers.0.image',
        expectedValue: 'nginx:alpine',
        failMessage: 'The image tag is still misspelled. Ensure the image is exactly "nginx:alpine".',
        successMessage: 'Misspelled image corrected to nginx:alpine!'
      }
    ],
    hints: [
      'Type "kubectl get pods" to see the active status.',
      'Run "kubectl describe pod web-portal-5bc8a1" to read the pull events.',
      'Notice that the tag is written as "alpne" instead of "alpine".',
      'Update the image field in "web-portal.yaml" to "nginx:alpine" and apply it, or run: "kubectl set image deployment/web-portal portal-web=nginx:alpine"'
    ],
    rootCause: 'The deployment manifest specifies container image "nginx:alpne". The letter "i" is missing in "alpine". The container runtime tries to pull this non-existent tag from Docker Hub, fails with HTTP 404, and transitions the pod to ImagePullBackOff.',
    explanation: 'When a container runtime fails to pull an image (due to typos, private registry access issues, or missing tags), Kubernetes retries with exponential back-off, setting the pod status to ImagePullBackOff. Always ensure image references are double-checked, and use image pull secrets when using private registries.',
    postIncidentQuestions: [
      {
        question: 'Which kubectl command is used to update the image of an existing deployment directly from the CLI?',
        choices: [
          'kubectl edit image web-portal nginx:alpine',
          'kubectl set image deployment/web-portal portal-web=nginx:alpine',
          'kubectl patch image web-portal --tag alpine',
          'kubectl rollout image web-portal nginx:alpine'
        ],
        correctAnswerIndex: 1,
        explanation: 'The command "kubectl set image" is an imperative shortcut to update the container images of workloads like Deployments, DaemonSets, or StatefulSets.'
      }
    ]
  },
  {
    id: 'scen-readiness',
    title: 'Incident #4: Unhealthy Readiness Probe (0/1 READY)',
    difficulty: 'Medium',
    description: 'The order-service has been successfully deployed and is running without exceptions, but the frontend service cannot communicate with it. Inspect the pod ready status, check the probes, and repair the path mapping.',
    symptoms: [
      'Pod status is Running, but READY column shows 0/1.',
      'Service endpoints list is empty (<none>).',
      'Traffic gets dropped with 503 errors.'
    ],
    initialState: {
      ...createBaseState(),
      pods: [
        {
          name: 'order-service-82b4',
          namespace: 'default',
          status: 'Running',
          ready: false,
          image: 'order-api:v2.1',
          labels: { app: 'order-service' },
          createdAt: new Date().toISOString(),
          restarts: 0,
          message: 'Readiness probe failed: HTTP probe failed with statuscode: 404',
          containers: [
            {
              name: 'api',
              image: 'order-api:v2.1',
              readinessProbe: {
                httpGet: { path: '/readiness', port: 8080 }
              }
            }
          ]
        }
      ],
      services: [
        {
          name: 'order-service-lb',
          namespace: 'default',
          type: 'ClusterIP',
          selector: { app: 'order-service' },
          ports: [{ port: 80, targetPort: 8080 }],
          endpoints: [] // Mismatch due to unready pods!
        }
      ]
    },
    verificationRules: [
      {
        type: 'fieldEquals',
        targetKind: 'Pod',
        targetName: 'order-service-82b4',
        fieldPath: 'containers.0.readinessProbe.httpGet.path',
        expectedValue: '/ready',
        failMessage: 'Readiness probe path is still misconfigured. Ensure it is "/ready".',
        successMessage: 'Readiness probe path corrected to /ready!'
      },
      {
        type: 'serviceHasEndpoints',
        targetKind: 'Service',
        targetName: 'order-service-lb',
        failMessage: 'Service order-service-lb still does not have any active endpoints because the pod is not ready.',
        successMessage: 'The pod is now READY and has successfully registered as an active Service endpoint!'
      }
    ],
    hints: [
      'Run "kubectl get pods" to check the READY column. It shows "0/1".',
      'Run "kubectl describe pod order-service-82b4" and read the warning events regarding Readiness probe.',
      'The readiness probe is checking "/readiness" but our webserver API only exposes "/ready" for health checks.',
      'Modify the readinessProbe path in "order-service.yaml" from "/readiness" to "/ready" and re-apply.'
    ],
    rootCause: 'The pod liveness probe is fine, but the readiness probe is targeting path "/readiness" on port 8080. The internal application server returns 404 Not Found on this path because its actual readiness endpoint is mapped to "/ready". Because the readiness probe fails, the Kubelet refuses to mark the Pod as READY (0/1), which prevents the endpoint controller from adding the Pod\'s IP to the active load-balancer Service endpoints.',
    explanation: 'Readiness and liveness probes serve different purposes. Liveness probes determine when to *restart* a container (kubelet kills it if failed). Readiness probes determine if a container is *ready to receive client requests* (endpoints controller removes it from load-balancer list if failed). Incorrectly configured readiness probes cause sudden silent service outages where pods are "Running" but traffic is blocked.',
    postIncidentQuestions: [
      {
        question: 'Which probe determines if a container should be added to the load-balancing Service endpoint list?',
        choices: [
          'Liveness Probe',
          'Readiness Probe',
          'Startup Probe',
          'Container Security Probe'
        ],
        correctAnswerIndex: 1,
        explanation: 'Readiness probes are specifically evaluated by the Endpoint/EndpointSlice controllers to include or exclude container IPs from load balancing pools.'
      }
    ]
  },
  {
    id: 'scen-selector-mismatch',
    title: 'Incident #5: Service Selector Mismatch (No Endpoints)',
    difficulty: 'Medium',
    description: 'A frontend microservice is attempting to talk to the backend db-helper, but gets connection errors. The db-helper pod is running fine. Diagnose why the service cannot forward traffic to the running database pod.',
    symptoms: [
      'Database pod status is Running and READY.',
      'Client requests return 503 or timeout.',
      'Running "kubectl get endpoints db-service" returns <none>.'
    ],
    initialState: {
      ...createBaseState(),
      pods: [
        {
          name: 'db-helper-xyz',
          namespace: 'default',
          status: 'Running',
          ready: true,
          image: 'postgres:15-alpine',
          labels: { role: 'database', tier: 'backend' },
          createdAt: new Date().toISOString(),
          restarts: 0,
          containers: [
            {
              name: 'postgres',
              image: 'postgres:15-alpine',
              ports: [5432]
            }
          ]
        }
      ],
      services: [
        {
          name: 'db-service',
          namespace: 'default',
          type: 'ClusterIP',
          selector: { app: 'db-helper' }, // Typo selector, should be role=database, tier=backend
          ports: [{ port: 5432, targetPort: 5432 }]
        }
      ]
    },
    verificationRules: [
      {
        type: 'serviceHasEndpoints',
        targetKind: 'Service',
        targetName: 'db-service',
        failMessage: 'The Service db-service still has no endpoints. Correct the selectors to app=db-helper or match the pod labels.',
        successMessage: 'Service selector successfully aligned! Endpoints list populated with active database container IP!'
      }
    ],
    hints: [
      'Check the Service configuration using "kubectl describe service db-service". Note the selector and the Endpoints fields.',
      'Check the labels on your running database pod using "kubectl get pods --show-labels".',
      'The pod is labeled as "role: database, tier: backend", but the Service is looking for "app: db-helper". This is a mismatch!',
      'Patch the Service to use selector "role: database, tier: backend", or update the "service.yaml" file and apply it: "kubectl patch svc db-service -p \'{\\"spec\\":{\\"selector\\":{\\"role\\":\\"database\\",\\"tier\\":\\"backend\\"}}}\'""'
    ],
    rootCause: 'The database pod is labeled with "role: database, tier: backend". However, the Service "db-service" uses selector "app: db-helper". Because of this mismatch, the Kubernetes endpoints controller cannot match any pods to the Service, leaving the Endpoints list empty. Any traffic sent to the Service IP is dropped.',
    explanation: 'Services map to pods dynamically using Label Selectors. A Service will route traffic to any Pod that has labels matching the Service\'s `spec.selector` key-value pairs. If the selector specifies a label that is not present on the pods, no traffic will be forwarded, and endpoints lookup returns empty.',
    postIncidentQuestions: [
      {
        question: 'What is the command to view the actual endpoints associated with a service named "db-service"?',
        choices: [
          'kubectl get endpoints db-service',
          'kubectl list services db-service --endpoints',
          'kubectl describe endpoints db-service --port',
          'Both A and C'
        ],
        correctAnswerIndex: 0,
        explanation: 'Running "kubectl get endpoints db-service" (or "kubectl get ep") lists the IP addresses and ports of the pods currently linked to the service.'
      }
    ]
  },
  {
    id: 'scen-targetport-mismatch',
    title: 'Incident #6: Port Mismatch (Service targetPort)',
    difficulty: 'Medium',
    description: 'An external client cannot load the user dashboard. The dashboard-service is bound to active pods, but trying to query the port results in instant Connection Refused. Check the container specification and fix the routing port.',
    symptoms: [
      'Dashboard pod is running and endpoints are mapped.',
      'Traffic is routed, but results in "Connection Refused" warnings.'
    ],
    initialState: {
      ...createBaseState(),
      pods: [
        {
          name: 'dashboard-pod-12',
          namespace: 'default',
          status: 'Running',
          ready: true,
          image: 'dashboard-ui:v1',
          labels: { app: 'dashboard' },
          createdAt: new Date().toISOString(),
          restarts: 0,
          containers: [
            {
              name: 'web-container',
              image: 'dashboard-ui:v1',
              ports: [8080] // App listens on 8080
            }
          ]
        }
      ],
      services: [
        {
          name: 'dashboard-svc',
          namespace: 'default',
          type: 'NodePort',
          selector: { app: 'dashboard' },
          ports: [{ port: 80, targetPort: 80 }] // Wrong targetPort, should be 8080!
        }
      ]
    },
    verificationRules: [
      {
        type: 'fieldEquals',
        targetKind: 'Service',
        targetName: 'dashboard-svc',
        fieldPath: 'ports.0.targetPort',
        expectedValue: 8080,
        failMessage: 'The Service targetPort is still 80. Ensure targetPort is updated to 8080 to match the dashboard container port.',
        successMessage: 'Service targetPort successfully aligned with the container Port 8080!'
      }
    ],
    hints: [
      'Inspect the dashboard service configuration: "kubectl describe svc dashboard-svc". Look at the TargetPort.',
      'Inspect the dashboard pod container configuration: "kubectl describe pod dashboard-pod-12" or look at the yaml.',
      'The container is listening on port 8080, but the service is sending traffic to targetPort 80.',
      'Update the service specification in "dashboard-svc.yaml" to set "targetPort: 8080" and run "kubectl apply -f dashboard-svc.yaml", or use patch.'
    ],
    rootCause: 'The dashboard container is designed to listen on port 8080 inside its network namespace. The Service "dashboard-svc" is exposing port 80 and incorrectly directs traffic to targetPort 80 inside the container. Because no process inside the container is listening on port 80, the TCP connection is immediately refused.',
    explanation: 'A Service has two crucial ports: `port` (the port exposed *on the service cluster IP*), and `targetPort` (the port the container *listens on* inside the pod). If `targetPort` is omitted, it defaults to the value of `port`. If they mismatch, traffic is black-holed or refused.',
    postIncidentQuestions: [
      {
        question: 'If "targetPort" is omitted in a Service port definition, what value does it default to?',
        choices: [
          'It defaults to the "port" value specified in the Service.',
          'It defaults to 80.',
          'It defaults to random ports.',
          'The Service fails to compile.'
        ],
        correctAnswerIndex: 0,
        explanation: 'In a Kubernetes Service spec, if targetPort is not explicitly specified, it defaults to the same value as the "port" field.'
      }
    ]
  },
  {
    id: 'scen-coredns-outage',
    title: 'Incident #7: Cluster DNS Outage (CoreDNS 0/0 Replicas)',
    difficulty: 'Hard',
    description: 'All inter-pod domain queries (e.g. "db-service.default.svc.cluster.local") are failing across the entire staging cluster. Trace the core DNS system deployment and fix the nameserver routing.',
    symptoms: [
      'Pods can ping raw IP addresses, but cannot resolve hostnames.',
      'Internal service names cannot be resolved.'
    ],
    initialState: {
      ...createBaseState(),
      dnsServerActive: false,
      deployments: [
        {
          name: 'coredns',
          namespace: 'kube-system',
          replicas: 0, // CRITICAL FAULT - scaled to 0!
          desiredReplicas: 2,
          selector: { matchLabels: { 'k8s-app': 'kube-dns' } },
          templateLabels: { 'k8s-app': 'kube-dns' },
          image: 'coredns:v1.10.1',
          rolloutRevision: 1,
          rolloutHistory: ['1: Standard setup'],
          status: 'Failed',
          containers: [
            {
              name: 'coredns',
              image: 'coredns:v1.10.1'
            }
          ]
        }
      ]
    },
    verificationRules: [
      {
        type: 'fieldEquals',
        targetKind: 'Deployment',
        targetName: 'coredns',
        targetNamespace: 'kube-system',
        fieldPath: 'replicas',
        expectedValue: 2,
        failMessage: 'CoreDNS replicas count is still 0. Scale up coredns deployment in kube-system to 2 replicas.',
        successMessage: 'CoreDNS successfully scaled back to 2 replicas! Cluster nameserver resolved.'
      }
    ],
    hints: [
      'The issue affects all namespaces. Check the system namespace: "kubectl get pods -n kube-system" or "kubectl get deployments -n kube-system".',
      'Look at the "coredns" deployment in "kube-system" namespace. It shows 0/0 replicas running.',
      'Someone scaled the coredns deployment to 0. This completely disabled internal DNS name resolution.',
      'Scale it back up using: "kubectl scale deployment/coredns -n kube-system --replicas=2".'
    ],
    rootCause: 'The system CoreDNS deployment in the "kube-system" namespace has its replica count scaled to 0. This removes all CoreDNS resolver pods, completely disabling internal cluster DNS routing. Pods can no longer resolve any service endpoints by name.',
    explanation: 'CoreDNS is a critical Control Plane component in modern Kubernetes clusters, running in the kube-system namespace. It answers DNS queries for internal services (e.g. service-name.namespace.svc.cluster.local). If CoreDNS is scaled down or disabled, all service-to-service communication by hostname is severed.',
    postIncidentQuestions: [
      {
        question: 'Which namespace hosts internal cluster-wide system add-ons like CoreDNS and Metrics Server by default?',
        choices: [
          'default',
          'kube-public',
          'kube-system',
          'kube-node-lease'
        ],
        correctAnswerIndex: 2,
        explanation: 'The "kube-system" namespace is reserved for objects and services created by the Kubernetes control plane or system bootstrapping mechanisms.'
      }
    ]
  },
  {
    id: 'scen-networkpolicy',
    title: 'Incident #8: NetworkPolicy Blockade',
    difficulty: 'Hard',
    description: 'The ecommerce portal has a backend api pod "web-api" and a redis-cache pod. The cache is running stably, but api requests trying to access redis fail with connection timeouts. Inspect if network boundaries are blocking the flow.',
    symptoms: [
      'web-api and redis pods are both running fine.',
      'api logs show: "Redis connection timeout on 10.244.1.25".',
      'A NetworkPolicy exists in the namespace.'
    ],
    initialState: {
      ...createBaseState(),
      pods: [
        {
          name: 'web-api-5c94',
          namespace: 'default',
          status: 'Running',
          ready: true,
          image: 'node:18-alpine',
          labels: { app: 'web-api' },
          createdAt: new Date().toISOString(),
          restarts: 0,
          containers: [{ name: 'api', image: 'node:18-alpine' }]
        },
        {
          name: 'redis-cache-82c',
          namespace: 'default',
          status: 'Running',
          ready: true,
          image: 'redis:alpine',
          labels: { app: 'redis-cache', tier: 'db' },
          createdAt: new Date().toISOString(),
          restarts: 0,
          containers: [{ name: 'redis', image: 'redis:alpine', ports: [6379] }]
        }
      ],
      networkPolicies: [
        {
          name: 'restrict-db-traffic',
          namespace: 'default',
          podSelector: { app: 'redis-cache' },
          ingress: [
            {
              from: [{ podSelector: { app: 'allowed-secure-app' } }] // Web-api is NOT allowed!
            }
          ]
        }
      ]
    },
    verificationRules: [
      {
        type: 'resourceDoesNotExist',
        targetKind: 'NetworkPolicy',
        targetName: 'restrict-db-traffic',
        failMessage: 'The restrictive NetworkPolicy is still blocking DB traffic. Delete it or patch it to allow app=web-api.',
        successMessage: 'Restrictive NetworkPolicy successfully removed! web-api and redis can now communicate.'
      }
    ],
    hints: [
      'Check the existing NetworkPolicies in the namespace using "kubectl get netpol".',
      'Describe the "restrict-db-traffic" network policy. It only permits ingress from pods matching "app: allowed-secure-app".',
      'The web-api pod has label "app: web-api", meaning it is blocked by the policy from reaching redis.',
      'Delete the restrictive policy to restore connectivity: "kubectl delete networkpolicy restrict-db-traffic".'
    ],
    rootCause: 'The NetworkPolicy "restrict-db-traffic" selects pods with label "app: redis-cache" and restricts incoming traffic to only allow pods labeled with "app: allowed-secure-app". Because the "web-api" pod does not have this label, its outbound packets to redis are dropped silently by the CNI network plugin.',
    explanation: 'By default, all pod-to-pod network communication is unrestricted (non-isolated). Once a NetworkPolicy selects a specific pod, that pod enters isolated mode and will reject all packets that do not explicitly match the ingress/egress whitelist rules inside the policy. Be extremely careful when applying restrictive network policies.',
    postIncidentQuestions: [
      {
        question: 'What is the default behavior for pod network connectivity if no NetworkPolicies are applied?',
        choices: [
          'All pods are isolated and cannot communicate.',
          'Pods can communicate freely with any other pod in the cluster.',
          'Communication is only allowed within the same namespace.',
          'Traffic is limited to port 80 only.'
        ],
        correctAnswerIndex: 1,
        explanation: 'By default, Kubernetes network routing is flat, meaning pods are non-isolated and can communicate with any other pod in the cluster without restrictions.'
      }
    ]
  },
  {
    id: 'scen-pvc-pending',
    title: 'Incident #9: PersistentVolumeClaim Stuck (Pending Claim)',
    difficulty: 'Medium',
    description: 'A mysql deployment is stuck in Pending. Run diagnostics, determine why the storage request is unfulfilled, and correct the dynamic Provisioner or StorageClass binding.',
    symptoms: [
      'MySQL pod is Pending.',
      'Describe pod shows: "pod has unbound PersistentVolumeClaims".',
      '"kubectl get pvc" shows the claim in Pending state.'
    ],
    initialState: {
      ...createBaseState(),
      pvcs: [
        {
          name: 'mysql-data-claim',
          namespace: 'default',
          storageClass: 'premium-ssd-storage', // CRITICAL ERROR: StorageClass "premium-ssd-storage" does not exist!
          status: 'Pending',
          requestStorage: '10Gi'
        }
      ],
      pvs: [
        {
          name: 'standard-pv',
          capacity: '10Gi',
          storageClass: 'standard', // Mismatch StorageClass!
          status: 'Available'
        }
      ],
      pods: [
        {
          name: 'mysql-0',
          namespace: 'default',
          status: 'Pending',
          ready: false,
          image: 'mysql:5.7',
          labels: { app: 'mysql' },
          createdAt: new Date().toISOString(),
          restarts: 0,
          message: '0/1 nodes are available: 1 pod has unbound PersistentVolumeClaims.',
          containers: [{ name: 'mysql', image: 'mysql:5.7' }]
        }
      ]
    },
    verificationRules: [
      {
        type: 'fieldEquals',
        targetKind: 'PVC',
        targetName: 'mysql-data-claim',
        fieldPath: 'storageClass',
        expectedValue: 'standard',
        failMessage: 'The claim still requests the non-existent "premium-ssd-storage". Update storageClass to "standard".',
        successMessage: 'PVC StorageClass corrected to "standard"!'
      },
      {
        type: 'pvcBound',
        targetKind: 'PVC',
        targetName: 'mysql-data-claim',
        failMessage: 'PersistentVolumeClaim is still stuck in Pending.',
        successMessage: 'Claim bound successfully, allowing mysql pod to schedule and mount the volume!'
      }
    ],
    hints: [
      'Describe the mysql pod and find why it is Pending: "kubectl describe pod mysql-0". It mentions unbound PVC.',
      'Check the PVCs: "kubectl get pvc" and run "kubectl describe pvc mysql-data-claim".',
      'The claim requests storageClass "premium-ssd-storage", but look at your PV list: only "standard" storageClass is available.',
      'Correct the storageClassName to "standard" in your claim manifest, then re-apply: "kubectl apply -f mysql-claim.yaml" or patch.'
    ],
    rootCause: 'The PersistentVolumeClaim requests a StorageClass named "premium-ssd-storage". However, no such StorageClass exists in the local minikube cluster, nor are there any PVs matching this storage profile. Because of this, the claim stays stuck in Pending, which in turn prevents the mysql Pod from being scheduled.',
    explanation: 'PersistentVolumes (PV) and claims (PVC) decouple storage provisioning. A PVC requests a certain size and access mode, often mapped to a StorageClass. If the storageClass is misconfigured, the provisioner cannot bind a physical volume, and any Pods attempting to mount that storage will remain unscheduled.',
    postIncidentQuestions: [
      {
        question: 'Which status indicates that a PersistentVolumeClaim has successfully matched and attached to a physical PersistentVolume?',
        choices: [
          'Claimed',
          'Attached',
          'Bound',
          'Ready'
        ],
        correctAnswerIndex: 2,
        explanation: 'The "Bound" status indicates that a suitable PV has been allocated and successfully linked to the user\'s claim.'
      }
    ]
  },
  {
    id: 'scen-hpa-unknown',
    title: 'Incident #10: HPA Targets <unknown> Metrics Outage',
    difficulty: 'Hard',
    description: 'The horizontal pod autoscaler (hpa) is deployed, but running "kubectl get hpa" shows "TARGETS: <unknown>". Investigate why the metrics server cannot pull container metrics and configure the resource thresholds.',
    symptoms: [
      'HPA shows TARGETS: <unknown> / 80%.',
      'Autoscaling is inactive.'
    ],
    initialState: {
      ...createBaseState(),
      deployments: [
        {
          name: 'scalable-web',
          namespace: 'default',
          replicas: 1,
          desiredReplicas: 1,
          selector: { matchLabels: { app: 'scalable-web' } },
          templateLabels: { app: 'scalable-web' },
          image: 'nginx:alpine',
          rolloutRevision: 1,
          rolloutHistory: ['1: Launch'],
          status: 'Active',
          containers: [
            {
              name: 'nginx',
              image: 'nginx:alpine'
              // MISSING CPU REQUESTS!
            }
          ]
        }
      ],
      hpas: [
        {
          name: 'web-scaler',
          namespace: 'default',
          scaleTargetRef: { kind: 'Deployment', name: 'scalable-web' },
          minReplicas: 1,
          maxReplicas: 5,
          targetCPU: 80,
          currentCPU: undefined, // unknown
          status: 'Unknown'
        }
      ]
    },
    verificationRules: [
      {
        type: 'fieldEquals',
        targetKind: 'Deployment',
        targetName: 'scalable-web',
        fieldPath: 'containers.0.resources.requests.cpu',
        expectedValue: '100m',
        failMessage: 'The deployment is still missing CPU requests. Add resources.requests.cpu of "100m".',
        successMessage: 'CPU requests of 100m successfully added to scalable-web deployment!'
      },
      {
        type: 'hpaConfigured',
        targetKind: 'HPA',
        targetName: 'web-scaler',
        failMessage: 'HPA still reports unknown metrics. Ensure resources are requested and Metrics Server can scrape.',
        successMessage: 'HPA metrics successfully resolved! Targets now showing current CPU percentage!'
      }
    ],
    hints: [
      'Check the HPA status with "kubectl get hpa" and "kubectl describe hpa web-scaler".',
      'Note the warning: "failed to get cpu utilization: missing request for cpu".',
      'The HPA cannot compute percentage CPU usage unless the deployment containers specify a CPU request!',
      'Add "resources.requests.cpu: 100m" to the container template in "scalable-web.yaml" and apply it. This gives the HPA a baseline (100%) to calculate utilization against.'
    ],
    rootCause: 'The HPA calculates CPU utilization as a percentage of the Pod\'s requested CPU resources. Because the "scalable-web" deployment containers have no `resources.requests.cpu` defined, the HPA has no base reference value (100% value) to divide current usage by. Consequently, it reports targets as `<unknown>` and fails to trigger scaling.',
    explanation: 'HPAs require resource requests. If a container doesn\'t request CPU, the Kubernetes scheduler allocates CPU dynamically, but the autoscaling controller cannot calculate relative percentage loads (e.g., current usage / requested cpu). Setting `requests.cpu` is a mandatory prerequisite for HPA target calculation.',
    postIncidentQuestions: [
      {
        question: 'What command can be used to view real-time resource usage of pods if Metrics Server is active?',
        choices: [
          'kubectl top pods',
          'kubectl describe resource metrics',
          'kubectl get metrics-server',
          'kubectl inspect load'
        ],
        correctAnswerIndex: 0,
        explanation: '"kubectl top pods" (and "kubectl top nodes") queries the Metrics Server API to show active CPU and memory consumption.'
      }
    ]
  },
  {
    id: 'scen-rbac-forbidden',
    title: 'Incident #11: RBAC Permission Denied (403 Forbidden)',
    difficulty: 'Hard',
    description: 'A helper pod "log-collector" is designed to query other pods in the namespace, but its logs report "403 Forbidden: User system:serviceaccount:default:collector-sa cannot list resource pods". Build the RBAC bridge.',
    symptoms: [
      'Pod is running, but logs output permission denied errors.',
      'API queries fail with 403 HTTP status.'
    ],
    initialState: {
      ...createBaseState(),
      rbac: {
        serviceAccounts: [{ name: 'collector-sa', namespace: 'default' }],
        roles: [], // Missing Role
        roleBindings: [] // Missing RoleBinding
      },
      pods: [
        {
          name: 'log-collector',
          namespace: 'default',
          status: 'Running',
          ready: true,
          image: 'kubectl-helper:v1',
          labels: { app: 'log-collector' },
          createdAt: new Date().toISOString(),
          restarts: 0,
          message: 'Error from server (Forbidden): pods is forbidden: User "system:serviceaccount:default:collector-sa" cannot list resource "pods" in API group ""',
          containers: [{ name: 'helper', image: 'kubectl-helper:v1' }]
        }
      ]
    },
    verificationRules: [
      {
        type: 'fieldEquals',
        targetKind: 'Pod',
        targetName: 'log-collector',
        fieldPath: 'message',
        expectedValue: '',
        failMessage: 'Helper pod is still forbidden from listing pods.',
        successMessage: 'Permission successfully granted! log-collector can now list pods!'
      },
      {
        type: 'fieldEquals',
        targetKind: 'RoleBinding', // Check if role binding exists
        targetName: 'collector-binding',
        fieldPath: 'status',
        expectedValue: 'Active',
        failMessage: 'collector-binding RoleBinding is missing or unconfigured.',
        successMessage: 'RoleBinding collector-binding active and bound!'
      }
    ],
    hints: [
      'Look at the error message in the pod logs. ServiceAccount "collector-sa" needs permission to "list" "pods".',
      'Create a Role named "pod-reader" in namespace "default" with API group "", resource "pods", and verb "list".',
      'Create a RoleBinding named "collector-binding" binding the "pod-reader" Role to the ServiceAccount "collector-sa".',
      'Write and apply "rbac.yaml" with Role and RoleBinding, or run: "kubectl create role pod-reader --verb=list --resource=pods" and "kubectl create rolebinding collector-binding --role=pod-reader --serviceaccount=default:collector-sa"'
    ],
    rootCause: 'The log-collector pod runs with the ServiceAccount "collector-sa", but Kubernetes Role-Based Access Control (RBAC) enforces a secure "deny-by-default" policy. Because no Role grants "list" permissions on "pods" resources to this service account, the API Server blocks the request with a 403 Forbidden error.',
    explanation: 'Kubernetes RBAC controls access to the API Server. A ServiceAccount identifies a workload. To grant it API access, you must define a `Role` (or `ClusterRole`) specifying allowed operations (verbs like get, list, watch) on specific resources, and a `RoleBinding` linking that Role to the ServiceAccount.',
    postIncidentQuestions: [
      {
        question: 'Which RBAC resource is used to grant API permissions cluster-wide, across all namespaces?',
        choices: [
          'Role',
          'ClusterRole',
          'ClusterBinding',
          'NamespaceRole'
        ],
        correctAnswerIndex: 1,
        explanation: 'A ClusterRole is a non-namespaced resource that can grant permissions across all namespaces, as well as on non-namespaced API resources (like Nodes).'
      }
    ]
  },
  {
    id: 'scen-rollout-stuck',
    title: 'Incident #12: Stuck Rollout (Bad Image / Rollback)',
    difficulty: 'Medium',
    description: 'A deployment rollout of the payment api is completely stuck because a developer published a faulty image tag "payment-api:v2.5-broken". Undo the rollout immediately to restore the previous v2.4 service.',
    symptoms: [
      'Rollout hangs indefinitely.',
      'Newly scheduled pods show ImagePullBackOff or run crash loops.',
      'Active serving replicas are decreasing.'
    ],
    initialState: {
      ...createBaseState(),
      deployments: [
        {
          name: 'payment-api',
          namespace: 'default',
          replicas: 1,
          desiredReplicas: 1,
          selector: { matchLabels: { app: 'payment-api' } },
          templateLabels: { app: 'payment-api' },
          image: 'payment-api:v2.5-broken',
          rolloutRevision: 2,
          rolloutHistory: ['1: payment-api:v2.4', '2: payment-api:v2.5-broken'],
          status: 'Progressing',
          containers: [
            {
              name: 'server',
              image: 'payment-api:v2.5-broken'
            }
          ]
        }
      ],
      pods: [
        {
          name: 'payment-api-98f21b',
          namespace: 'default',
          status: 'ImagePullBackOff',
          ready: false,
          image: 'payment-api:v2.5-broken',
          labels: { app: 'payment-api' },
          createdAt: new Date().toISOString(),
          restarts: 0,
          message: 'Failed to pull image payment-api:v2.5-broken: not found',
          containers: [
            {
              name: 'server',
              image: 'payment-api:v2.5-broken'
            }
          ]
        }
      ]
    },
    verificationRules: [
      {
        type: 'fieldEquals',
        targetKind: 'Deployment',
        targetName: 'payment-api',
        fieldPath: 'containers.0.image',
        expectedValue: 'payment-api:v2.4',
        failMessage: 'The deployment is still on the broken v2.5 image. Roll back to restore the previous version.',
        successMessage: 'Deployment rolled back successfully to payment-api:v2.4!'
      },
      {
        type: 'rolloutHealthy',
        targetKind: 'Deployment',
        targetName: 'payment-api',
        failMessage: 'Deployment is still stuck in broken rollout.',
        successMessage: 'Rollout healthy, previous pod serving stably!'
      }
    ],
    hints: [
      'Check the rollout history using "kubectl rollout history deployment/payment-api".',
      'The current revision 2 has a broken image. You can undo this deployment rollout easily.',
      'Undo the rollout with "kubectl rollout undo deployment/payment-api" to revert back to revision 1 (v2.4).',
      'Verify that the deployment is back on the stable "payment-api:v2.4" image.'
    ],
    rootCause: 'The deployment rollout was triggered with image "payment-api:v2.5-broken", which fails to pull. Because the new replica is stuck in ImagePullBackOff, the rollout cannot progress, leaving the system in a hanging state. Reverting to the last stable revision via rollout undo restores the stable service.',
    explanation: 'Kubernetes provides native rollback mechanisms. The `kubectl rollout undo` command allows rolling back a Deployment, DaemonSet, or StatefulSet to a previous revision recorded in its history. This is the fastest way to mitigate bad updates in production.',
    postIncidentQuestions: [
      {
        question: 'What is the command to roll back a deployment to a specific historic revision (e.g., revision 3)?',
        choices: [
          'kubectl rollout undo deployment/payment-api --to-revision=3',
          'kubectl revert deployment/payment-api -r 3',
          'kubectl rollout restore deployment/payment-api --revision 3',
          'kubectl checkout deployment/payment-api v3'
        ],
        correctAnswerIndex: 0,
        explanation: 'Using the --to-revision flag with "kubectl rollout undo" lets you target any historic revision recorded in the rollout history.'
      }
    ]
  }
];
