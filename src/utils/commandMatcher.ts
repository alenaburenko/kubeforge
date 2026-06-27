/**
 * Smart Command Matcher & Bash Normalizer for Kubernetes and DevOps CLI
 */

export interface MatchResult {
  equivalent: boolean;
  feedback?: string;
}

/**
 * Parses a command string into normalized verbs (resource actions) and key-value/boolean flags.
 */
function parseAndNormalizeCommand(cmdStr: string) {
  const tokens = cmdStr.trim().split(/\s+/);
  const verbs: string[] = [];
  const flags: Record<string, string | boolean> = {};

  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i];
    if (!token) {
      i++;
      continue;
    }

    if (token.startsWith('-')) {
      // It's a flag
      if (token.includes('=')) {
        const firstEqualsIndex = token.indexOf('=');
        const rawKey = token.substring(0, firstEqualsIndex);
        const rawVal = token.substring(firstEqualsIndex + 1);
        const normKey = normalizeFlagKey(rawKey);
        flags[normKey] = rawVal;
      } else {
        const normKey = normalizeFlagKey(token);
        // Look ahead for value if it's not a known boolean flag
        const nextToken = tokens[i + 1];
        if (nextToken && !nextToken.startsWith('-')) {
          flags[normKey] = nextToken;
          i++; // consume value token
        } else {
          flags[normKey] = true;
        }
      }
    } else {
      // It's a command verb/resource
      const normVerb = normalizeResourceSynonyms(token);
      verbs.push(normVerb);
    }
    i++;
  }

  return { verbs, flags };
}

function normalizeFlagKey(flag: string): string {
  if (flag === '-n' || flag === '--namespace') return 'namespace';
  if (flag === '-f' || flag === '--filename') return 'filename';
  if (flag === '-o' || flag === '--output') return 'output';
  if (flag === '-p' || flag === '--patch') return 'patch';
  return flag.replace(/^--?/, '');
}

function normalizeResourceSynonyms(verb: string): string {
  const v = verb.toLowerCase();
  if (v === 'pods' || v === 'pod') return 'pod';
  if (v === 'services' || v === 'service' || v === 'svc') return 'service';
  if (v === 'deployments' || v === 'deployment' || v === 'deploy') return 'deployment';
  if (v === 'namespaces' || v === 'namespace' || v === 'ns') return 'namespace';
  if (v === 'secrets' || v === 'secret') return 'secret';
  if (v === 'configmaps' || v === 'configmap' || v === 'cm') return 'configmap';
  if (v === 'nodes' || v === 'node' || v === 'no') return 'node';
  if (v === 'horizontalpodautoscalers' || v === 'horizontalpodautoscaler' || v === 'hpa') return 'hpa';
  return verb;
}

/**
 * Compares input and target commands. Returns equivalence and specific coach feedback if they mismatch.
 */
export function isCommandEquivalent(inputCommand: string, targetCommand: string): MatchResult {
  const inputNorm = parseAndNormalizeCommand(inputCommand);
  const targetNorm = parseAndNormalizeCommand(targetCommand);

  // Exact match shortcut
  if (inputCommand.trim() === targetCommand.trim()) {
    return { equivalent: true };
  }

  // 1. Compare core base verbs/resources (e.g. ['kubectl', 'get', 'pod'])
  if (inputNorm.verbs.length !== targetNorm.verbs.length) {
    return {
      equivalent: false,
      feedback: `Command structure mismatch. Expected ${targetNorm.verbs.join(' ')}, but typed ${inputNorm.verbs.join(' ')}.`
    };
  }

  for (let i = 0; i < targetNorm.verbs.length; i++) {
    if (inputNorm.verbs[i] !== targetNorm.verbs[i]) {
      // Point out synonym/verb level typo
      return {
        equivalent: false,
        feedback: `Incorrect command action or resource. Expected '${targetNorm.verbs[i]}' but got '${inputNorm.verbs[i]}'.`
      };
    }
  }

  // 2. Check for missing or mismatching flags
  for (const [targetFlag, targetVal] of Object.entries(targetNorm.flags)) {
    if (!(targetFlag in inputNorm.flags)) {
      // Generate a friendly hint for the missing flag
      const displayFlag = targetFlag.length === 1 ? `-${targetFlag}` : `--${targetFlag}`;
      return {
        equivalent: false,
        feedback: `Missing required flag: '${displayFlag}' ${targetVal === true ? '' : `with value '${targetVal}'`}.`
      };
    }

    const inputVal = inputNorm.flags[targetFlag];
    if (String(inputVal).toLowerCase() !== String(targetVal).toLowerCase()) {
      const displayFlag = targetFlag.length === 1 ? `-${targetFlag}` : `--${targetFlag}`;
      return {
        equivalent: false,
        feedback: `Flag value mismatch for '${displayFlag}'. Expected '${targetVal}' but got '${inputVal}'.`
      };
    }
  }

  // 3. Warn about extra/unsupported flags in the simulation
  for (const inputFlag of Object.keys(inputNorm.flags)) {
    if (!(inputFlag in targetNorm.flags)) {
      const displayFlag = inputFlag.length === 1 ? `-${inputFlag}` : `--${inputFlag}`;
      return {
        equivalent: false,
        feedback: `Unrecognized or extra flag for this scenario: '${displayFlag}'. Keep command simple to match objectives.`
      };
    }
  }

  return { equivalent: true };
}
