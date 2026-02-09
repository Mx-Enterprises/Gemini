
import React, { useState, useEffect, useRef } from 'react';
import { Play, Terminal as TermIcon, Bug, List, RefreshCw, CheckCircle2, AlertCircle, X, Maximize2 } from 'lucide-react';
import { TerminalTask } from '../types';

const Terminal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'terminal' | 'debug' | 'tasks'>('terminal');
  const [history, setHistory] = useState<string[]>(['Welcome to Gemini Studio Kernel v3.1.0', 'Kernel authenticated. Adaptive sync online.']);
  const [debugLogs, setDebugLogs] = useState<string[]>([
    '[SYSTEM] Boot sequence initiated...',
    '[CORE] Initializing Gemini Pro model adapter...',
    '[DEBUG] Syncing file system watchers...',
    '[INFO] Workspace indexed: 4 files found.'
  ]);
  const [input, setInput] = useState('');
  const [tasks, setTasks] = useState<TerminalTask[]>([
    { id: '1', name: 'Neural Build', command: 'npm run build:neural', status: 'idle' },
    { id: '2', name: 'Standard Lint', command: 'eslint .', status: 'idle' }
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [history, tasks, debugLogs]);

  const runCommand = (cmd: string) => {
    const cleanCmd = cmd.trim().toLowerCase();
    const newHistory = [...history, `gemini-studio@pro:~$ ${cmd}`];

    if (cleanCmd === 'ls') {
      newHistory.push('main.tsx  utils.ts  components/  types.ts  metadata.json');
    } else if (cleanCmd === 'help') {
      newHistory.push('Available commands: ls, help, clear, date, version, npm run build, debug --trace');
    } else if (cleanCmd === 'clear') {
      setHistory([]);
      return;
    } else if (cleanCmd === 'date') {
      newHistory.push(new Date().toString());
    } else if (cleanCmd === 'version') {
      newHistory.push('Gemini Studio Code v3.1.4 (LTS)');
    } else if (cleanCmd.startsWith('npm run build')) {
      newHistory.push('Starting production build...');
      executeTask('1');
    } else if (cleanCmd === 'debug --trace') {
      setActiveTab('debug');
      setDebugLogs(prev => [...prev, '[TRACE] stack trace capture requested...', '[TRACE] @/App.tsx:42', '[TRACE] @/components/Editor.tsx:112']);
    } else if (cleanCmd) {
      newHistory.push(`Command not found: ${cmd}`);
    }

    setHistory(newHistory);
  };

  const executeTask = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status: 'running', progress: 0 } : t));
    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      setTasks(prev => prev.map(t => t.id === id ? { ...t, progress } : t));
      if (progress >= 100) {
        clearInterval(interval);
        setTasks(prev => prev.map(t => t.id === id ? { ...t, status: 'success', progress: 100 } : t));
        setHistory(h => [...h, `[Task] ${id === '1' ? 'Neural Build' : 'Lint'} completed successfully.`]);
        setDebugLogs(d => [...d, `[BUILD] Finished bundling for production.`]);
      }
    }, 400);
  };

  return (
    <div className="h-full bg-[#1e1e1e] border-t border-[#333] flex flex-col shadow-2xl relative">
      <div className="flex bg-[#1e1e1e] px-4 py-1.5 gap-4 text-[11px] font-bold border-b border-[#333] items-center">
        <button onClick={() => setActiveTab('terminal')} className={`py-1.5 flex items-center gap-1.5 tracking-wider transition-all border-b-2 ${activeTab === 'terminal' ? 'text-white border-blue-500' : 'text-[#858585] border-transparent hover:text-white'}`}>
          <TermIcon size={12} /> TERMINAL
        </button>
        <button onClick={() => setActiveTab('debug')} className={`py-1.5 flex items-center gap-1.5 tracking-wider transition-all border-b-2 ${activeTab === 'debug' ? 'text-white border-purple-500' : 'text-[#858585] border-transparent hover:text-white'}`}>
          <Bug size={12} /> DEBUG CONSOLE
        </button>
        <button onClick={() => setActiveTab('tasks')} className={`py-1.5 flex items-center gap-1.5 tracking-wider transition-all border-b-2 ${activeTab === 'tasks' ? 'text-white border-pink-500' : 'text-[#858585] border-transparent hover:text-white'}`}>
          <List size={12} /> TASKS
        </button>
        <div className="flex-grow" />
        <div className="flex items-center gap-2">
          <button className="text-[#858585] hover:text-white"><Maximize2 size={12} /></button>
          <button onClick={onClose} className="text-[#858585] hover:text-white"><X size={14} /></button>
        </div>
      </div>

      <div ref={scrollRef} className="flex-grow p-4 font-mono text-xs overflow-y-auto bg-black/20 custom-scrollbar leading-relaxed">
        {activeTab === 'terminal' && (
          <>
            {history.map((line, i) => (
              <div key={i} className={line.startsWith('gemini-studio') ? 'text-white' : line.includes('Error') ? 'text-red-400' : 'text-[#858585]'}>
                {line}
              </div>
            ))}
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[#00c800]">gemini-studio@pro:~$</span>
              <input
                autoFocus
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (runCommand(input), setInput(''))}
                className="bg-transparent border-none outline-none text-white flex-grow"
              />
            </div>
          </>
        )}

        {activeTab === 'debug' && (
          <div className="space-y-1">
            {debugLogs.map((log, i) => (
              <div key={i} className={`text-[11px] ${
                log.includes('[ERROR]') ? 'text-red-400' :
                log.includes('[TRACE]') ? 'text-purple-400' :
                log.includes('[INFO]') ? 'text-blue-400' :
                'text-[#858585]'
              }`}>
                {log}
              </div>
            ))}
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="space-y-4">
            {tasks.map(task => (
              <div key={task.id} className="bg-[#252526] p-3 rounded border border-[#333] flex items-center justify-between group">
                <div className="flex items-center gap-3">
                  {task.status === 'running' ? <RefreshCw size={14} className="text-blue-400 animate-spin" /> : 
                   task.status === 'success' ? <CheckCircle2 size={14} className="text-green-500" /> :
                   <List size={14} className="text-[#858585]" />}
                  <div>
                    <div className="text-xs font-bold text-white uppercase">{task.name}</div>
                    <div className="text-[10px] text-[#858585]">{task.command}</div>
                  </div>
                </div>
                {task.status === 'running' && (
                  <div className="w-32 h-1.5 bg-[#3c3c3c] rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: `${task.progress}%` }} />
                  </div>
                )}
                <button 
                  onClick={() => executeTask(task.id)}
                  disabled={task.status === 'running'}
                  className="bg-[#3c3c3c] hover:bg-[#4c4c4c] p-1.5 rounded disabled:opacity-50 text-white"
                >
                  <Play size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Terminal;
