
import { Log } from '../types';

const MAX_LOGS = 100;
let logs: Log[] = [];
const listeners = new Set<(logs: Log[]) => void>();

export const loggerService = {
  log(level: Log['level'], source: string, message: string) {
    const newLog: Log = {
      id: Math.random().toString(36).substr(2, 9),
      level,
      source,
      message,
      timestamp: Date.now()
    };
    logs = [newLog, ...logs].slice(0, MAX_LOGS);
    listeners.forEach(l => l(logs));
  },

  info(source: string, message: string) { this.log('info', source, message); },
  warn(source: string, message: string) { this.log('warn', source, message); },
  error(source: string, message: string) { this.log('error', source, message); },
  trace(source: string, message: string) { this.log('trace', source, message); },
  security(source: string, message: string) { this.log('security', source, message); },

  getLogs() { return logs; },

  subscribe(callback: (logs: Log[]) => void) {
    listeners.add(callback);
    return () => {
      listeners.delete(callback);
    };
  },

  clear() {
    logs = [];
    listeners.forEach(l => l(logs));
  }
};
