/* eslint-disable @typescript-eslint/no-explicit-any */
type Listener = (...args: any[]) => void;

class SimpleEventEmitter {
  private listeners: Record<string, Listener[]> = {};

  on(event: string, listener: Listener) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(listener);
  }

  off(event: string, listener: Listener) {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event].filter(l => l !== listener);
  }

  emit(event: string, ...args: any[]) {
    if (!this.listeners[event]) return;
    this.listeners[event].forEach(listener => listener(...args));
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export interface Diagnostic {
  fileId: string;
  message: string;
  severity: 'error' | 'warning' | 'info';
  line: number;
  column: number;
}

export interface LspMessage {
  id: string;
  timestamp: number;
  type: 'request' | 'response' | 'notification';
  method?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload: any;
}

class LspService extends SimpleEventEmitter {
  private diagnostics: Record<string, Diagnostic[]> = {};
  private messages: LspMessage[] = [];

  constructor() {
    super();
  }

  public initialize() {
    console.log('LSP Service Initialized');
    this.logMessage({
      type: 'request',
      method: 'initialize',
      payload: { processId: 1234, rootUri: null, capabilities: {} }
    });
    
    setTimeout(() => {
      this.logMessage({
        type: 'response',
        payload: { capabilities: { textDocumentSync: 1, hoverProvider: true } }
      });
      this.updateDiagnostics('root_src', [
        { fileId: 'root_src', message: 'Unused variable "x"', severity: 'warning', line: 10, column: 5 }
      ]);
    }, 2000);
  }

  public logMessage(msg: Omit<LspMessage, 'id' | 'timestamp'>) {
    const message: LspMessage = {
      ...msg,
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now()
    };
    this.messages.push(message);
    // Keep only last 100 messages
    if (this.messages.length > 100) {
      this.messages.shift();
    }
    this.emit('message', message);
  }

  public getMessages(): LspMessage[] {
    return this.messages;
  }

  public updateDiagnostics(fileId: string, diagnostics: Diagnostic[]) {
    this.diagnostics[fileId] = diagnostics;
    this.emit('diagnostics', this.diagnostics);
  }

  public getDiagnostics(fileId: string): Diagnostic[] {
    return this.diagnostics[fileId] || [];
  }

  public getAllDiagnostics(): Record<string, Diagnostic[]> {
    return this.diagnostics;
  }

  public validateCode(fileId: string, content: string) {
    this.logMessage({
      type: 'notification',
      method: 'textDocument/didChange',
      payload: { textDocument: { uri: fileId, version: 1 }, contentChanges: [{ text: content }] }
    });

    // Simulate validation
    const diagnostics: Diagnostic[] = [];
    if (content.includes('console.log')) {
      diagnostics.push({
        fileId,
        message: 'Avoid using console.log in production',
        severity: 'warning',
        line: 1,
        column: 1
      });
    }
    if (content.includes('TODO')) {
      diagnostics.push({
        fileId,
        message: 'Pending TODO item',
        severity: 'info',
        line: 1,
        column: 1
      });
    }
    this.updateDiagnostics(fileId, diagnostics);
    
    setTimeout(() => {
      this.logMessage({
        type: 'notification',
        method: 'textDocument/publishDiagnostics',
        payload: { uri: fileId, diagnostics }
      });
    }, 500);
  }
}

export const lspService = new LspService();
