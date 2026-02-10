
export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  type?: 'text' | 'image' | 'code';
  model?: string;
  groundingUrls?: { title: string; uri: string }[];
  imageUrl?: string;
  isStreaming?: boolean;
  thought?: string;
  persona?: ChatPersona;
  isSummary?: boolean;
}

export interface Log {
  id: string;
  level: 'info' | 'warn' | 'error' | 'trace';
  source: string;
  message: string;
  timestamp: number;
}

export interface FileSystemItem {
  id: string;
  name: string;
  type: 'file' | 'folder';
  parentId: string | null;
  content?: string;
  language?: string;
}

export interface File {
  id: string;
  name: string;
  content: string;
  language: string;
}

export interface SearchMatch {
  fileId: string;
  fileName: string;
  line: number;
  text: string;
  index: number;
  length: number;
}

export interface RemoteCursor {
  id: string;
  name: string;
  color: string;
  fileId: string;
  line: number;
  ch: number;
}

export interface TerminalTask {
  id: string;
  name: string;
  command: string;
  status: 'idle' | 'running' | 'success' | 'error';
  progress?: number;
}

export interface TerminalInstance {
  id: string;
  name: string;
  history: string[];
  input: string;
  isSplit?: boolean;
}

export interface MemoryFragment {
  id: string;
  category: 'preference' | 'architecture' | 'standard' | 'goal' | 'chat_summary';
  content: string;
  timestamp: number;
  weight: 'low' | 'medium' | 'high';
}

export type ChatPersona = 'engineer' | 'architect' | 'hacker' | 'root' | 'designer' | 'tester' | 'devops' | 'product' | 'ato' | 'secretary' | 'app_dev';

export type SidebarTab = 'explorer' | 'search' | 'ai' | 'voice' | 'image' | 'memory' | 'git' | 'distribution' | 'settings' | 'transcription';
