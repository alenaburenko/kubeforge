import { Technology } from '../types';
import { dockerLessons } from './docker';
import { kubernetesLessons } from './kubernetes';
import { helmLessons } from './helm';
import { terraformLessons } from './terraform';
import { gitLessons } from './git';
import { linuxLessons } from './linux';
import { graphqlLessons } from './graphql';

export const technologies: Technology[] = [
  {
    id: 'docker',
    name: 'Docker',
    icon: 'Container',
    description: 'Containerization, layered file systems, volumes, networks, and caching optimizations.',
    lessons: dockerLessons,
    resetScript: `#!/bin/bash\necho "Resetting Docker sandbox..."\ndocker rm -f $(docker ps -aq) 2>/dev/null || true\ndocker volume rm $(docker volume ls -q) 2>/dev/null || true\ndocker network prune -f 2>/dev/null || true\necho "Docker environment reset completed successfully!"`,
    cleanupScript: `#!/bin/bash\necho "Cleaning up Docker resources..."\ndocker stop $(docker ps -q) 2>/dev/null || true\ndocker system prune -f\necho "Cleanup completed!"`,
    verifyScript: `#!/bin/bash\necho "Verifying Docker setup..."\nif ! command -v docker &> /dev/null; then\n  echo "❌ Error: Docker is not installed."\n  exit 1\nfi\nif ! docker info &> /dev/null; then\n  echo "❌ Error: Docker daemon is not running."\n  exit 1\nfi\necho "✅ Docker is installed and running successfully!"`,
    seedScript: `#!/bin/bash\necho "Seeding Docker sandbox..."\ndocker pull nginx:alpine &>/dev/null || true\ndocker pull postgres:alpine &>/dev/null || true\necho "Seeding completed successfully!"`
  },
  {
    id: 'kubernetes',
    name: 'Kubernetes',
    icon: 'Network',
    description: 'Orchestration, control plane, Pods, Services, Deployments, ConfigMaps, and debugging.',
    lessons: kubernetesLessons,
    resetScript: `#!/bin/bash\necho "Resetting Kubernetes namespace..."\nkubectl delete namespace development staging prod 2>/dev/null || true\nkubectl delete deployments,services,pods,secrets,configmaps --all 2>/dev/null || true\necho "Kubernetes reset complete!"`,
    cleanupScript: `#!/bin/bash\necho "Cleaning up Kubernetes cluster..."\nminikube stop 2>/dev/null || true\necho "Cleanup complete!"`,
    verifyScript: `#!/bin/bash\necho "Verifying Kubernetes..."\nif ! command -v kubectl &> /dev/null; then\n  echo "❌ Error: kubectl is not installed."\n  exit 1\nfi\nif ! kubectl cluster-info &> /dev/null; then\n  echo "❌ Error: Cannot connect to cluster. Ensure minikube or docker-desktop is running."\n  exit 1\nfi\necho "✅ Kubernetes is active and responding!"`,
    seedScript: `#!/bin/bash\necho "Pre-caching images inside Minikube..."\nminikube image load nginx:alpine &>/dev/null || true\necho "Seeding complete!"`
  },
  {
    id: 'helm',
    name: 'Helm',
    icon: 'Package',
    description: 'Dynamic package management, templates, values overrides, and release rollbacks.',
    lessons: helmLessons,
    resetScript: `#!/bin/bash\necho "Uninstalling Helm releases..."\nhelm uninstall $(helm list -q) 2>/dev/null || true\necho "Helm reset complete!"`,
    cleanupScript: `#!/bin/bash\necho "Cleaning Helm caches..."\nrm -rf ~/.cache/helm\necho "Cleanup complete!"`,
    verifyScript: `#!/bin/bash\necho "Verifying Helm CLI..."\nif ! command -v helm &> /dev/null; then\n  echo "❌ Error: Helm is not installed."\n  exit 1\nfi\necho "✅ Helm is installed and active!"`,
    seedScript: `#!/bin/bash\necho "Adding default repositories..."\nhelm repo add bitnami https://charts.bitnami.com/bitnami &>/dev/null || true\nhelm repo update &>/dev/null || true\necho "Seeding complete!"`
  },
  {
    id: 'terraform',
    name: 'Terraform',
    icon: 'Layers',
    description: 'Infrastructure as Code (IaC), state management, variables, and plan execution.',
    lessons: terraformLessons,
    resetScript: `#!/bin/bash\necho "Clearing local Terraform states..."\nrm -rf .terraform* *.tfstate*\necho "Terraform reset complete!"`,
    cleanupScript: `#!/bin/bash\necho "Cleaning terraform logs..."\nrm -f terraform.log\necho "Cleanup complete!"`,
    verifyScript: `#!/bin/bash\necho "Verifying Terraform installation..."\nif ! command -v terraform &> /dev/null; then\n  echo "❌ Error: Terraform is not installed."\n  exit 1\nfi\necho "✅ Terraform is active!"`,
    seedScript: `#!/bin/bash\necho "Pre-caching plugins..."\nterraform init -backend=false &>/dev/null || true\necho "Seeding complete!"`
  },
  {
    id: 'git',
    name: 'Git',
    icon: 'GitBranch',
    description: 'Commit models, recursive merges, conflict resolution, rebasing, and bisect.',
    lessons: gitLessons,
    resetScript: `#!/bin/bash\necho "Resetting Git repository..."\nrm -rf .git\ngit init &>/dev/null || true\necho "Git reset complete!"`,
    cleanupScript: `#!/bin/bash\necho "Cleaning up backup folders..."\nrm -rf *.bak\necho "Cleanup complete!"`,
    verifyScript: `#!/bin/bash\necho "Checking Git CLI..."\nif ! command -v git &> /dev/null; then\n  echo "❌ Error: Git is not installed."\n  exit 1\nfi\necho "✅ Git is installed!"`,
    seedScript: `#!/bin/bash\necho "Configuring git credentials..."\ngit config --local user.name "Student"\ngit config --local user.email "student@sandbox.io"\necho "Seeding complete!"`
  },
  {
    id: 'linux',
    name: 'Linux',
    icon: 'Terminal',
    description: 'Shell commands, permissions, ownership, piping, diagnostics, and background daemons.',
    lessons: linuxLessons,
    resetScript: `#!/bin/bash\necho "Clearing temp playground files..."\nrm -rf /tmp/playground/*\necho "Linux sandbox reset complete!"`,
    cleanupScript: `#!/bin/bash\necho "Removing log files..."\nrm -f *.log\necho "Cleanup complete!"`,
    verifyScript: `#!/bin/bash\necho "Verifying system shell..."\necho "✅ Running on $(uname -s)"`,
    seedScript: `#!/bin/bash\nmkdir -p /tmp/playground\necho "Sandbox loaded!" > /tmp/playground/readme.txt\necho "Seeding complete!"`
  },
  {
    id: 'graphql',
    name: 'GraphQL',
    icon: 'Share2',
    description: 'Schema designs, mutations, query execution, resolvers, and DataLoader batching.',
    lessons: graphqlLessons,
    resetScript: `#!/bin/bash\necho "Resetting local schemas..."\nrm -rf schema.graphql\necho "GraphQL reset complete!"`,
    cleanupScript: `#!/bin/bash\necho "Cleaning build files..."\nrm -rf dist/\necho "Cleanup complete!"`,
    verifyScript: `#!/bin/bash\necho "Checking Node runtime..."\nif ! command -v node &> /dev/null; then\n  echo "❌ Error: Node.js is not installed."\n  exit 1\nfi\necho "✅ Node runtime active!"`,
    seedScript: `#!/bin/bash\nnpm install graphql dataloader &>/dev/null || true\necho "Seeding complete!"`
  }
];
