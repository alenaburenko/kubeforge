export interface LessonStep {
  id: string;
  title: string;
  description: string;
  objectives: string[];
  prerequisites: string[];
  duration: number; // in minutes
  commands: {
    command: string;
    description: string;
    expectedOutput: string;
    simulatedOutputState?: any; // state updates when run
  }[];
  explanation: string;
  commonMistakes: string[];
  cleanup: string;
  exercises: string[];
  challenge: {
    title: string;
    description: string;
    difficulty: 'Easy' | 'Medium' | 'Hard' | 'Expert' | 'Production';
    initialState: string;
    hints: string[];
    correctCommands: string[];
    simulatedFailureOutput: string;
    simulatedSuccessOutput: string;
  };
  verificationChecklist: string[];
}

export interface Technology {
  id: string; // 'docker' | 'kubernetes' | 'helm' | 'terraform' | 'git' | 'linux' | 'graphql'
  name: string;
  icon: string;
  description: string;
  lessons: {
    [key: string]: LessonStep; // e.g. '00-introduction', '05-debugging'
  };
  resetScript: string;
  cleanupScript: string;
  verifyScript: string;
  seedScript: string;
}

export interface TerminalLine {
  type: 'input' | 'output' | 'error' | 'system' | 'success';
  text: string;
}

export interface SandboxFile {
  name: string;
  path: string;
  content?: string;
  type: 'file' | 'dir';
  children?: SandboxFile[];
}

export interface InterviewScenario {
  id: string;
  title: string;
  scenario: string;
  question: string;
  expectedKeywords: string[];
  followUp: string;
  timeLimit: number; // in seconds
}
