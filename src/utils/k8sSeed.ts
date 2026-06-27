import { K8sObject } from '../components/ClusterVisualizer';

export function getStartingK8sObjects(lessonKey: string): K8sObject[] {
  const defaultNode: K8sObject = {
    id: 'node-minikube',
    name: 'minikube',
    type: 'Node',
    status: 'Running',
    details: '192.168.49.2'
  };

  const awsNode: K8sObject = {
    id: 'node-aws-prod',
    name: 'aws-prod-worker-1',
    type: 'Node',
    status: 'Running',
    details: '10.250.3.114'
  };

  switch (lessonKey) {
    case '00-introduction':
      return [defaultNode];

    case '01-installation':
      // Switch context challenge starts in aws-prod
      return [awsNode];

    case '02-first-steps':
      return [
        defaultNode,
        {
          id: 'pod-logger-pod',
          name: 'logger-pod',
          type: 'Pod',
          status: 'Error',
          image: 'custom-logger:v1.0',
          namespace: 'default',
          details: 'CrashLoopBackOff: Missing environment variables'
        }
      ];

    case '03-core-concepts':
      return [
        defaultNode,
        {
          id: 'dep-web-app',
          name: 'web-app',
          type: 'Deployment',
          status: 'Active',
          replicas: { current: 0, desired: 3 },
          image: 'nginx:alpine',
          namespace: 'development'
        }
      ];

    case '04-real-project':
      return [
        defaultNode,
        {
          id: 'dep-api-deploy',
          name: 'api-deploy',
          type: 'Deployment',
          status: 'Active',
          replicas: { current: 0, desired: 1 },
          image: 'node:18-alpine',
          namespace: 'default'
        }
      ];

    case '05-debugging':
      return [
        defaultNode,
        {
          id: 'dep-broken-api',
          name: 'broken-api',
          type: 'Deployment',
          status: 'Active',
          replicas: { current: 1, desired: 1 },
          image: 'node:18-alpine',
          namespace: 'default'
        },
        {
          id: 'pod-broken-api-x9a4f',
          name: 'broken-api-x9a4f',
          type: 'Pod',
          status: 'CrashLoopBackOff',
          image: 'node:18-alpine',
          namespace: 'default',
          details: 'Liveness probe failed: HTTP probe 404 on /healthz'
        }
      ];

    case '06-production':
      return [
        defaultNode,
        {
          id: 'dep-scalable-app',
          name: 'scalable-app',
          type: 'Deployment',
          status: 'Active',
          replicas: { current: 2, desired: 2 },
          image: 'nginx:alpine',
          namespace: 'default'
        },
        {
          id: 'pod-scalable-app-1',
          name: 'scalable-app-8a71b',
          type: 'Pod',
          status: 'Running',
          image: 'nginx:alpine',
          namespace: 'default'
        },
        {
          id: 'pod-scalable-app-2',
          name: 'scalable-app-9c12a',
          type: 'Pod',
          status: 'Running',
          image: 'nginx:alpine',
          namespace: 'default'
        }
      ];

    case '07-challenges':
      return [
        defaultNode,
        {
          id: 'dep-web-server',
          name: 'web-server',
          type: 'Deployment',
          status: 'Active',
          replicas: { current: 2, desired: 2 },
          image: 'web-server:v2.1',
          namespace: 'prod'
        },
        {
          id: 'pod-web-server-1',
          name: 'web-server-5bc49',
          type: 'Pod',
          status: 'Running',
          image: 'web-server:v2.1',
          namespace: 'prod'
        },
        {
          id: 'pod-web-server-2',
          name: 'web-server-k8a2b',
          type: 'Pod',
          status: 'Running',
          image: 'web-server:v2.1',
          namespace: 'prod'
        },
        {
          id: 'svc-web-service',
          name: 'web-service',
          type: 'Service',
          status: 'Active',
          namespace: 'prod',
          details: 'Selector app=wrong-web-app-selector'
        }
      ];

    case '08-cheatsheets':
      return [
        defaultNode,
        {
          id: 'pod-stuck-pod',
          name: 'stuck-pod',
          type: 'Pod',
          status: 'Terminating',
          image: 'heavy-worker:latest',
          namespace: 'default'
        }
      ];

    case '09-interview':
      return [defaultNode];

    case '10-final-project':
      return [defaultNode];

    default:
      return [defaultNode];
  }
}

