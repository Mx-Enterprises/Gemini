
import React, { useState, useEffect, useRef } from 'react';
import { Terminal as TermIcon, Bug, List, X, Eraser, ShieldAlert } from 'lucide-react';
import { loggerService } from '../services/loggerService';
import { TerminalTask, TerminalInstance, Log, FileSystemItem } from '../types';

interface TerminalProps {
  onClose: () => void;
  files: FileSystemItem[];
  onCreateFile: (name: string, content: string) => void;
  onDeleteItem: (id: string) => void;
  onCreateFolder: (name: string) => void;
}

const Terminal: React.FC<TerminalProps> = ({ onClose, files, onCreateFile, onDeleteItem, onCreateFolder }) => {
  const [activeTab, setActiveTab] = useState<'terminal' | 'debug' | 'tasks'>('terminal');
  const [logs, setLogs] = useState<Log[]>([]);
  const [terminals, setTerminals] = useState<TerminalInstance[]>([
    { id: 'term-1', name: 'root', history: ['Welcome to Gemini Studio Kernel v3.1.0', 'Type "help" for commands.'], input: '' }
  ]);
  const [activeTerminalIdx, setActiveTerminalIdx] = useState(0);
  const activeTerm = terminals[activeTerminalIdx];
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLogs(loggerService.getLogs());
    const unsub = loggerService.subscribe(setLogs);
    return unsub;
  }, []);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [terminals, logs, activeTab]);

  const handleCommand = (cmdStr: string, termId: string) => {
    const raw = cmdStr.trim();
    const parts = raw.split(' ');
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    const updateHistory = (lines: string[]) => {
      setTerminals(prev => prev.map(t => t.id === termId ? { 
        ...t, 
        history: [...t.history, `root@gemini:~$ ${raw}`, ...lines], 
        input: '' 
      } : t));
    };

    // Firewall for unsafe commands
    if (['sudo', 'chmod', 'chown', 'wget', 'curl'].includes(cmd)) {
        updateHistory([
            `[SECURITY BLOCK] Command "${cmd}" flagged by Neural Firewall.`,
            `Reason: Unauthorized escalation privilege or external network request.`
        ]);
        loggerService.security('Terminal', `Blocked dangerous command: ${cmd}`);
        return;
    }

    switch (cmd) {
        case 'help':
            updateHistory([
                'Available Commands:',
                '  ls           List files in current directory',
                '  cat [file]   Read file content',
                '  touch [name] Create a new file',
                '  mkdir [name] Create a new folder',
                '  rm [name]    Delete a file/folder',
                '  clear        Clear terminal history',
                '  whoami       Display active user',
                '  date         Display system time'
            ]);
            break;
        case 'clear':
            setTerminals(prev => prev.map(t => t.id === termId ? { ...t, history: [], input: '' } : t));
            break;
        case 'ls':
            // Simple flat list for this virtual FS simulation
            const fileList = files.map(f => `${f.type === 'folder' ? '\x1b[34m' + f.name + '/' : f.name}`).join('  ');
            updateHistory([fileList || '(empty)']);
            break;
        case 'whoami':
            updateHistory(['root (omega-level access)']);
            break;
        case 'date':
            updateHistory([new Date().toString()]);
            break;
        case 'touch':
            if (!args[0]) updateHistory(['Usage: touch [filename]']);
            else {
                onCreateFile(args[0], '');
                updateHistory([`Created file: ${args[0]}`]);
            }
            break;
        case 'mkdir':
            if (!args[0]) updateHistory(['Usage: mkdir [foldername]']);
            else {
                onCreateFolder(args[0]);
                updateHistory([`Created directory: ${args[0]}`]);
            }
            break;
        case 'rm':
            if (!args[0]) updateHistory(['Usage: rm [name]']);
            else {
                const target = files.find(f => f.name === args[0]);
                if (target) {
                    onDeleteItem(target.id);
                    updateHistory([`Deleted: ${args[0]}`]);
                } else {
                    updateHistory([`rm: cannot remove '${args[0]}': No such file or directory`]);
                }
            }
            break;
        case 'cat':
             if (!args[0]) updateHistory(['Usage: cat [filename]']);
             else {
                 const target = files.find(f => f.name === args[0] && f.type === 'file');
                 if (target) {
                     updateHistory([target.content || '']);
                 } else {
                     updateHistory([`cat: ${args[0]}: No such file`]);
                 }
             }
             break;
        default:
            if (raw) updateHistory([`bash: ${cmd}: command not found`]);
            else updateHistory([]);
    }
  };

  const getLogColor = (level: Log['level']) => {
    switch(level) {
      case 'error': return 'text-red-400';
      case 'warn': return 'text-yellow-400';
      case 'trace': return 'text-purple-400';
      case 'security': return 'text-rose-500 font-bold';
      default: return 'text-blue-400';
    }
  };

  return (
    <div className="h-full bg-gray-100 dark:bg-[#1e1e1e] border-t border-gray-200 dark:border-[#333] flex flex-col shadow-2xl relative select-text">
      <div className="flex bg-gray-100 dark:bg-[#1e1e1e] px-4 h-9 border-b border-gray-200 dark:border-[#333] items-center">
        <div className="flex gap-4 h-full">
          {(['terminal', 'debug', 'tasks'] as const).map(tab => (
            <button 
              key={tab}
              onClick={() => setActiveTab(tab)} 
              className={`h-full flex items-center gap-1.5 px-1 text-[11px] font-bold tracking-wider transition-all border-b-2 ${activeTab === tab ? 'text-gray-800 dark:text-white border-blue-500' : 'text-gray-500 dark:text-[#858585] border-transparent hover:text-gray-800 dark:hover:text-white'}`}
            >
              {tab === 'terminal' ? <TermIcon size={12} /> : tab === 'debug' ? <Bug size={12} /> : <List size={12} />}
              {tab.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="flex-grow" />
        <div className="flex items-center gap-3">
          {activeTab === 'debug' && (
            <button onClick={() => loggerService.clear()} className="p-1 text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white" title="Clear Logs">
              <Eraser size={14} />
            </button>
          )}
          <button onClick={onClose} className="text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white"><X size={16} /></button>
        </div>
      </div>

      <div className="flex-grow overflow-hidden flex flex-col relative" ref={scrollRef}>
        {activeTab === 'terminal' && (
          <div className="flex-grow p-4 font-mono text-[12px] leading-relaxed bg-white dark:bg-black/10 overflow-y-auto" onClick={() => document.getElementById('term-input')?.focus()}>
            {activeTerm.history.map((line, i) => (
              <div key={i} className={`mb-0.5 whitespace-pre-wrap ${line.includes('[SECURITY BLOCK]') ? 'text-rose-500 font-bold' : 'text-gray-600 dark:text-[#a0a0a0]'}`}>{line}</div>
            ))}
            <div className="flex items-start gap-2 mt-1">
              <span className="text-[#00c800] flex-shrink-0 font-bold">root@gemini:~$</span>
              <input
                id="term-input"
                autoFocus
                autoComplete="off"
                value={activeTerm.input}
                onChange={(e) => setTerminals(prev => prev.map(t => t.id === activeTerm.id ? { ...t, input: e.target.value } : t))}
                onKeyDown={(e) => e.key === 'Enter' && handleCommand(activeTerm.input, activeTerm.id)}
                className="bg-transparent border-none outline-none text-gray-800 dark:text-white flex-grow font-mono caret-black dark:caret-white"
              />
            </div>
          </div>
        )}

        {activeTab === 'debug' && (
          <div className="flex-grow p-4 font-mono text-[11px] overflow-y-auto bg-white dark:bg-black/10 space-y-1">
            {logs.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-400 dark:text-[#444] uppercase tracking-widest">Awaiting Neural Pulse...</div>
            ) : logs.map(log => (
              <div key={log.id} className="flex gap-3 border-b border-gray-200 dark:border-white/5 py-1">
                <span className="text-gray-400 dark:text-[#555] opacity-50 shrink-0">{new Date(log.timestamp).toLocaleTimeString([], { hour12: false })}</span>
                <span className={`font-bold shrink-0 uppercase w-16 ${getLogColor(log.level)}`}>[{log.level}]</span>
                <span className="text-gray-500 dark:text-[#888] shrink-0">[{log.source}]</span>
                <span className="text-gray-700 dark:text-[#ccc] break-all flex items-center gap-2">
                    {log.level === 'security' && <ShieldAlert size={10} />}
                    {log.message}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Terminal;
