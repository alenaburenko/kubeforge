import { LessonStep } from '../types';

export const dockerLessons: { [key: string]: LessonStep } = {
  '00-introduction': {
    id: 'docker-00',
    title: '00-introduction',
    description: 'Understand virtualization vs containerization, and why Docker exists.',
    objectives: [
      'Understand the limitations of hypervisor-based Virtual Machines.',
      'Explain container isolation using Linux Namespaces and Cgroups.',
      'Compare VM startup speed, disk usage, and resource consumption against containers.'
    ],
    prerequisites: ['Basic Linux command-line understanding.'],
    duration: 15,
    commands: [
      {
        command: 'docker --version',
        description: 'Check if Docker CLI is installed and responsive.',
        expectedOutput: 'Docker version 24.0.7, build afdd53b'
      },
      {
        command: 'docker info',
        description: 'Display system-wide information about the Docker installation.',
        expectedOutput: 'Containers: 0\nRunning: 0\nPaused: 0\nStopped: 0\nImages: 0\nServer Version: 24.0.7\nOS: macOS Sonoma 14.1\nKernel Version: 23.1.0'
      }
    ],
    explanation: 'Docker uses Linux namespaces (for process isolation, network isolation, mount isolation, etc.) and control groups (cgroups, for limiting resource usage like CPU, memory, and I/O) to isolate environments without the overhead of a full hypervisor and guest OS. This makes containers fast (seconds to boot) and lightweight (megabytes instead of gigabytes).',
    commonMistakes: [
      'Thinking Docker is a Virtual Machine. Docker containers share the host kernel; VMs run a dedicated guest OS kernel.',
      'Running Docker commands without the Docker daemon being started.'
    ],
    cleanup: 'No resources were created, so no cleanup is needed.',
    exercises: [
      'Compare your local machine CPU usage when booting a VM vs running a lightweight alpine container.',
      'Research the difference between cgroups v1 and cgroups v2.'
    ],
    challenge: {
      title: 'Docker Core Checkup',
      description: 'The Docker daemon is stopped. Try starting a test container and inspect the error. Then start the daemon and run the container.',
      difficulty: 'Easy',
      initialState: 'daemon_stopped',
      hints: [
        'If the daemon is stopped, docker client commands will return a connection refused error.',
        'Use the mock desktop app controls or mock start script to turn the daemon on.'
      ],
      correctCommands: ['docker run hello-world'],
      simulatedFailureOutput: 'Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?',
      simulatedSuccessOutput: 'Hello from Docker! This message shows that your installation appears to be working correctly.'
    },
    verificationChecklist: [
      'Docker CLI is installed.',
      'Docker daemon is running.',
      'Able to fetch version and info headers without errors.'
    ]
  },
  '01-installation': {
    id: 'docker-01',
    title: '01-installation',
    description: 'Install Docker Desktop on macOS/Linux and understand its engine components.',
    objectives: [
      'Install Docker Desktop using Homebrew or manual bundle.',
      'Set up developer configurations (resource limits, DNS, disk size).',
      'Understand the architecture: Client, Daemon, Registries.'
    ],
    prerequisites: ['Homebrew installed (for macOS).'],
    duration: 15,
    commands: [
      {
        command: 'brew install --cask docker',
        description: 'Install Docker Desktop on macOS via Homebrew Cask.',
        expectedOutput: '==> Downloading https://desktop.docker.com/mac/main/amd64/Docker.dmg\n==> Installing Cask docker\n🍺  docker was successfully installed!'
      }
    ],
    explanation: 'Docker Desktop runs a highly optimized lightweight Linux VM (using HyperKit or Virtualization.framework on Mac, WSL2 on Windows) to host the Linux kernel required by Docker containers. The local Docker CLI communicates with the Docker Daemon inside that VM over a Unix domain socket `/var/run/docker.sock`.',
    commonMistakes: [
      'Allocating too much memory or CPU to Docker Desktop, causing host system lag.',
      'Forgetting that Docker Desktop needs manual start on boot if automatic start is disabled.'
    ],
    cleanup: 'Do not uninstall docker, you will need it for the next chapters!',
    exercises: [
      'Adjust the resource limits in Docker Desktop Settings to 2 CPUs and 4GB RAM.',
      'Check the location of docker socket using `ls -la /var/run/docker.sock`.'
    ],
    challenge: {
      title: 'Homebrew Docker Install Check',
      description: 'Verify Docker is installed and the Homebrew formula is linked properly.',
      difficulty: 'Easy',
      initialState: 'not_verified',
      hints: [
        'Check docker command availability.',
        'Ensure the symlink is active.'
      ],
      correctCommands: ['which docker'],
      simulatedFailureOutput: 'docker not found',
      simulatedSuccessOutput: '/usr/local/bin/docker'
    },
    verificationChecklist: [
      'docker binary is present in PATH.',
      'Docker Desktop Dashboard is accessible from macOS Application launcher.'
    ]
  },
  '02-first-steps': {
    id: 'docker-02',
    title: '02-first-steps',
    description: 'Pull images, run, list, stop, and clean up basic containers.',
    objectives: [
      'Pull images from Docker Hub.',
      'Run containers in foreground, background (detached), and interactive mode.',
      'Inspect logs and process states.'
    ],
    prerequisites: ['Docker installed and running.'],
    duration: 20,
    commands: [
      {
        command: 'docker pull nginx:alpine',
        description: 'Pull the lightweight alpine-based NGINX image from Docker Hub.',
        expectedOutput: 'alpine: Pulling from library/nginx\nDigest: sha256:d82a1a... \nStatus: Downloaded newer image for nginx:alpine'
      },
      {
        command: 'docker run -d -p 8080:80 --name web-test nginx:alpine',
        description: 'Run NGINX container in detached mode (-d) mapping port 8080 to container port 80.',
        expectedOutput: 'a1b2c3d4e5f6g7h8i9j0...'
      },
      {
        command: 'docker ps',
        description: 'List all running containers.',
        expectedOutput: 'CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS         PORTS                  NAMES\na1b2c3d4e5f6   nginx:alpine   "/docker-entrypoint.…"   5 seconds ago   Up 4 seconds   0.0.0.0:8080->80/tcp   web-test'
      }
    ],
    explanation: 'When you run `docker run -d -p 8080:80 nginx:alpine`, Docker checks for the image locally. If not found, it pulls it. It then instantiates a writeable container layer on top of the read-only image layers, configures network port redirection from port 8080 of the host to port 80 of the container, and boots the container entrypoint.',
    commonMistakes: [
      'Trying to run multiple containers on the same host port (e.g. running two nginx containers on 8080).',
      'Thinking a container keeps running without a primary foreground process.'
    ],
    cleanup: 'docker stop web-test && docker rm web-test',
    exercises: [
      'Run an interactive alpine shell using `docker run -it alpine sh`. Inspect the file system inside.',
      'Examine container logs using `docker logs web-test`.'
    ],
    challenge: {
      title: 'Port-Collision Debugging',
      description: 'You want to run a second Nginx web server named "web-prod". But port 8080 is already in use by "web-test". Start the container on a free port (like 8081).',
      difficulty: 'Medium',
      initialState: 'port_collision_state',
      hints: [
        'The command is `docker run -d -p <host_port>:<container_port> --name <name> <image>`.',
        'Make sure to use 8081 as the host port and 80 as the container port, named web-prod.'
      ],
      correctCommands: ['docker run -d -p 8081:80 --name web-prod nginx:alpine'],
      simulatedFailureOutput: 'docker: Error response from daemon: driver failed programming external connectivity on endpoint web-prod: Bind for 0.0.0.0:8080 failed: port is already allocated.',
      simulatedSuccessOutput: 'b5e6f7a8c9d0... \nContainer web-prod started successfully on port 8081.'
    },
    verificationChecklist: [
      'Container runs successfully without port conflicts.',
      'Able to fetch homepage from the second server.'
    ]
  },
  '03-core-concepts': {
    id: 'docker-03',
    title: '03-core-concepts',
    description: 'Understand the layered file system, storage volumes, and bridge networks.',
    objectives: [
      'Explain UnionFS (Union File System) and copy-on-write.',
      'Create and attach named volumes for data persistence.',
      'Create custom bridge networks to let containers communicate by name.'
    ],
    prerequisites: ['Basic container management.'],
    duration: 25,
    commands: [
      {
        command: 'docker volume create db_data',
        description: 'Create a persistent named volume.',
        expectedOutput: 'db_data'
      },
      {
        command: 'docker network create app_net',
        description: 'Create an isolated custom bridge network.',
        expectedOutput: 'f3d9c7a2b5...'
      }
    ],
    explanation: 'Docker containers are disposable. Any data written directly to a container is lost when it is destroyed. To persist data, Docker uses volumes, which bypass the UnionFS layer and write directly to the host filesystem. For networking, default bridge networking is generic, but custom bridge networks enable automatic DNS resolution, allowing containers to connect to each other using their container names as hostnames.',
    commonMistakes: [
      'Writing persistent data (like PostgreSQL tables) inside the container filesystem instead of a mounted volume.',
      'Expecting containers on the default bridge network to resolve each other by name (DNS is only enabled on user-defined networks).'
    ],
    cleanup: 'docker network rm app_net && docker volume rm db_data',
    exercises: [
      'Run a PostgreSQL container with `-v db_data:/var/lib/postgresql/data`.',
      'Connect an app container and a DB container to the same network and verify ping by container name.'
    ],
    challenge: {
      title: 'DNS Resolution Practice',
      description: 'An application container "api" needs to query a database container "postgres-db". They are running but cannot ping each other. Connect both to a custom network named "backend-net".',
      difficulty: 'Medium',
      initialState: 'unconnected_network',
      hints: [
        'First create the network if needed: `docker network create backend-net`.',
        'Then connect both using: `docker network connect backend-net api` and `docker network connect backend-net postgres-db`.'
      ],
      correctCommands: [
        'docker network create backend-net',
        'docker network connect backend-net api',
        'docker network connect backend-net postgres-db'
      ],
      simulatedFailureOutput: 'ping: postgres-db: Name or service not known',
      simulatedSuccessOutput: '64 bytes from postgres-db (172.18.0.3): icmp_seq=1 ttl=64 time=0.082 ms\nConnection established successfully!'
    },
    verificationChecklist: [
      'Custom bridge network exists.',
      'Containers can resolve and ping each other by name.'
    ]
  },
  '04-real-project': {
    id: 'docker-04',
    title: '04-real-project',
    description: 'Write optimal Dockerfiles using multi-stage builds and non-root users.',
    objectives: [
      'Write multi-stage Dockerfiles to minimize final image sizes.',
      'Leverage layer caching by structuring instructions correctly.',
      'Enhance security by running as a non-privileged custom user.'
    ],
    prerequisites: ['Understanding of layered images.'],
    duration: 30,
    commands: [
      {
        command: 'cat Dockerfile',
        description: 'Display an optimized multi-stage Node.js build config.',
        expectedOutput: 'FROM node:20-alpine AS builder\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY . .\nRUN npm run build\n\nFROM node:20-alpine AS runner\nWORKDIR /app\nENV NODE_ENV=production\nCOPY --from=builder /app/dist ./dist\nCOPY --from=builder /app/package*.json ./\nRUN npm ci --only=production\nUSER node\nCMD ["node", "dist/server.js"]'
      }
    ],
    explanation: 'Multi-stage builds use multiple `FROM` instructions in a single Dockerfile. You can compile your source code, install devDependencies, and test in early stages, then copy *only* the compiled assets and runtime dependencies into a pristine, minimal final stage. Structuring your file with `COPY package*.json` and `RUN npm install` *before* `COPY . .` ensures your package installation layer is cached unless dependencies change, reducing build times from minutes to seconds.',
    commonMistakes: [
      'Copying source files BEFORE running dependencies installation, which invalidates the cache for every single code edit.',
      'Running applications inside the container as `root`. If a container is compromised, the attacker has root privileges on the container and potentially the host.'
    ],
    cleanup: 'docker image prune -f',
    exercises: [
      'Refactor an old monolithic Dockerfile into a 2-stage build.',
      'Examine the sizes of images using `docker images`. Compare the mono-stage node image (~900MB) to the multi-stage alpine image (~150MB).'
    ],
    challenge: {
      title: 'Optimize Layer Cache',
      description: 'A developer complains that docker builds are taking 5 minutes even when changing only one line of code in index.js. Fix the Dockerfile copy pattern.',
      difficulty: 'Hard',
      initialState: 'unoptimized_cache',
      hints: [
        'Place package.json copy and npm install BEFORE copying the rest of the workspace.',
        'This ensures npm install is only re-run when package.json changes.'
      ],
      correctCommands: [
        'COPY package.json .',
        'RUN npm install',
        'COPY . .'
      ],
      simulatedFailureOutput: 'Step 3/5 : COPY . .\n ---> Running npm install (Takes 120 seconds...)\nOptimizations failed.',
      simulatedSuccessOutput: 'Step 3/5 : COPY package.json .\nStep 4/5 : RUN npm install (Using cache)\nStep 5/5 : COPY . .\nSuccessfully built image in 1.2 seconds!'
    },
    verificationChecklist: [
      'Builder stage is separate from runner stage.',
      'No files are copied unnecessarily.',
      'Non-root user (like node, uid 1000) runs the application process.'
    ]
  },
  '05-debugging': {
    id: 'docker-05',
    title: '05-debugging',
    description: 'Diagnose and resolve common container exit codes and networking failures.',
    objectives: [
      'Inspect container exit statuses (137, 139, 1).',
      'Debug immediate container crashes and missing foreground processes.',
      'Troubleshoot port bindings, environment variable overrides, and pathing.'
    ],
    prerequisites: ['Dockerfile writing.'],
    duration: 30,
    commands: [
      {
        command: 'docker inspect web-test --format="{{.State.ExitCode}}"',
        description: 'Retrieve the exact exit code of a crashed container.',
        expectedOutput: '137'
      },
      {
        command: 'docker logs web-test',
        description: 'Read the stderr logs of the container leading to failure.',
        expectedOutput: 'Error: Connection string missing. Please set DB_URL env var.'
      }
    ],
    explanation: 'Common Docker exit codes:\n- `Exit Code 1`: General application error (e.g., syntax error, uncaught exception).\n- `Exit Code 137`: Container was killed by the OS (OutOfMemoryKiller or `docker stop`).\n- `Exit Code 139`: Segmentation fault.\n- `Immediate Exit (0)`: The primary CMD finished execution (e.g. running `CMD ["python", "script.py"]` where script finishes immediately instead of running a long-lived server). Containers live ONLY as long as their primary pid (PID 1) is running.',
    commonMistakes: [
      'Not passing `-it` or foreground blocks to keep a background script container alive.',
      'Failing to verify container logs when containers are silently in "Exited" state.'
    ],
    cleanup: 'docker rm -f $(docker ps -aq)',
    exercises: [
      'Create a container that exits immediately and inspect its state with `docker ps -a`.',
      'Intentionally trigger an OOM limit on a container using `--memory="4m"` and check if it gets OOMKilled.'
    ],
    challenge: {
      title: 'Container Exits Instantly',
      description: 'You deployed a web application container named "api-server" but it stops immediately (exit code 0). Looking at CMD in Dockerfile, it is running a task instead of starting the background listener. Fix the CMD instruction.',
      difficulty: 'Hard',
      initialState: 'instant_exit_state',
      hints: [
        'An exit code of 0 means the CMD finished its task perfectly and has nothing more to do.',
        'Change CMD from ["node", "migration-job.js"] to ["node", "app-server.js"] to launch the persistent API server.'
      ],
      correctCommands: ['CMD ["node", "app-server.js"]'],
      simulatedFailureOutput: 'Exited (0) 2 seconds ago. Server shutdown gracefully.',
      simulatedSuccessOutput: 'Server running on port 3000. PID 1 is active. Status: healthy!'
    },
    verificationChecklist: [
      'Container remains running after launch.',
      'Primary PID is a long-lived server process.',
      'Logs confirm the listener is active.'
    ]
  },
  '06-production': {
    id: 'docker-06',
    title: '06-production',
    description: 'Enforce resource limits, logging drivers, and health checks in production containers.',
    objectives: [
      'Enforce hard memory and CPU limits using cgroups limitations.',
      'Configure auto-healing via HEALTHCHECK directives.',
      'Implement structured JSON logging with custom rotation parameters.'
    ],
    prerequisites: ['Basic Docker optimization.'],
    duration: 35,
    commands: [
      {
        command: 'docker run -d --cpus="0.5" --memory="256m" --restart=on-failure:3 --name prod-api nginx:alpine',
        description: 'Run production container with limited resources, self-healing restart policy, and names.',
        expectedOutput: 'cf2d90a1b...'
      }
    ],
    explanation: 'In production, unregulated containers can starve the host system resources, causing crashes. We configure cgroup limitations (`--cpus`, `--memory`) to ensure high availability. Furthermore, healthchecks tell the Docker engine if the container is actually working (answering API requests) rather than just having a running process. If a container fails healthchecks, Docker marks it unhealthy, which lets orchestrators know to reboot or redirect traffic.',
    commonMistakes: [
      'Omitting memory limits, which leaves containers susceptible to memory leaks that can bring down the entire host.',
      'Using the default json-file log driver without log rotation, which eventually fills up host disk space.'
    ],
    cleanup: 'docker stop prod-api && docker rm prod-api',
    exercises: [
      'Build a Dockerfile with a `HEALTHCHECK --interval=5s --timeout=3s CMD curl -f http://localhost/ || exit 1` clause.',
      'Inspect the healthy/unhealthy container states in `docker ps`.'
    ],
    challenge: {
      title: 'Structured Log Rotation Config',
      description: 'A node logging process has filled up the host disk. Start a container named "rotated-web" using Nginx, but restrict log files to maximum 3 files of 10MB each using log-opt.',
      difficulty: 'Expert',
      initialState: 'disk_space_leaked',
      hints: [
        'Use `--log-driver json-file --log-opt max-size=10m --log-opt max-file=3`.',
        'Command structure: `docker run -d --name rotated-web --log-driver json-file --log-opt max-size=10m --log-opt max-file=3 nginx:alpine`.'
      ],
      correctCommands: ['docker run -d --name rotated-web --log-driver json-file --log-opt max-size=10m --log-opt max-file=3 nginx:alpine'],
      simulatedFailureOutput: 'Disk space fully exhausted. Default logging is taking 45GB.',
      simulatedSuccessOutput: 'Container started with structured JSON logging and strict rotation policies (max 3 files, 10MB each).'
    },
    verificationChecklist: [
      'Log rotation configuration is active.',
      'Resource cgroup limits are present.',
      'Container recovers automatically if process stops.'
    ]
  },
  '07-challenges': {
    id: 'docker-07',
    title: '07-challenges',
    description: 'Hands-on practice challenges of progressively higher difficulty levels.',
    objectives: [
      'Solve container and image deployment challenges under time pressure.',
      'Gain real production intuition without guides.'
    ],
    prerequisites: ['Docker core chapters completed.'],
    duration: 30,
    commands: [],
    explanation: 'Real-world operations present complex challenges that combine networking, permissions, caching, and storage. These interactive exercises build CLI intuition by simulating unexpected container errors and forcing you to trace them manually.',
    commonMistakes: ['Skipping diagnostic steps before writing code.', 'Assuming a network or volume is automatically shared.'],
    cleanup: 'Run standard cleanups to wipe intermediate containers.',
    exercises: ['Solve the expert scenario below.'],
    challenge: {
      title: 'Expert: The Orphaned Port Challenge',
      description: 'An old container crash left an orphaned process listening on port 3000. You must start a container named "api-v2" on port 3000, but it fails. Kill the offending listener on the host or map to an alternative port (e.g. 3001) to verify deployment.',
      difficulty: 'Expert',
      initialState: 'orphaned_port_state',
      hints: [
        'To list active listeners, typically developers run netstat or lsof -i :3000.',
        'In our sandbox, you can launch the container on port 3001 to resolve the collision: `docker run -d -p 3001:3000 --name api-v2 node-app-image`.'
      ],
      correctCommands: ['docker run -d -p 3001:3000 --name api-v2 node-app-image'],
      simulatedFailureOutput: 'docker: Error response from daemon: driver failed programming external connectivity on endpoint api-v2: Bind for 0.0.0.0:3000 failed: port is already in use.',
      simulatedSuccessOutput: 'Container api-v2 is live and healthy on mapped port 3001!'
    },
    verificationChecklist: ['Offending port identified or bypassed.', 'New API container responds on mapped port.']
  },
  '08-cheatsheets': {
    id: 'docker-08',
    title: '08-cheatsheets',
    description: 'Essential quick references for everyday container operations.',
    objectives: [
      'Master essential commands for instant diagnostics.',
      'Build a reference sheet for image management, volumes, and networks.'
    ],
    prerequisites: [],
    duration: 10,
    commands: [
      {
        command: 'docker system prune -a --volumes',
        description: 'Wipe all unused containers, networks, images, and volumes to free host storage.',
        expectedOutput: 'Deleted Containers\nDeleted Networks\nDeleted Volumes\nDeleted Images\nTotal reclaimed space: 14.82 GB'
      }
    ],
    explanation: 'An aggregate cheatsheet simplifies quick recalls. Memorize core commands to make CLI navigation intuitive and remove documentation overhead during interviews and incident response.',
    commonMistakes: ['Pruning system resources without verifying if staging volumes contain useful databases.'],
    cleanup: 'None needed.',
    exercises: [
      'Review container inspection formats (e.g., extracting IP address with docker inspect).'
    ],
    challenge: {
      title: 'Instant System Diagnostic',
      description: 'Retrieve the IP address of container "web-test" using docker inspect with go-template styling.',
      difficulty: 'Medium',
      initialState: 'inspect_ip_state',
      hints: [
        'Use `docker inspect -f "{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}" web-test`.'
      ],
      correctCommands: ['docker inspect -f "{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}" web-test'],
      simulatedFailureOutput: 'Template syntax errors or empty output.',
      simulatedSuccessOutput: '172.17.0.2'
    },
    verificationChecklist: ['Can fetch container metadata structures using go-template styling.']
  },
  '09-interview': {
    id: 'docker-09',
    title: '09-interview',
    description: 'Prepare for top systems architecture and container questions with interactive exercises.',
    objectives: [
      'Explain container security and kernel shared filesystems.',
      'Understand overlay2 driver dynamics.',
      'Explain container PID 1 signal forwarding.'
    ],
    prerequisites: [],
    duration: 20,
    commands: [],
    explanation: 'Senior interviews test internal mechanics. You must explain layer union mounts (using directory pools lowerdir, upperdir, merged, and workdir), signal forwarding behavior of PID 1 (why simple shell wraps block SIGTERM signals), and security best practices like read-only file systems.',
    commonMistakes: ['Giving shallow answers without detailing kernel namespaces or storage drivers.'],
    cleanup: 'None.',
    exercises: [
      'Answer mock questions about Docker orchestration and architecture.'
    ],
    challenge: {
      title: 'PID 1 Signal Termination',
      description: 'A node application container does not shut down immediately when you issue `docker stop` (takes 10 seconds and gets force killed with SIGKILL). Why? Set your CMD to run the node executable directly instead of using a shell wrap (e.g., `npm start` or `/bin/sh -c`).',
      difficulty: 'Expert',
      initialState: 'sigterm_ignored_state',
      hints: [
        'Shell wraps do not forward POSIX signals to child processes.',
        'Always use the exec form `CMD ["node", "server.js"]` instead of shell wraps.'
      ],
      correctCommands: ['CMD ["node", "server.js"]'],
      simulatedFailureOutput: 'Container ignored SIGTERM. Waiting 10s for SIGKILL forced crash.',
      simulatedSuccessOutput: 'SIGTERM received by node process. Server gracefully shut down in 0.04s.'
    },
    verificationChecklist: ['Application responds to SIGTERM and shuts down immediately.']
  },
  '10-final-project': {
    id: 'docker-10',
    title: '10-final-project',
    description: 'Containerize, connect, secure, and deploy a multi-container full-stack application.',
    objectives: [
      'Create a production-ready, highly secure web backend.',
      'Set up database structures with persistent configurations.',
      'Combine everything into a comprehensive verified sandbox.'
    ],
    prerequisites: ['All Docker chapters completed.'],
    duration: 45,
    commands: [],
    explanation: 'The Docker milestone brings together every concept. You will write highly cached, multi-stage Dockerfiles for an application, set up a custom bridge network, provision PostgreSQL with persistent named volumes, map ports securely, configure JSON-based log rotation, and secure container runtimes with custom user configurations.',
    commonMistakes: ['Exposing database ports directly to the host system when only the internal API needs to reach it.'],
    cleanup: 'docker system prune -af',
    exercises: [
      'Build a complete production workflow script to test and launch the full-stack container collection.'
    ],
    challenge: {
      title: 'Complete Production-Ready Setup',
      description: 'Bring the entire stack online! Link "app-server" to "prod-db" volume-backed database on "production-net" bridge network. Configure logs and limits. Run all setups in sequence.',
      difficulty: 'Production',
      initialState: 'unbooted_stack',
      hints: [
        'Create net: `docker network create production-net`',
        'Boot database with volume: `docker run -d --name prod-db --network production-net -v db_volume:/var/lib/postgresql/data postgres:alpine`',
        'Boot app-server connected to DB: `docker run -d --name app-server --network production-net -p 80:8000 api-production-image`'
      ],
      correctCommands: [
        'docker network create production-net',
        'docker run -d --name prod-db --network production-net -v db_volume:/var/lib/postgresql/data postgres:alpine',
        'docker run -d --name app-server --network production-net -p 80:8000 api-production-image'
      ],
      simulatedFailureOutput: 'Database not found or connection string refused. Container exited with code 1.',
      simulatedSuccessOutput: 'Stack fully operational! Database is persistent, API resolves queries, ports are mapped securely, and logs are rotatable!'
    },
    verificationChecklist: [
      'Stack operates securely and persistency is validated.',
      'Internal DB is completely isolated from host ports.'
    ]
  }
};
