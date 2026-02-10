
import React, { useState, useEffect, useRef } from 'react';
import { Play, Terminal as TermIcon, Bug, List, RefreshCw, CheckCircle2, AlertCircle, X, Maximize2, Plus, Columns, Trash2, ChevronDown, Eraser } from 'lucide-react';
import { loggerService } from '../services/loggerService';
import { TerminalTask, TerminalInstance, Log } from '../types';

const Terminal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'terminal' | 'debug' | 'tasks'>('terminal');
  const [logs, setLogs] = useState<Log[]>([]);
  const [terminals, setTerminals] = useState<TerminalInstance[]>([
    { id: 'term-1', name: 'node', history: ['Welcome to Gemini Studio Kernel v3.1.0'], input: '' }
  ]);
  const [activeTerminalIdx, setActiveTerminalIdx] = useState(0);
  const [tasks, setTasks] = useState<TerminalTask[]>([
    { id: '1', name: 'Neural Build', command: 'npm run build:neural', status: 'idle' }
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const activeTerm = terminals[activeTerminalIdx];

  useEffect(() => {
    setLogs(loggerService.getLogs());
    const unsub = loggerService.subscribe(setLogs);
    return unsub;
  }, []);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [terminals, tasks, logs, activeTab]);

  const runCommand = (cmd: string, termId: string) => {
    const cleanCmd = cmd.trim().toLowerCase();
    setTerminals(prev => prev.map(t => {
      if (t.id !== termId) return t;
      const newHistory = [...t.history, `gemini-studio@pro:~$ ${cmd}`];
      
      if (cleanCmd === 'ls') newHistory.push('main.tsx  utils.ts  types.ts');
      else if (cleanCmd === 'help') newHistory.push('Commands: ls, help, clear, date, version');
      else if (cleanCmd === 'clear') return { ...t, history: [], input: '' };
      else if (cleanCmd) newHistory.push(`Command not found: ${cmd}`);

      return { ...t, history: newHistory, input: '' };
    }));
  };

  const getLogColor = (level: Log['level']) => {
    switch(level) {
      case 'error': return 'text-red-400';
      case 'warn': return 'text-yellow-400';
      case 'trace': return 'text-purple-400';
      default: return 'text-blue-400';
    }
  };

  return (
    <div className="h-full bg-[#1e1e1e] border-t border-[#333] flex flex-col shadow-2xl relative select-text">
      <div className="flex bg-[#1e1e1e] px-4 h-9 border-b border-[#333] items-center">
        <div className="flex gap-4 h-full">
          {(['terminal', 'debug', 'tasks'] as const).map(tab => (
            <button 
              key={tab}
              onClick={() => setActiveTab(tab)} 
              className={`h-full flex items-center gap-1.5 px-1 text-[11px] font-bold tracking-wider transition-all border-b-2 ${activeTab === tab ? 'text-white border-blue-500' : 'text-[#858585] border-transparent hover:text-white'}`}
            >
              {tab === 'terminal' ? <TermIcon size={12} /> : tab === 'debug' ? <Bug size={12} /> : <List size={12} />}
              {tab.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="flex-grow" />
        <div className="flex items-center gap-3">
          {activeTab === 'debug' && (
            <button onClick={() => loggerService.clear()} className="p-1 text-[#858585] hover:text-white" title="Clear Logs">
              <Eraser size={14} />
            </button>
          )}
          <button onClick={onClose} className="text-[#858585] hover:text-white"><X size={16} /></button>
        </div>
      </div>

      <div className="flex-grow overflow-hidden flex flex-col relative" ref={scrollRef}>
        {activeTab === 'terminal' && (
          <div className="flex-grow p-4 font-mono text-[12px] leading-relaxed bg-black/10 overflow-y-auto">
            {activeTerm.history.map((line, i) => (
              <div key={i} className="text-[#858585] mb-0.5">{line}</div>
            ))}
            <div className="flex items-start gap-2 mt-1">
              <span className="text-[#00c800] flex-shrink-0">gemini-studio@pro:~$</span>
              <input
                autoFocus
                value={activeTerm.input}
                onChange={(e) => setTerminals(prev => prev.map(t => t.id === activeTerm.id ? { ...t, input: e.target.value } : t))}
                onKeyDown={(e) => e.key === 'Enter' && runCommand(activeTerm.input, activeTerm.id)}
                className="bg-transparent border-none outline-none text-white flex-grow font-mono"
              />
            </div>
          </div>
        )}

        {activeTab === 'debug' && (
          <div className="flex-grow p-4 font-mono text-[11px] overflow-y-auto bg-black/10 space-y-1">
            {logs.length === 0 ? (
              <div className="h-full flex items-center justify-center text-[#444] uppercase tracking-widest">Awaiting Neural Pulse...</div>
            ) : logs.map(log => (
              <div key={log.id} className="flex gap-3 border-b border-white/5 py-1">
                <span className="text-[#555] opacity-50 shrink-0">{new Date(log.timestamp).toLocaleTimeString([], { hour12: false })}</span>
                <span className={`font-bold shrink-0 uppercase w-16 ${getLogColor(log.level)}`}>[{log.level}]</span>
                <span className="text-[#888] shrink-0">[{log.source}]</span>
                <span className="text-[#ccc] break-all">{log.message}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Terminal;
