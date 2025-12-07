import { RepoInfo, FileNode } from '../types';

const GITHUB_API_BASE = 'https://api.github.com';

/**
 * Parses a GitHub URL to extract owner and repo name.
 * Supports standard URLs: https://github.com/owner/repo
 */
export const parseRepoUrl = (url: string): RepoInfo | null => {
  try {
    const urlObj = new URL(url);
    if (urlObj.hostname !== 'github.com') return null;
    
    const parts = urlObj.pathname.split('/').filter(Boolean);
    if (parts.length < 2) return null;

    return {
      owner: parts[0],
      name: parts[1],
      branch: 'main', // Default to main, can be detected later ideally
    };
  } catch (e) {
    return null;
  }
};

/**
 * Fetches the git tree recursively.
 */
export const fetchRepoTree = async (repo: RepoInfo, token?: string): Promise<FileNode[]> => {
  const headers: HeadersInit = {
    'Accept': 'application/vnd.github.v3+json',
  };
  if (token) {
    headers['Authorization'] = `token ${token}`;
  }

  // First get default branch if not sure, but for now assume main/master
  // We try 'main' first, if fails try 'master'
  let branch = 'main';
  let response = await fetch(`${GITHUB_API_BASE}/repos/${repo.owner}/${repo.name}/git/trees/${branch}?recursive=1`, { headers });
  
  if (!response.ok) {
    branch = 'master';
    response = await fetch(`${GITHUB_API_BASE}/repos/${repo.owner}/${repo.name}/git/trees/${branch}?recursive=1`, { headers });
  }

  if (!response.ok) {
     if (response.status === 403 || response.status === 429) {
        throw new Error("GitHub API rate limit exceeded. Please provide a GitHub Token.");
     }
     throw new Error("Failed to fetch repository tree. Check URL or privacy settings.");
  }

  const data = await response.json();
  if (data.truncated) {
    console.warn("Repo tree is truncated. Analysis might be incomplete.");
  }

  return data.tree.map((item: any) => ({
    path: item.path,
    type: item.type,
    url: item.url, // This is the API url for the blob
  }));
};

/**
 * Fetches content of specific files.
 */
export const fetchFileContents = async (files: FileNode[], token?: string): Promise<Record<string, string>> => {
  const headers: HeadersInit = {
    'Accept': 'application/vnd.github.v3.raw', // Request raw content
  };
  if (token) {
    headers['Authorization'] = `token ${token}`;
  }

  const results: Record<string, string> = {};

  // Limit concurrent fetching
  const limit = 10; 
  for (let i = 0; i < files.length; i += limit) {
    const chunk = files.slice(i, i + limit);
    const promises = chunk.map(async (file) => {
      try {
        // We use the git blob URL but with raw accept header to avoid base64 decoding issues manually if possible,
        // otherwise fetching the 'url' provided in tree returns json with base64.
        // Let's use the blob url from the tree item.
        const res = await fetch(file.url, { headers });
        if (res.ok) {
           // If we use the blob API url, it returns JSON with 'content' (base64)
           // If we use 'Accept: application/vnd.github.v3.raw', it returns raw.
           const text = await res.text();
           results[file.path] = text;
        }
      } catch (e) {
        console.error(`Failed to fetch ${file.path}`, e);
      }
    });
    await Promise.all(promises);
  }

  return results;
};

/**
 * Selects the most important files for architectural analysis to stay within context limits.
 */
export const selectKeyFiles = (files: FileNode[]): FileNode[] => {
  const PRIORITY_FILES = [
    'README.md',
    'package.json',
    'requirements.txt',
    'go.mod',
    'Cargo.toml',
    'pom.xml',
    'docker-compose.yml',
    'Dockerfile',
    'tsconfig.json',
    'vite.config.ts',
    'next.config.js',
    'webpack.config.js',
    '.env.example',
    'src/index.ts',
    'src/main.ts',
    'src/App.tsx',
    'src/app.module.ts',
    'main.py',
    'app.py',
    'manage.py',
  ];

  const EXTENSIONS_TO_AVOID = ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.lock', '.pdf', '.zip', '.exe', '.json', '.map'];

  // 1. Always include priority files if they exist
  const keyFiles = files.filter(f => PRIORITY_FILES.includes(f.path));

  // 2. Add source files
  const sourceFiles = files.filter(f => 
    !PRIORITY_FILES.includes(f.path) &&
    f.type === 'blob' &&
    !EXTENSIONS_TO_AVOID.some(ext => f.path.endsWith(ext)) &&
    (
      f.path.startsWith('src/') || 
      f.path.startsWith('lib/') || 
      f.path.startsWith('app/') ||
      f.path.startsWith('components/') ||
      !f.path.includes('/') // Root files
    )
  );

  // Take top 100 source files to ensure we capture components and modules
  // We prioritize:
  // 1. Files in root or strict src/ depth
  // 2. Shortest paths
  const topSourceFiles = sourceFiles
    .sort((a, b) => a.path.length - b.path.length)
    .slice(0, 100);

  return [...keyFiles, ...topSourceFiles];
};