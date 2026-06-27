import { useState, useEffect } from 'react';
import { Award, Timer, BookOpen, AlertCircle, Sparkles, CheckCircle, RefreshCw } from 'lucide-react';
import { Technology, InterviewScenario } from '../types';

interface InterviewPrepProps {
  technology: Technology;
}

export default function InterviewPrep({ technology }: InterviewPrepProps) {
  // Define standard interview scenarios for each technology
  const getScenariosForTech = (techId: string): InterviewScenario[] => {
    switch (techId) {
      case 'docker':
        return [
          {
            id: 'docker-int-1',
            title: 'System resource leakage',
            scenario: 'A microservice is running inside a Docker container. Over 3 days, host system memory pressure increases until the entire server crashes. Container logs do not indicate crash alerts.',
            question: 'How do you diagnose what is causing the crash and configure Docker to protect the host operating system from complete exhaustion?',
            expectedKeywords: ['docker stats', 'memory limit', '--memory', 'oom-killer', 'restart policy'],
            followUp: 'What are the risks of using restart=always in combination with an unconstrained memory leaking application?',
            timeLimit: 120
          },
          {
            id: 'docker-int-2',
            title: 'Unoptimized Image Pipeline caching',
            scenario: 'An automated CI/CD pipeline runs docker build on every git push. A 4-line change in index.js takes 8 minutes to build, download, compile, and push dependencies.',
            question: 'Detail the instructions structure you would implement inside the Dockerfile to optimize cache layers and speed up the builds.',
            expectedKeywords: ['multi-stage', 'package.json', 'cache', 'copy before npm install', 'lock file'],
            followUp: 'How do you verify layer sizes and trace builder cache invalidation events?',
            timeLimit: 150
          }
        ];
      case 'kubernetes':
        return [
          {
            id: 'k8s-int-1',
            title: 'Scenario 1: The Silent Pod Outage (503 Service Unavailable)',
            scenario: 'A multi-replica web deployment is reporting 100% READY states in kubectl. However, public visitors to the load balancer receive 502 Bad Gateway and 503 Service Unavailable errors.',
            question: 'Outline the sequential diagnostic commands you would execute on the cluster to locate and repair the broken networking bindings.',
            expectedKeywords: ['kubectl describe service', 'kubectl get endpoints', 'selector', 'labels match', 'targetPort'],
            followUp: 'What is the exact purpose of the endpoints controller in Kubernetes?',
            timeLimit: 180
          },
          {
            id: 'k8s-int-2',
            title: 'Scenario 2: Ingress 504 Gateway Timeout',
            scenario: 'During heavy traffic, users trying to access your app via Ingress get 504 Gateway Timeout. The frontend and backend pods are running without crashes.',
            question: 'Explain how you would isolate the bottleneck. Which commands and timeout configurations will you check?',
            expectedKeywords: ['kubectl logs', 'ingress-nginx', 'timeout', 'describe pod', 'connection', 'keep-alive'],
            followUp: 'How do proxy-read-timeout and proxy-send-timeout annotations in Ingress help mitigate Gateway Timeouts?',
            timeLimit: 180
          },
          {
            id: 'k8s-int-3',
            title: 'Scenario 3: Kubelet Architecture & Node "NotReady"',
            scenario: 'A production node hosting 40 critical microservice pods suddenly transitions to status "NotReady". The pods are stuck in Unknown status.',
            question: 'How do you troubleshoot the Kubelet on that node? What system commands will you run to check its integrity?',
            expectedKeywords: ['systemctl status kubelet', 'journalctl', 'describe node', 'certificates', 'disk pressure', 'ssh'],
            followUp: 'Describe the main components of a worker node and how Kubelet communicates with the Control Plane.',
            timeLimit: 180
          },
          {
            id: 'k8s-int-4',
            title: 'Scenario 4: ClusterIP vs NodePort vs LoadBalancer vs Ingress',
            scenario: 'A junior developer wants to expose a secure backend service to the internet and suggests assigning every backend pod a NodePort directly.',
            question: 'Critique this proposal. Contrast the four networking options and explain which architectural pattern you would recommend.',
            expectedKeywords: ['clusterip', 'nodeport', 'loadbalancer', 'ingress controller', 'security', 'isolation'],
            followUp: 'Why is using NodePorts directly in production considered a security risk?',
            timeLimit: 150
          },
          {
            id: 'k8s-int-5',
            title: 'Scenario 5: Graceful Shutdown & Zero-Downtime Rollouts',
            scenario: 'During rolling updates, clients report occasional connection dropouts and interrupted requests, even though the rolling update strategy is configured with maxSurge.',
            question: 'How do you design a zero-downtime container lifecycle? What manifests options and lifecycle hooks should be implemented?',
            expectedKeywords: ['prestop hook', 'terminationgraceperiodseconds', 'sigterm', 'connection draining', 'readiness probe'],
            followUp: 'What happens when a pod is marked for termination? Trace the parallel paths of endpoint removal and SIGTERM delivery.',
            timeLimit: 180
          },
          {
            id: 'k8s-int-6',
            title: 'Scenario 6: StatefulSet vs Deployment Architecture',
            scenario: 'You are tasked with migrating a cluster-replicated PostgreSQL database from a standard stateless Deployment to a StatefulSet.',
            question: 'Explain why standard Deployments are unsuitable for replicated state, and detail the characteristics of StatefulSets that solve these issues.',
            expectedKeywords: ['ordinal index', 'headless service', 'volumeclaimtemplate', 'stable network identity', 'ordered startup'],
            followUp: 'How does the headless service enable clients to target individual database replicas directly?',
            timeLimit: 180
          },
          {
            id: 'k8s-int-7',
            title: 'Scenario 7: Resource Limits & Noisy Neighbors (OOM & Throttling)',
            scenario: 'A newly deployed java pod consumes excessive CPU and memory on a shared node, causing nearby critical pods to get sluggish or crash.',
            question: 'Detail your strategy for resource management. How do you define requests vs limits, and what are the operational differences when exceeding CPU vs memory limits?',
            expectedKeywords: ['resource request', 'memory limit', 'oomkilled', 'cpu throttling', 'noisy neighbor', 'qos class'],
            followUp: 'What is the Guaranteed QoS class, and how does it protect pods from OOM-killer termination?',
            timeLimit: 180
          },
          {
            id: 'k8s-int-8',
            title: 'Scenario 8: Multi-tenant Namespace Isolation via NetworkPolicies',
            scenario: 'You are deploying a financial application inside namespace "finance". It must communicate with "auth" but must be fully blocked from receiving any traffic from other namespaces.',
            question: 'Describe how you would design this security boundary. How do you implement NetworkPolicies to restrict ingress and egress?',
            expectedKeywords: ['networkpolicy', 'podselector', 'namespaceSelector', 'ingress rule', 'default deny'],
            followUp: 'If no NetworkPolicy is defined in a namespace, what is the default traffic isolation behavior?',
            timeLimit: 180
          },
          {
            id: 'k8s-int-9',
            title: 'Scenario 9: Auditing and Restricting RBAC Permissions',
            scenario: 'A security audit reveals that a default service account in your namespace has broad administrative clusters access, violating the principle of least privilege.',
            question: 'How do you investigate which RoleBindings are responsible, and what is the step-by-step process to restrict the service account permissions?',
            expectedKeywords: ['role', 'rolebinding', 'clusterrole', 'serviceaccount', 'least privilege', 'auth can-i'],
            followUp: 'What is the difference between a RoleBinding and a ClusterRoleBinding?',
            timeLimit: 180
          },
          {
            id: 'k8s-int-10',
            title: 'Scenario 10: Troubleshooting HPA Unknown Metric Targets',
            scenario: 'You configured a Horizontal Pod Autoscaler for your workload, but running "kubectl get hpa" shows "<unknown> / 80%" in the target CPU column.',
            question: 'Diagnose why the HPA metrics are unresolved. What prerequisites must be met, and what components should be investigated?',
            expectedKeywords: ['metrics server', 'resources requests cpu', 'kubectl top', 'describe hpa', 'apiservice'],
            followUp: 'Can HPA autoscale workloads based on custom application-specific metrics like requests-per-second? How?',
            timeLimit: 180
          }
        ];
      default:
        return [
          {
            id: 'generic-int-1',
            title: 'Production Incident Response',
            scenario: 'A state database or file storage locks up in production. Users cannot write or read files, and services report lock concurrency collisions.',
            question: 'Detail your diagnostic procedure to trace system locks, locate offending processes, and restore operational health.',
            expectedKeywords: ['lsof', 'netstat', 'ps', 'kill', 'logs', 'verify'],
            followUp: 'How do you ensure state configurations are idempotent and robust across reboots?',
            timeLimit: 120
          }
        ];
    }
  };

  const scenarios = getScenariosForTech(technology.id);
  const [activeIdx, setActiveIdx] = useState(0);
  const [studentAnswer, setStudentAnswer] = useState('');
  const [timeLeft, setTimeLeft] = useState(scenarios[activeIdx]?.timeLimit || 120);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [feedback, setFeedback] = useState<{ score: number; review: string; matches: string[] } | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const activeScenario = scenarios[activeIdx] || scenarios[0];

  useEffect(() => {
    // Reset timer when scenario index shifts
    setTimeLeft(activeScenario?.timeLimit || 120);
    setIsSubmitted(false);
    setFeedback(null);
    setStudentAnswer('');
  }, [activeIdx, technology]);

  useEffect(() => {
    if (timeLeft <= 0 || isSubmitted) return;
    const interval = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft, isSubmitted]);

  const evaluateAnswer = async () => {
    setIsSubmitted(true);
    setIsAiLoading(true);

    // First do local keyword evaluation
    const matched: string[] = [];
    const answerLower = studentAnswer.toLowerCase();
    activeScenario.expectedKeywords.forEach(kw => {
      if (answerLower.includes(kw.toLowerCase())) {
        matched.push(kw);
      }
    });

    const keywordScore = Math.min(100, Math.round((matched.length / activeScenario.expectedKeywords.length) * 100));

    // Advanced safety, sequence, and root-cause analysis rules
    const hasForceDelete = answerLower.includes('force') || answerLower.includes('grace-period=0') || answerLower.includes('grace-period 0') || answerLower.includes('delete pod') && answerLower.includes('0');
    const hasPriorDiagnosis = answerLower.includes('logs') || answerLower.includes('describe') || answerLower.includes('get') || answerLower.includes('status') || answerLower.includes('top');
    const hasRootCauseWord = answerLower.includes('selector') || answerLower.includes('port') || answerLower.includes('timeout') || answerLower.includes('probe') || answerLower.includes('limit') || answerLower.includes('kubelet') || answerLower.includes('metrics') || answerLower.includes('privilege');

    // Call server Gemini API for a highly personalized systems architecture code evaluation!
    try {
      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            {
              role: 'user',
              content: `Evaluate this student's response to an engineering interview question.
Technology: ${technology.name}
Scenario: ${activeScenario.scenario}
Question: ${activeScenario.question}
Student's Answer: "${studentAnswer}"
Suggested Keywords: ${activeScenario.expectedKeywords.join(', ')}

Please provide a score from 0 to 100, and a concise 3-sentence expert technical review focusing on:
1. What they got right (e.g. sequence of actions, commands used).
2. What critical systems architecture concept, command, or safety guard they missed.
3. A follow-up recommendation or warning if they did something dangerous.
Strictly format your response as:
SCORE: <number>
REVIEW: <review text>`
            }
          ]
        })
      });

      if (response.ok) {
        const data = await response.json();
        const text = data.reply || '';
        const scoreMatch = text.match(/SCORE:\s*(\d+)/i);
        const reviewMatch = text.match(/REVIEW:\s*([\s\S]+)/i);

        let aiScore = scoreMatch ? parseInt(scoreMatch[1], 10) : keywordScore;
        let aiReview = reviewMatch ? reviewMatch[1].trim() : "Review compile issue. Local score calculated based on systems keywords matches.";

        // Apply safety & diagnostics correction to AI output for realism!
        if (hasForceDelete && !hasPriorDiagnosis) {
          aiScore = Math.max(0, aiScore - 15);
          aiReview = `[🚨 WARNING] Отличная диагностическая цепочка, но вы применили небезопасный force delete (--force --grace-period=0) без предварительного анализа подов через describe/logs. ${aiReview}`;
        } else if (hasForceDelete) {
          aiScore = Math.max(0, aiScore - 5);
          aiReview = `[⚠️ NOTE] Обратите внимание: вы использовали force delete. В продакшене это может привести к повреждению данных или сплит-брейну StatefulSet. ${aiReview}`;
        }

        setFeedback({
          score: aiScore,
          review: aiReview,
          matches: matched
        });
      } else {
        throw new Error('Server evaluation failed');
      }
    } catch (err) {
      // Fallback robust offline scoring
      let computedScore = keywordScore;
      let reviewStr = '';

      if (hasPriorDiagnosis) {
        computedScore = Math.min(100, computedScore + 10);
        reviewStr += 'Прекрасный подход! Вы начали диагностику с правильных шагов: просмотр логов и описание ресурсов (logs/describe). ';
      } else {
        computedScore = Math.max(0, computedScore - 10);
        reviewStr += 'Обратите внимание: перед применением исправлений всегда выполняйте диагностические команды (logs, describe, get) для изоляции проблемы. ';
      }

      if (hasRootCauseWord) {
        computedScore = Math.min(100, computedScore + 10);
        reviewStr += 'Вы правильно определили технический root-cause инцидента. ';
      } else {
        computedScore = Math.max(0, computedScore - 5);
        reviewStr += 'Рекомендуется глубже раскрыть техническую первопричину сбоя в вашем ответе. ';
      }

      if (hasForceDelete) {
        computedScore = Math.max(0, computedScore - 15);
        reviewStr += '⚠️ [КРИТИЧЕСКИЙ РИСК] Вы применили небезопасный force delete без предварительной проверки подов! Это нарушает регламент безопасной эксплуатации.';
      } else {
        reviewStr += 'Решение отвечает критериям безопасности и стабильности кластера.';
      }

      setFeedback({
        score: computedScore,
        review: `[Оценка вычислена локально] ${reviewStr} Вы успешно применили ключевые понятия: ${matched.join(', ') || 'нет'}.`,
        matches: matched
      });
    } finally {
      setIsAiLoading(false);
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="flex flex-col h-full bg-[#1E293B] border border-slate-800/80 rounded overflow-hidden shadow-2xl text-slate-100">
      {/* Title Header */}
      <div className="p-6 border-b border-slate-800 bg-[#1E293B]/60 flex items-center justify-between shrink-0">
        <div>
          <div className="text-xs text-blue-400 font-mono font-bold uppercase tracking-widest">Systems Architecture Drill</div>
          <h2 className="text-lg font-bold text-white mt-1 uppercase tracking-wide">{technology.name} Interview Session</h2>
        </div>
        <div className="flex items-center space-x-2 px-3 py-1.5 bg-slate-800 border border-slate-750 rounded text-xs font-mono text-slate-300">
          <Timer className="w-4 h-4 text-slate-400" />
          <span>Timer: {formatTime(timeLeft)}</span>
        </div>
      </div>

      {/* Main Grid split */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 overflow-hidden">
        {/* Left pane: Scenario description */}
        <div className="p-6 border-r border-slate-800/60 flex flex-col justify-between overflow-y-auto space-y-6">
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 bg-blue-950/40 border border-blue-500/20 text-[10px] text-blue-400 rounded font-mono uppercase font-bold tracking-wider">
                Scenario {activeIdx + 1} of {scenarios.length}
              </span>
              <span className="text-[10px] text-slate-500 font-mono">ID: {activeScenario?.id}</span>
            </div>

            <h3 className="text-base font-bold text-white mt-2 leading-snug uppercase tracking-wide">{activeScenario?.title}</h3>
            <div className="p-4 bg-[#0F172A] border border-slate-800 rounded space-y-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase font-mono tracking-widest block">Production Incident Log:</span>
              <p className="text-xs text-slate-300 leading-relaxed italic">
                "{activeScenario?.scenario}"
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-bold text-blue-400 uppercase font-mono tracking-widest block">Lead Engineer Question:</span>
              <p className="text-xs font-semibold text-slate-200 leading-relaxed">
                {activeScenario?.question}
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-800/60">
            <div className="text-[10px] font-bold text-slate-500 uppercase font-mono tracking-widest">Evaluation Benchmarks:</div>
            <div className="flex flex-wrap gap-2">
              {activeScenario?.expectedKeywords.map((kw, idx) => {
                const isMatched = feedback?.matches.includes(kw);
                return (
                  <span
                    key={idx}
                    className={`text-[10px] font-mono px-2 py-1 rounded border transition-colors ${
                      isMatched
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                        : 'bg-slate-950 border-slate-800 text-slate-500'
                    }`}
                  >
                    {kw}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right pane: Answer and Feedback */}
        <div className="p-6 flex flex-col justify-between overflow-y-auto space-y-4 bg-slate-950/10">
          {!isSubmitted ? (
            <div className="flex-1 flex flex-col space-y-4 justify-between">
              <div className="flex-1 flex flex-col space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase font-mono tracking-widest">Formulate Your System Response:</label>
                <textarea
                  value={studentAnswer}
                  onChange={(e) => setStudentAnswer(e.target.value)}
                  disabled={timeLeft <= 0}
                  placeholder="Detail the precise commands, diagnostics suite, files to check, or changes you would make. Manually type out your logical thought process..."
                  className="flex-1 min-h-[250px] p-4 bg-[#0F172A] border border-slate-800 rounded outline-none text-slate-100 font-mono text-xs placeholder-slate-700 focus:border-blue-500 transition-colors resize-none leading-relaxed"
                />
              </div>
              <button
                onClick={evaluateAnswer}
                disabled={!studentAnswer.trim()}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold uppercase tracking-widest text-xs transition-colors shadow-lg hover:shadow-blue-600/15 disabled:opacity-40"
              >
                Submit Response For Grading
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between space-y-6">
              <div className="space-y-6">
                <h4 className="text-xs font-bold text-slate-400 uppercase font-mono tracking-widest">Bootcamp Evaluation Report</h4>

                {isAiLoading ? (
                  <div className="text-center py-12 space-y-4 font-mono text-slate-400">
                    <RefreshCw className="w-8 h-8 mx-auto text-blue-500 animate-spin" />
                    <p className="text-xs">Technical Mentor is auditing your response files...</p>
                  </div>
                ) : (
                  feedback && (
                    <div className="space-y-4 animate-fade-in">
                      {/* Score circle */}
                      <div className="flex items-center space-x-4 p-4 bg-slate-900 border border-slate-800 rounded">
                        <div className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-black font-mono border-4 ${
                          feedback.score >= 80
                            ? 'border-emerald-500/35 text-emerald-400 bg-emerald-950/20'
                            : feedback.score >= 50
                            ? 'border-yellow-500/35 text-yellow-400 bg-yellow-950/20'
                            : 'border-red-500/35 text-red-400 bg-red-950/20'
                        }`}>
                          {feedback.score}%
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase font-mono tracking-widest">Audited Rating</span>
                          <h4 className="text-xs font-bold text-white mt-0.5 uppercase tracking-wide">
                            {feedback.score >= 80 ? 'Exceptional Systems Architect' : feedback.score >= 50 ? 'Stably Competent Engineer' : 'Requires Deliberate Practice'}
                          </h4>
                        </div>
                      </div>

                      {/* Detailed Review comment */}
                      <div className="p-4 bg-blue-950/10 border border-blue-900/40 rounded space-y-2">
                        <div className="flex items-center space-x-1 text-[10px] font-bold text-blue-400 uppercase font-mono tracking-widest">
                          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                          <span>AI Mentor Diagnostics:</span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed font-sans">
                          {feedback.review}
                        </p>
                      </div>

                      {/* Follow-up exploration */}
                      <div className="p-4 bg-slate-900 border border-slate-800 rounded">
                        <span className="text-[10px] font-bold text-slate-500 uppercase font-mono tracking-widest block">Follow-up Interview Question:</span>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed font-semibold">
                          {activeScenario?.followUp}
                        </p>
                      </div>
                    </div>
                  )
                )}
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setIsSubmitted(false);
                    setStudentAnswer('');
                    setFeedback(null);
                    setTimeLeft(activeScenario?.timeLimit || 120);
                  }}
                  className="flex-1 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-slate-200 rounded text-xs font-bold uppercase tracking-widest border border-slate-700 transition-colors"
                >
                  Retry Drill
                </button>
                {activeIdx < scenarios.length - 1 && (
                  <button
                    onClick={() => setActiveIdx(prev => prev + 1)}
                    className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold uppercase tracking-widest transition-colors shadow"
                  >
                    Next Scenario
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
