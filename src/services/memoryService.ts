import { Message } from '../types';

interface MemoryItem {
  category: string;
  content: string;
  weight: string;
  timestamp?: number;
}

export interface WorkspaceSettings {
  defaultProjectPath: string;
  languageServers: string;
  themePreference: 'dark' | 'light' | 'system';
}

class MemoryService {
  private storageKey = 'gemini_studio_chat_history';
  private memoryKey = 'gemini_studio_memory';
  private settingsKey = 'gemini_studio_settings';

  getChatHistory(): Message[] {
    const saved = localStorage.getItem(this.storageKey);
    return saved ? JSON.parse(saved) : [];
  }

  saveChatHistory(messages: Message[]) {
    localStorage.setItem(this.storageKey, JSON.stringify(messages));
  }

  saveMemory(memory: MemoryItem) {
    const memories = this.getMemories();
    memories.push({ ...memory, timestamp: Date.now() });
    localStorage.setItem(this.memoryKey, JSON.stringify(memories));
  }

  getMemories(): MemoryItem[] {
    const saved = localStorage.getItem(this.memoryKey);
    return saved ? JSON.parse(saved) : [];
  }

  getWorkspaceSettings(): WorkspaceSettings {
    const saved = localStorage.getItem(this.settingsKey);
    return saved ? JSON.parse(saved) : {
      defaultProjectPath: '/workspace',
      languageServers: 'typescript-language-server',
      themePreference: 'dark'
    };
  }

  saveWorkspaceSettings(settings: WorkspaceSettings) {
    localStorage.setItem(this.settingsKey, JSON.stringify(settings));
  }

  clearSessionContext() {
    localStorage.removeItem(this.storageKey);
    localStorage.removeItem(this.memoryKey);
  }
}

export const memoryService = new MemoryService();
