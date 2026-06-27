import { LessonStep } from '../types';

export const terraformLessons: { [key: string]: LessonStep } = {
  '00-introduction': {
    id: 'tf-00',
    title: '00-introduction',
    description: 'Explain Infrastructure as Code (IaC), declarative resource provisioning, and state engines.',
    objectives: [
      'Understand declarative versus imperative infrastructure configuration.',
      'Explain the purpose of the state file (.tfstate) and concurrency locking.',
      'Analyze the Terraform execution lifecycle: write, init, plan, apply.'
    ],
    prerequisites: [],
    duration: 15,
    commands: [
      {
        command: 'terraform version',
        description: 'Verify Terraform CLI version.',
        expectedOutput: 'Terraform v1.5.7\non darwin_amd64\n+ provider registry.terraform.io/hashicorp/aws v5.15.0'
      }
    ],
    explanation: 'Terraform allows you to write declarative code that models cloud infrastructure. It maintains a state file (`terraform.tfstate`) that maps real-world provisioned assets back to your code definitions. On execution, it computes resource diffs and applies modifications securely.',
    commonMistakes: ['Thinking Terraform is a configuration management tool like Ansible. Terraform provisions infrastructure; Ansible configures software inside already running infrastructure.'],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Terraform CLI Init',
      description: 'You wrote configuration files but cannot run plan. Initialize your working directory to download AWS providers.',
      difficulty: 'Easy',
      initialState: 'uninitialized_tf',
      hints: ['Run `terraform init` to download provider plugins.'],
      correctCommands: ['terraform init'],
      simulatedFailureOutput: 'Error: Provider directory is uninitialized. Run terraform init.',
      simulatedSuccessOutput: 'Initializing the backend...\nInitializing provider plugins...\n- Finding hashicorp/aws versions...\nTerraform has been successfully initialized!'
    },
    verificationChecklist: ['Providers are cached in .terraform directory.']
  },
  '03-core-concepts': {
    id: 'tf-03',
    title: '03-core-concepts',
    description: 'Terraform State, Variables, Outputs, and Providers.',
    objectives: [
      'Understand how variables parameterize files.',
      'Configure outputs to expose resource properties.',
      'Explain how state maintains mapping structures.'
    ],
    prerequisites: [],
    duration: 25,
    commands: [],
    explanation: 'Variables allow configuration parameterization, making modules reusable. Outputs let you pass data between configurations or display essential details (like public IP addresses) upon resource completion.',
    commonMistakes: ['Committing the `terraform.tfstate` containing sensitive cloud credentials to Git repositories.'],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Expose Provisioned IP',
      description: 'You want to display the public IP address of an EC2 instance on output. Create an output block named "instance_ip" referencing the public_ip of "aws_instance.web".',
      difficulty: 'Medium',
      initialState: 'missing_outputs',
      hints: [
        'Output template: output "instance_ip" { value = aws_instance.web.public_ip }.'
      ],
      correctCommands: [
        'output "instance_ip" {\n  value = aws_instance.web.public_ip\n}'
      ],
      simulatedFailureOutput: 'No outputs found in compilation config.',
      simulatedSuccessOutput: 'Outputs:\ninstance_ip = "54.210.45.22"\nConfiguration compiles successfully!'
    },
    verificationChecklist: ['Output configurations exist.', 'Can extract attributes upon deploy planning.']
  },
  '05-debugging': {
    id: 'tf-05',
    title: '05-debugging',
    description: 'Debug state mismatches, lock conflicts, and destructive resource replacement actions.',
    objectives: [
      'Resolve state locking issues and unlock resources.',
      'Understand what causes resources to be destroyed instead of modified.',
      'Trace syntax validation failures.'
    ],
    prerequisites: [],
    duration: 30,
    commands: [
      {
        command: 'terraform validate',
        description: 'Verify syntax, references, and configurations validity.',
        expectedOutput: 'Success! The configuration is valid.'
      }
    ],
    explanation: 'State locks prevent race conditions when multiple engineers apply plans concurrently. If a process crashes, locks remain and block future updates. These locks can be cleared using lock IDs. Additionally, changing certain immutable attributes (like VM AMI types or subnet blocks) forces Terraform to destroy and recreate resources rather than edit them.',
    commonMistakes: ['Not analyzing the plan output to check if resources are being recreated when you only intended to modify them.'],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Clear Concurrency State Lock',
      description: 'An aborted pipeline run left a state lock active on DynamoDB table lock identifier "79a3b2b-44". Unlock state manually to enable development iterations.',
      difficulty: 'Hard',
      initialState: 'tf_state_locked',
      hints: ['Use `terraform force-unlock <lock-id>`.'],
      correctCommands: ['terraform force-unlock 79a3b2b-44'],
      simulatedFailureOutput: 'Error: State lock active. Another operation is running.',
      simulatedSuccessOutput: 'Local lock successfully cleared! State lock "79a3b2b-44" released.'
    },
    verificationChecklist: ['State locks are cleared.', 'Future plan requests compile without collisions.']
  },
  '10-final-project': {
    id: 'tf-10',
    title: '10-final-project',
    description: 'Provision a complete secure infrastructure stack (VPC, Subnets, EC2, SG, DB) in Terraform.',
    objectives: [
      'Write highly organized, modular infrastructure files.',
      'Configure subnets, security firewalls, and EC2 nodes.',
      'Deploy, dry-run, verify, and document layouts.'
    ],
    prerequisites: [],
    duration: 45,
    commands: [],
    explanation: 'The final project ties all concepts together. You will build modular IaC layouts to isolate resources inside VPC networks, wire routing gateways, configure security firewalls, and launch web servers safely.',
    commonMistakes: [],
    cleanup: 'terraform destroy',
    exercises: [],
    challenge: {
      title: 'Complete Infrastructure Plan',
      description: 'Define your providers, variable constraints, VPC configurations, subnets, and EC2 deployments. Dry-run execution to confirm structural integrity.',
      difficulty: 'Production',
      initialState: 'empty_workspace',
      hints: [
        'Run `terraform plan` to analyze the action map of VPCs, subnets, and compute units.'
      ],
      correctCommands: ['terraform plan'],
      simulatedFailureOutput: 'Validation failed: unresolved resources dependency.',
      simulatedSuccessOutput: 'Plan: 5 to add, 0 to change, 0 to destroy.\nInfrastructure maps successfully validated and ready for safe production deployment!'
    },
    verificationChecklist: ['Full infrastructure blueprint passes validator checks.', 'Action maps reflect declarative plans.']
  }
};
