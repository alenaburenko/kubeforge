import { LessonStep } from '../types';

export const linuxLessons: { [key: string]: LessonStep } = {
  '00-introduction': {
    id: 'linux-00',
    title: '00-introduction',
    description: 'Understand the Linux kernel, shells, and hierarchical filesystem structure.',
    objectives: [
      'Explain shell environments and PATH initialization mechanisms.',
      'Navigate the root directories tree structure (/etc, /var, /bin, /usr, /proc, /sys).',
      'Explain kernel system calls versus user space utilities.'
    ],
    prerequisites: [],
    duration: 15,
    commands: [
      {
        command: 'pwd',
        description: 'Print the current active directory.',
        expectedOutput: '/sandbox/linux'
      },
      {
        command: 'uname -a',
        description: 'Display kernel and system architecture information.',
        expectedOutput: 'Linux sandbox-host 6.1.0-13-amd64 #1 SMP PREEMPT_DYNAMIC Debian x86_64 GNU/Linux'
      }
    ],
    explanation: 'Linux isolates the core operating system kernel from user applications. System calls (syscalls) let user processes request kernel services (like reading files, starting threads, or allocating memory). Virtual filesystems like `/proc` and `/sys` expose real-time kernel and hardware statistics as standard text files.',
    commonMistakes: ['Confusing shell built-ins (like cd or echo) with external executable programs (like ls or ping).'],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Locate Environment Binary',
      description: 'Find where the "curl" executable is located on your path to verify standard shell directories accessibility.',
      difficulty: 'Easy',
      initialState: 'binary_check',
      hints: ['Use `which curl` or `whereis curl`.'],
      correctCommands: ['which curl'],
      simulatedFailureOutput: 'Binary not found or path unresolved.',
      simulatedSuccessOutput: '/usr/bin/curl'
    },
    verificationChecklist: ['Standard commands resolve in terminal search lists.']
  },
  '03-core-concepts': {
    id: 'linux-03',
    title: '03-core-concepts',
    description: 'Permissions (chmod, chown), pipes, redirects, and signals.',
    objectives: [
      'Explain numeric (755, 644) and symbolic permissions formatting.',
      'Leverage stdin/stdout/stderr pipes and routing files redirects.',
      'Control processes using termination signals (SIGINT, SIGTERM, SIGKILL).'
    ],
    prerequisites: [],
    duration: 25,
    commands: [],
    explanation: 'Every file and directory has owner, group, and other permission sets. Standard permissions are Read (4), Write (2), and Execute (1). Redirection operators like `>` write stdout to files, `2>` routes stderr, and `|` streams one process output directly to the input of another.',
    commonMistakes: ['Running `chmod 777` to resolve permission errors. This is a severe security risk. Apply precise least-privilege permissions instead.'],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Secure Script Executable',
      description: 'You wrote a cleanup script "cleanup.sh" but it fails with "Permission denied". Modify permissions so only the owner has write privileges, but everyone can read and execute it (chmod 755).',
      difficulty: 'Medium',
      initialState: 'unexecutable_script',
      hints: ['Use `chmod 755 cleanup.sh`.'],
      correctCommands: ['chmod 755 cleanup.sh'],
      simulatedFailureOutput: 'sh: ./cleanup.sh: Permission denied',
      simulatedSuccessOutput: 'Permissions successfully updated to -rwxr-xr-x! Execution completed.'
    },
    verificationChecklist: ['Script execute permissions are set correctly.']
  },
  '05-debugging': {
    id: 'linux-05',
    title: '05-debugging',
    description: 'Debug disk space leaks, port collisions, processes hangs, and memory pressure limits.',
    objectives: [
      'Locate and clear hidden bloated log files consuming storage.',
      'Identify processes blocking application ports using socket queries.',
      'Trace process system calls using diagnostic utilities.'
    ],
    prerequisites: [],
    duration: 30,
    commands: [
      {
        command: 'df -h',
        description: 'Display disk filesystem usage metrics.',
        expectedOutput: 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        80G   76G  3.8G  96% /'
      }
    ],
    explanation: 'When disks fill up, check the largest directories using `du`. When ports are blocked, query active socket listeners using `netstat` or `ss` to identify and terminate the offending process PID.',
    commonMistakes: ['Deleting active log files directly with `rm` while processes are still writing to them, which does not reclaim disk space until the processes are restarted. Empty the file using `> filename` instead.'],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Find Port listener',
      description: 'Your application server cannot bind to port 5000. Identify the PID of the process blocking port 5000 using socket statistics.',
      difficulty: 'Hard',
      initialState: 'port_blocked_state',
      hints: ['Use `ss -lptn "sport = :5000"` or `netstat -lptn | grep 5000`.'],
      correctCommands: ['ss -lptn "sport = :5000"'],
      simulatedFailureOutput: 'Port listener is silent or unidentified.',
      simulatedSuccessOutput: 'State      Recv-Q Send-Q Local Address:Port Peer Address:Port Process\nLISTEN     0      128          *:5000             *:*     users:(("node",pid=1432,fd=19))'
    },
    verificationChecklist: ['Offending process PID is identified.']
  },
  '10-final-project': {
    id: 'linux-10',
    title: '10-final-project',
    description: 'Build a secure, hardened Linux server environment with custom background daemons.',
    objectives: [
      'Write robust shell automation scripts with variable controls.',
      'Configure systemd unit files to manage background service lifecycles.',
      'Establish robust system metric collection scripts.'
    ],
    prerequisites: [],
    duration: 45,
    commands: [],
    explanation: 'This final project applies Linux systems administration concepts. You will write automated scripts to monitor disk usage, package background scripts as persistent systemd services, and configure automated system checks.',
    commonMistakes: [],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Install systemd Service',
      description: 'Create a systemd unit configuration file named "backup-daemon.service" inside "/etc/systemd/system/", reload the daemon, and start the service.',
      difficulty: 'Production',
      initialState: 'unregistered_systemd_daemon',
      hints: [
        'Place configuration, then run `systemctl daemon-reload` and `systemctl start backup-daemon.service`.'
      ],
      correctCommands: [
        'systemctl daemon-reload',
        'systemctl start backup-daemon.service'
      ],
      simulatedFailureOutput: 'Systemd service file missing or unparsed by controller manager.',
      simulatedSuccessOutput: 'systemctl reload completed.\nService backup-daemon is now active (running) as a persistent background server daemon!'
    },
    verificationChecklist: ['Service reports active status.', 'Processes persist across terminal shutdowns.']
  }
};