export function getDefaultManifests(lessonKey: string): Record<string, string> {
  switch (lessonKey) {
    case '02-first-steps':
      return {
        'web-pod.yaml': `apiVersion: v1
kind: Pod
metadata:
  name: web-pod
spec:
  containers:
  - name: nginx
    image: nginx:alpine
    ports:
    - containerPort: 80`
      };

    case '03-core-concepts':
      return {
        'deployment.yaml': `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-app
  namespace: development
spec:
  replicas: 3
  selector:
    matchLabels:
      app: web-app
  template:
    metadata:
      labels:
        app: web-app
    spec:
      containers:
      - name: web-app
        image: nginx:alpine
        ports:
        - containerPort: 8080`,
        'service.yaml': `apiVersion: v1
kind: Service
metadata:
  name: app-service
  namespace: development
spec:
  type: ClusterIP
  selector:
    app: web-app
  ports:
  - port: 80
    targetPort: 8080`
      };

    case '04-real-project':
      return {
        'secret.yaml': `apiVersion: v1
kind: Secret
metadata:
  name: db-credentials
type: Opaque
data:
  password: c3VwZXItc2VjcmV0`,
        'deployment.yaml': `apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-deploy
spec:
  replicas: 1
  selector:
    matchLabels:
      app: api-deploy
  template:
    metadata:
      labels:
        app: api-deploy
    spec:
      containers:
      - name: api-container
        image: node:18-alpine
        env:
        - name: DB_PASS
          valueFrom:
            secretKeyRef:
              name: db-credentials
              key: password`
      };

    case '05-debugging':
      return {
        'deployment.yaml': `apiVersion: apps/v1
kind: Deployment
metadata:
  name: broken-api
spec:
  replicas: 1
  selector:
    matchLabels:
      app: broken-api
  template:
    metadata:
      labels:
        app: broken-api
    spec:
      containers:
      - name: api-container
        image: node:18-alpine
        livenessProbe:
          httpGet:
            path: /healthz
            port: 8080
          initialDelaySeconds: 3
          periodSeconds: 5`
      };

    case '06-production':
      return {
        'hpa.yaml': `apiVersion: autoscaling/v1
kind: HorizontalPodAutoscaler
metadata:
  name: scalable-app
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: scalable-app
  minReplicas: 2
  maxReplicas: 10
  targetCPUUtilizationPercentage: 80`,
        'deployment.yaml': `apiVersion: apps/v1
kind: Deployment
metadata:
  name: scalable-app
spec:
  replicas: 2
  template:
    spec:
      containers:
      - name: app
        image: nginx:alpine
        resources:
          requests:
            cpu: 100m
          limits:
            cpu: 500m`
      };

    case '07-challenges':
      return {
        'service.yaml': `apiVersion: v1
kind: Service
metadata:
  name: web-service
  namespace: prod
spec:
  type: LoadBalancer
  selector:
    app: wrong-web-app-selector
  ports:
  - port: 80
    targetPort: 80`
      };

    case '10-final-project':
      return {
        'postgres-db.yaml': `apiVersion: apps/v1
kind: Deployment
metadata:
  name: postgres-db
spec:
  replicas: 1
  template:
    spec:
      containers:
      - name: postgres
        image: postgres:15-alpine
        env:
        - name: POSTGRES_PASSWORD
          valueFrom:
            secretKeyRef:
              name: prod-secrets
              key: pg-pass`,
        'web-backend.yaml': `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-backend
spec:
  replicas: 3
  template:
    spec:
      containers:
      - name: backend
        image: node:18-alpine
        ports:
        - containerPort: 80`
      };

    default:
      return {};
  }
}
