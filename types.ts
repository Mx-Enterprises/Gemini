
export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  type?: 'text' | 'image' | 'code';
  timestamp?: number;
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
  level: 'info' | 'warn' | 'error' | 'trace' | 'security';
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
  gitStatus?: 'modified' | 'added' | 'deleted' | 'untracked';
  isStaged?: boolean;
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

export interface AIConfig {
  temperature?: number;
  topK?: number;
  topP?: number;
}

export type ChatPersona = 'engineer' | 'architect' | 'hacker' | 'root' | 'designer' | 'tester' | 'devops' | 'product' | 'cfo' | 'secretary' | 'app_dev' | 'legal' | 'sales' | 'hr';

export type SidebarTab = 'explorer' | 'search' | 'web' | 'ai' | 'voice' | 'image' | 'memory' | 'git' | 'distribution' | 'settings' | 'transcription' | 'army' | 'root_army' | 'business' | 'boardroom' | 'blueprint' | 'marketing' | 'war_room' | 'auditor' | 'problems' | 'orchestrator' | 'lsp_inspector';

export interface OrchestrationTask {
  id: string;
  title: string;
  description: string;
  assignedPersona: ChatPersona;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  result?: string;
  dependencies: string[]; // IDs of tasks that must be completed first
}

export interface TaskOrchestration {
  id: string;
  originalRequest: string;
  tasks: OrchestrationTask[];
  status: 'planning' | 'executing' | 'completed' | 'failed';
  finalResult?: string;
  timestamp: number;
}

export interface ArmyStep {
  id: string;
  agent: ChatPersona;
  status: 'pending' | 'working' | 'completed' | 'failed';
  message: string;
  output?: string;
  fileName?: string;
}

// Business & Marketing Interfaces
export interface Invoice {
  id: string;
  clientName: string;
  clientEmail?: string;
  amount: number;
  status: 'draft' | 'sending' | 'sent' | 'paid' | 'overdue';
  date: string;
  items: { desc: string; cost: number }[];
}

export interface BillableItem {
  id: string;
  description: string;
  clientName: string;
  clientEmail: string;
  amount: number;
  date: string;
}

export interface MarketingAsset {
  id: string;
  type: 'video' | 'image' | 'copy';
  url: string;
  prompt: string;
  timestamp: number;
}

export interface Lead {
  id: string;
  name: string;
  company: string;
  status: 'new' | 'contacted' | 'proposal' | 'closed';
  potentialValue: number;
  notes: string;
}

export interface Task {
  id: string;
  title: string;
  persona: ChatPersona;
  status: 'backlog' | 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high' | 'critical';
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'ai';
  timestamp: number;
  actionLabel?: string;
  action?: () => void;
}

export interface IntelItem {
  id: string;
  source: string;
  headline: string;
  summary: string;
  url: string;
  timestamp: number;
  impact: 'low' | 'medium' | 'high';
}
