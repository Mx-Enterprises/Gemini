import { FileSystemItem } from '../types';

type Diagnostic = {
  range: {
    start: { line: number; character: number };
    end: { line: number; character: number };
  };
  message: string;
  severity: number; // 1: Error, 2: Warning, 3: Info, 4: Hint
  source?: string;
};

export type LspMessageLog = {
  id: string;
  timestamp: number;
  direction: 'in' | 'out';
  message: any;
};

class LspService {
  private ws: WebSocket | null = null;
  private messageId = 1;
  private pendingRequests = new Map<number, { resolve: (val: any) => void; reject: (err: any) => void }>();
  private diagnosticsListeners = new Set<(fileId: string, diagnostics: Diagnostic[]) => void>();
  private fileDiagnostics = new Map<string, Diagnostic[]>();
  
  private messageLogs: LspMessageLog[] = [];
  private logListeners = new Set<(logs: LspMessageLog[]) => void>();
  private statusListeners = new Set<(status: 'connected' | 'disconnected' | 'connecting') => void>();
  private _status: 'connected' | 'disconnected' | 'connecting' = 'disconnected';

  get status() { return this._status; }

  private setStatus(status: 'connected' | 'disconnected' | 'connecting') {
    this._status = status;
    this.statusListeners.forEach(l => l(status));
  }

  onStatusChange(listener: (status: 'connected' | 'disconnected' | 'connecting') => void) {
    this.statusListeners.add(listener);
    listener(this._status);
    return () => this.statusListeners.delete(listener);
  }

  connect() {
    if (this.ws) return;
    this.setStatus('connecting');
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    this.ws = new WebSocket(`${protocol}//${window.location.host}/lsp`);

    this.ws.onopen = () => {
      console.log('LSP connected');
      this.setStatus('connected');
      this.sendRequest('initialize', {}).then(() => {
        console.log('LSP initialized');
      });
    };

    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      this.logMessage('in', msg);
      
      if (msg.id && this.pendingRequests.has(msg.id)) {
        const { resolve, reject } = this.pendingRequests.get(msg.id)!;
        this.pendingRequests.delete(msg.id);
        if (msg.error) reject(msg.error);
        else resolve(msg.result);
      } else if (msg.method === 'textDocument/publishDiagnostics') {
        const { uri, diagnostics } = msg.params;
        const fileId = uri.replace('file:///', '');
        this.fileDiagnostics.set(fileId, diagnostics);
        this.diagnosticsListeners.forEach(l => l(fileId, diagnostics));
      }
    };

    this.ws.onclose = () => {
      console.log('LSP disconnected');
      this.ws = null;
      this.setStatus('disconnected');
      setTimeout(() => this.connect(), 5000);
    };
  }

  private logMessage(direction: 'in' | 'out', message: any) {
    const log: LspMessageLog = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      direction,
      message
    };
    this.messageLogs = [...this.messageLogs, log].slice(-100); // Keep last 100
    this.logListeners.forEach(l => l(this.messageLogs));
  }

  onLogUpdate(listener: (logs: LspMessageLog[]) => void) {
    this.logListeners.add(listener);
    listener(this.messageLogs);
    return () => this.logListeners.delete(listener);
  }

  onDiagnostics(listener: (fileId: string, diagnostics: Diagnostic[]) => void) {
    this.diagnosticsListeners.add(listener);
    return () => this.diagnosticsListeners.delete(listener);
  }

  getDiagnostics(fileId: string) {
    return this.fileDiagnostics.get(fileId) || [];
  }

  private sendRequest(method: string, params: any): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        return reject(new Error('LSP not connected'));
      }
      const id = this.messageId++;
      this.pendingRequests.set(id, { resolve, reject });
      const msg = { jsonrpc: '2.0', id, method, params };
      this.logMessage('out', msg);
      this.ws.send(JSON.stringify(msg));
    });
  }

  private sendNotification(method: string, params: any) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const msg = { jsonrpc: '2.0', method, params };
    this.logMessage('out', msg);
    this.ws.send(JSON.stringify(msg));
  }

  didOpen(fileId: string, text: string) {
    this.sendNotification('textDocument/didOpen', {
      textDocument: { uri: `file:///${fileId}`, text }
    });
  }

  didChange(fileId: string, text: string) {
    this.sendNotification('textDocument/didChange', {
      textDocument: { uri: `file:///${fileId}` },
      contentChanges: [{ text }]
    });
  }

  async getCompletions(fileId: string, line: number, character: number) {
    return this.sendRequest('textDocument/completion', {
      textDocument: { uri: `file:///${fileId}` },
      position: { line, character }
    });
  }

  async getHover(fileId: string, line: number, character: number) {
    return this.sendRequest('textDocument/hover', {
      textDocument: { uri: `file:///${fileId}` },
      position: { line, character }
    });
  }

  async getDefinition(fileId: string, line: number, character: number) {
    return this.sendRequest('textDocument/definition', {
      textDocument: { uri: `file:///${fileId}` },
      position: { line, character }
    });
  }

  clearLogs() {
    this.messageLogs = [];
    this.logListeners.forEach(l => l(this.messageLogs));
  }
}

export const lspService = new LspService();
