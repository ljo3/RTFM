export interface RepoInfo {
  owner: string;
  name: string;
  branch: string;
}

export interface FileNode {
  path: string;
  type: 'blob' | 'tree';
  url: string;
}

export interface AnalysisResult {
  markdown: string;
  html: string;
}

export enum AnalysisStatus {
  IDLE = 'IDLE',
  FETCHING_TREE = 'FETCHING_TREE',
  FETCHING_CONTENTS = 'FETCHING_CONTENTS',
  ANALYZING = 'ANALYZING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
}

export interface AnalysisStep {
  id: AnalysisStatus;
  label: string;
}

export const STEPS: AnalysisStep[] = [
  { id: AnalysisStatus.FETCHING_TREE, label: 'Scanning repository structure...' },
  { id: AnalysisStatus.FETCHING_CONTENTS, label: 'Reading key files...' },
  { id: AnalysisStatus.ANALYZING, label: 'Generating architectural analysis...' },
  { id: AnalysisStatus.COMPLETED, label: 'Documentation ready' },
];