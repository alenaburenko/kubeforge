import { LessonStep } from '../types';

export const helmLessons: { [key: string]: LessonStep } = {
  '00-introduction': {
    id: 'helm-00',
    title: '00-introduction',
    description: 'Understand Helm, the Kubernetes Package Manager, and why it is essential for scaling manifests.',
    objectives: [
      'Explain the problems of managing multiple duplicated Kubernetes YAML manifests.',
      'Define Chart, Release, Repository, and templates structures.',
      'Analyze how Helm simplifies package versioning, sharing, and rollbacks.'
    ],
    prerequisites: ['Basic Kubernetes manifests understanding.'],
    duration: 15,
    commands: [
      {
        command: 'helm version',
        description: 'Verify Helm CLI version and connectivity.',
        expectedOutput: 'version.BuildInfo{Version:"v3.12.3", GitCommit:"3a4834...", GitTreeState:"clean", GoVersion:"go1.20.7"}'
      }
    ],
    explanation: 'Helm is the package manager for Kubernetes. Rather than copy-pasting YAML files across development, staging, and production environments, Helm packages files into "Charts" and uses Go template interpolation to inject values dynamically.',
    commonMistakes: ['Confusing a Chart with a Release. A Chart is the reusable blueprint package. A Release is a running instantiation of a Chart inside a Kubernetes cluster.'],
    cleanup: 'None.',
    exercises: ['Identify the folders created inside a default Chart.'],
    challenge: {
      title: 'Helm Initialization check',
      description: 'Check if the Helm client is properly installed and verify we can locate repositories.',
      difficulty: 'Easy',
      initialState: 'repo_empty',
      hints: ['Use `helm repo list` or add stable repository.'],
      correctCommands: ['helm repo add bitnami https://charts.bitnami.com/bitnami'],
      simulatedFailureOutput: 'Error: no repositories to show',
      simulatedSuccessOutput: '"bitnami" has been added to your repositories'
    },
    verificationChecklist: ['Helm command returns active version header.']
  },
  '03-core-concepts': {
    id: 'helm-03',
    title: '03-core-concepts',
    description: 'Helm templates, values, and interpolation functions.',
    objectives: [
      'Understand values.yaml override dynamics.',
      'Write template logic with conditional blocks and loops.',
      'Dry-run dynamic files rendering.'
    ],
    prerequisites: [],
    duration: 25,
    commands: [],
    explanation: 'Helm values.yaml holds variables that templates reference. During deployment, Helm merges template code with values configurations to generate standard Kubernetes manifests.',
    commonMistakes: ['Incorrect indentation in template files, causing validation errors. Indentation in Helm template code must be exact to produce valid Kubernetes YAML.'],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Validate Template Rendering',
      description: 'You edited a Chart but want to verify the generated Kubernetes YAML without deploying it to the cluster. Use dry-run command.',
      difficulty: 'Medium',
      initialState: 'unverified_template',
      hints: ['Combine `helm install --dry-run --debug`.'],
      correctCommands: ['helm install my-app ./my-chart --dry-run --debug'],
      simulatedFailureOutput: 'Installation failed: connection refused.',
      simulatedSuccessOutput: '--- \n# Source: my-chart/templates/service.yaml\napiVersion: v1\nkind: Service\nmetadata:\n  name: my-app-service\nStatus: Dry-run successful!'
    },
    verificationChecklist: ['Manifests compile successfully without template syntax errors.']
  },
  '05-debugging': {
    id: 'helm-05',
    title: '05-debugging',
    description: 'Debug broken Helm releases, rollback failed upgrades, and handle value errors.',
    objectives: [
      'Trace failures inside custom templates.',
      'Rollback failed application releases with single command mechanisms.',
      'Fix values.yaml formatting errors.'
    ],
    prerequisites: [],
    duration: 25,
    commands: [
      {
        command: 'helm list',
        description: 'List all deployed releases and their current status.',
        expectedOutput: 'NAME     NAMESPACE REVISION UPDATED                  STATUS   CHART        APP VERSION\napi-app  default   2        2026-06-26 14:10:00 UTC  FAILED   api-chart-1.0 1.0.0'
      }
    ],
    explanation: 'When a `helm upgrade` fails (due to bad health probes, missing configurations, etc.), the release state shifts to FAILED. You can quickly restore the previous working revision using the `helm rollback` command, which creates a new historical release version.',
    commonMistakes: ['Forgetting that Helm release states remain FAILED until manual rollbacks or successful upgrades occur.'],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Rollback Release',
      description: 'An upgrade on "api-app" failed and took down production. Roll back the deployment to the last stable revision (Revision 1).',
      difficulty: 'Medium',
      initialState: 'release_failed_state',
      hints: ['Use `helm rollback api-app 1`.'],
      correctCommands: ['helm rollback api-app 1'],
      simulatedFailureOutput: 'Error: release is already in FAILED state.',
      simulatedSuccessOutput: 'Rollback release api-app to revision 1 completed successfully! Revision 3 is active.'
    },
    verificationChecklist: ['Release status is deployed.', 'Active revision points to working state.']
  },
  '10-final-project': {
    id: 'helm-10',
    title: '10-final-project',
    description: 'Package, parameterize, and deploy a complete production stack using Helm.',
    objectives: [
      'Build a complete reusable Chart structure from scratch.',
      'Configure values.yaml overriding profiles.',
      'Deploy and verify stable release dependencies.'
    ],
    prerequisites: [],
    duration: 40,
    commands: [],
    explanation: 'This project aggregates Helm skills into a final package. You will create charts, add dynamic templates, support custom value maps, compile setups, and verify cluster rollout parameters.',
    commonMistakes: [],
    cleanup: 'helm uninstall $(helm list -q)',
    exercises: [],
    challenge: {
      title: 'Build Reusable Deployment',
      description: 'Create and deploy a dynamic web service release named "prod-v2" using your chart, setting replicaCount=3 and serviceType=NodePort via command line overrides.',
      difficulty: 'Production',
      initialState: 'unparameterized_chart',
      hints: [
        'Use the --set CLI flag: `helm install prod-v2 ./app-chart --set replicaCount=3,service.type=NodePort`.'
      ],
      correctCommands: ['helm install prod-v2 ./app-chart --set replicaCount=3,service.type=NodePort'],
      simulatedFailureOutput: 'Error: service template cannot interpolate NodePort options.',
      simulatedSuccessOutput: 'Release "prod-v2" deployed! 3 replicas online, service exposed on NodePort successfully!'
    },
    verificationChecklist: ['Release compiles successfully.', 'Custom overrides active in active deployment values.']
  }
};
