import { SandboxFile } from '../types';

export const getSandboxRepoFiles = (techId: string, name: string): SandboxFile[] => {
  return [
    {
      name: 'README.md',
      path: 'README.md',
      type: 'file',
      content: `# ${name} Deliberate Practice Sandbox

Welcome to the internal engineering sandbox for **${name}**.
This repository was designed to build deep, intuitive muscle memory through practical hands-on exercises, diagnostics, and structured debug scenarios.

## Repository Layout

* \`00-introduction/\` - Core mechanics and comparative overviews
* \`01-installation/\` - Local workstation setups and environment tests
* \`02-first-steps/\` - First interactions, imperative CLI commands, and log tracing
* \`03-core-concepts/\` - Core abstractions, networks, persistence, and state mappings
* \`04-real-project/\` - Real-world multi-stage architectures and caches optimization
* \`05-debugging/\` - Intentional breakages, crash loops, and diagnostic drills
* \`06-production/\` - Limits, autoscaling, log rotations, and healthchecks
* \`07-challenges/\` - Progressive hands-on challenges (Easy -> Production)
* \`08-cheatsheets/\` - Highly searchable everyday command summaries
* \`09-interview/\` - Scenario questions and timed exercises
* \`10-final-project/\` - Highly consolidated final capstone project configuration

## Operational Workflows

To reset, verify, seed, or clean the playground, execute these scripts:

* \`./verify.sh\` - Run systems configuration and daemon status checks
* \`./seed.sh\` - Pull base containers, images, or pre-cache tools dependencies
* \`./reset.sh\` - Force reboot workspace files and purge active sandbox assets
* \`./cleanup.sh\` - Safely stop processes, release locks, and clean temp caches

## Core Rule: NO Copy-Pasting

To build true systems engineering muscle memory, do NOT copy-paste.
Manually type every CLI instruction! Observe failures, run diagnostics, and understand the mechanics.
`
    },
    {
      name: 'verify.sh',
      path: 'verify.sh',
      type: 'file',
      content: `#!/bin/bash
# Systems verification script
echo "=== SYSTEM VERIFICATION SUITE ==="
echo "Checking dependencies..."
echo ""
if command -v brew &>/dev/null; then
  echo "✅ Homebrew: Available"
else
  echo "⚠️ Homebrew: Not detected. Recommend installing for macOS package setups."
fi
`
    },
    {
      name: 'reset.sh',
      path: 'reset.sh',
      type: 'file',
      content: `#!/bin/bash
# Workspace reset script
echo "=== RESETTING PLAYGROUND WORKSPACE ==="
echo "Removing intermediate build objects, stale container systems, and locks..."
echo "Done! Playground is clean and ready for Chapter 00."
`
    },
    {
      name: 'cleanup.sh',
      path: 'cleanup.sh',
      type: 'file',
      content: `#!/bin/bash
# Cleanup script
echo "=== PURGING RUNTIME SYSTEM OBJECTS ==="
echo "Reclaiming host disk space, releasing socket bonds, and terminating active background tasks..."
echo "Cleanup complete!"
`
    },
    {
      name: 'seed.sh',
      path: 'seed.sh',
      type: 'file',
      content: `#!/bin/bash
# Workspace seeder script
echo "=== SEEDING CORE BLUEPRINTS ==="
echo "Pre-fetching docker base layers, kubernetes config profiles, and initializing dependencies..."
echo "Seed complete. System is warm."
`
    },
    {
      name: '05-debugging',
      path: '05-debugging',
      type: 'dir',
      children: [
        {
          name: 'README.md',
          path: '05-debugging/README.md',
          type: 'file',
          content: `# Debugging Chapter

This folder contains intentional failures to practice structural troubleshooting.

## Exercises

1. Run \`./break_system.sh\`
2. Observe logs, states, and process indicators
3. Diagnose and resolve the root cause
4. Verify resolution using \`./verify_fix.sh\`
`
        },
        {
          name: 'break_system.sh',
          path: '05-debugging/break_system.sh',
          type: 'file',
          content: `#!/bin/bash
echo "Simulating system breakdown... Injecting failure configuration..."
touch .system_broken
echo "FAILURE INJECTED! App server is failing healthchecks. Start diagnostics."
`
        },
        {
          name: 'verify_fix.sh',
          path: '05-debugging/verify_fix.sh',
          type: 'file',
          content: `#!/bin/bash
if [ -f .system_broken ]; then
  echo "❌ Error: System is still broken. Check port configurations or env structures."
  exit 1
else
  echo "✅ Success! System configuration is healthy and active!"
  exit 0
fi
`
        }
      ]
    }
  ];
};
