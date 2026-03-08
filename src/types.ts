export type EditorKeymap = 'vscode' | 'intellij';

export type SidebarTab = 'explorer' | 'search' | 'memory' | 'git' | 'problems' | 'transcription' | 'ai' | 'web' | 'voice' | 'image' | 'army' | 'root_army' | 'business' | 'knowledge_nexus' | 'boardroom' | 'blueprint' | 'marketing' | 'war_room' | 'orchestration' | 'auditor' | 'lsp_inspector' | 'dashboard' | 'generator' | 'settings';

export interface FileSystemItem {
  id: string;
  name: string;
  type: 'file' | 'folder';
  parentId: string | null;
  content?: string;
  language?: string;
  gitStatus?: 'modified' | 'untracked' | 'added';
}

export interface File {
  id: string;
  name: string;
  content: string;
  language: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}

export type ChatPersona = 'root' | 'engineer' | 'sales' | 'hacker' | 'architect' | 'hr' | 'secretary' | 'legal' | 'tax';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'warning' | 'error' | 'ai' | 'info';
  action?: () => void;
  actionLabel?: string;
}

export interface RemoteCursor {
  id: string;
  name: string;
  color: string;
  fileId: string;
  line: number;
  ch: number;
}

export interface VoiceCommand {
  type: string;
  action: string;
  target?: string;
  payload?: unknown;
}

export type EditorCommand = 
  | { type: 'insert_snippet', snippet: string }
  | { type: 'format' }
  | null;

export interface AIStudio {
  hasSelectedApiKey: () => Promise<boolean>;
  openSelectKey: () => Promise<void>;
}

declare global {
  interface Window {
    aistudio?: AIStudio;
  }
}
