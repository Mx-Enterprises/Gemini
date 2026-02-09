
import React, { useState, useEffect, useRef } from 'react';
import { Play, Terminal as TermIcon, Bug, List, RefreshCw, CheckCircle2, AlertCircle, X, Maximize2, Plus, Columns, Trash2, ChevronDown } from 'lucide-react';
import { TerminalTask, TerminalInstance } from '../types';

const Terminal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'terminal' | 'debug' | 'tasks'>('terminal');
  
  // Terminal Instances State
  const [terminals, setTerminals] = useState<TerminalInstance[]>([
    { 
      id: 'term-1', 
      name: 'node', 
      history: ['Welcome to Gemini Studio Kernel v3.1.0', 'Kernel authenticated. Adaptive sync online.'],
      input: ''
    }
  ]);
  const [activeTerminalIdx, setActiveTerminalIdx] = useState(0);

  const [debugLogs, setDebugLogs] = useState<string[]>([
    '[SYSTEM] Boot sequence initiated...',
    '[CORE] Initializing Gemini Pro model adapter...',
    '[DEBUG] Syncing file system watchers...',
    '[INFO] Workspace indexed: 4 files found.'
  ]);

  const [tasks, setTasks] = useState<TerminalTask[]>([
    { id: '1', name: 'Neural Build', command: 'npm run build:neural', status: 'idle' },
    { id: '2', name: 'Standard Lint', command: 'eslint .', status: 'idle' }
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const activeTerm = terminals[activeTerminalIdx];

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [terminals, tasks, debugLogs, activeTab, activeTerminalIdx]);

  const runCommand = (cmd: string, termId: string) => {
    const cleanCmd = cmd.trim().toLowerCase();
    
    setTerminals(prev => prev.map(t => {
      if (t.id !== termId) return t;
      
      const newHistory = [...t.history, `gemini-studio@pro:~$ ${cmd}`];
      
      if (cleanCmd === 'ls') {
        newHistory.push('main.tsx  utils.ts  components/  types.ts  metadata.json');
      } else if (cleanCmd === 'help') {
        newHistory.push('Available commands: ls, help, clear, date, version, npm run build, debug --trace, split, exit');
      } else if (cleanCmd === 'clear') {
        return { ...t, history: [], input: '' };
      } else if (cleanCmd === 'date') {
        newHistory.push(new Date().toString());
      } else if (cleanCmd === 'version') {
        newHistory.push('Gemini Studio Code v3.1.4 (LTS)');
      } else if (cleanCmd.startsWith('npm run build')) {
        newHistory.push('Starting production build...');
        executeTask('1');
      } else if (cleanCmd === 'debug --trace') {
        setActiveTab('debug');
        setDebugLogs(d => [...d, '[TRACE] stack trace capture requested...', '[TRACE] @/App.tsx:42', '[TRACE] @/components/Editor.tsx:112']);
      } else if (cleanCmd === 'split') {
        setTimeout(() => toggleSplit(t.id), 0);
        newHistory.push('Window split horizontally.');
      } else if (cleanCmd === 'exit') {
        setTimeout(() => removeTerminal(t.id), 0);
        return t;
      } else if (cleanCmd) {
        newHistory.push(`Command not found: ${cmd}`);
      }

      return { ...t, history: newHistory, input: '' };
    }));
  };

  const addTerminal = () => {
    const newId = `term-${Date.now()}`;
    setTerminals(prev => [...prev, { 
      id: newId, 
      name: 'bash', 
      history: [`Terminal session ${prev.length + 1} started.`],
      input: ''
    }]);
    setActiveTerminalIdx(terminals.length);
  };

  const removeTerminal = (id: string) => {
    if (terminals.length === 1) return;
    const newTerminals = terminals.filter(t => t.id !== id);
    setTerminals(newTerminals);
    setActiveTerminalIdx(Math.max(0, activeTerminalIdx - 1));
  };

  const toggleSplit = (id: string) => {
    setTerminals(prev => prev.map(t => t.id === id ? { ...t, isSplit: !t.isSplit } : t));
  };

  const updateInput = (val: string, id: string) => {
    setTerminals(prev => prev.map(t => t.id === id ? { ...t, input: val } : t));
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
        setDebugLogs(d => [...d, `[BUILD] Finished bundling for production.`]);
      }
    }, 400);
  };

  const renderTerminalContent = (term: TerminalInstance, isSplitPart: boolean = false) => (
    <div className={`flex flex-col h-full font-mono text-[12px] leading-relaxed p-4 bg-black/10 overflow-y-auto custom-scrollbar ${isSplitPart ? 'border-l border-[#333]' : ''}`}>
      {term.history.map((line, i) => (
        <div key={i} className={`whitespace-pre-wrap mb-0.5 ${
          line.startsWith('gemini-studio') ? 'text-white font-bold' : 
          line.includes('Error') ? 'text-red-400' : 
          line.includes('successfully') ? 'text-emerald-400' :
          'text-[#858585]'
        }`}>
          {line}
        </div>
      ))}
      <div className="flex items-start gap-2 mt-1">
        <span className="text-[#00c800] flex-shrink-0">gemini-studio@pro:~$</span>
        <textarea
          autoFocus={!isSplitPart}
          rows={1}
          value={term.input}
          onChange={(e) => updateInput(e.target.value, term.id)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              runCommand(term.input, term.id);
            }
          }}
          className="bg-transparent border-none outline-none text-white flex-grow resize-none overflow-hidden"
          style={{ height: 'auto' }}
          onInput={(e) => {
            const target = e.target as HTMLTextAreaElement;
            target.style.height = 'inherit';
            target.style.height = `${target.scrollHeight}px`;
          }}
        />
      </div>
    </div>
  );

  return (
    <div className="h-full bg-[#1e1e1e] border-t border-[#333] flex flex-col shadow-2xl relative select-text">
      {/* Main Tabs Container */}
      <div className="flex bg-[#1e1e1e] px-4 h-9 border-b border-[#333] items-center">
        <div className="flex gap-4 h-full">
          <button onClick={() => setActiveTab('terminal')} className={`h-full flex items-center gap-1.5 px-1 text-[11px] font-bold tracking-wider transition-all border-b-2 ${activeTab === 'terminal' ? 'text-white border-blue-500' : 'text-[#858585] border-transparent hover:text-white'}`}>
            <TermIcon size={12} /> TERMINAL
          </button>
          <button onClick={() => setActiveTab('debug')} className={`h-full flex items-center gap-1.5 px-1 text-[11px] font-bold tracking-wider transition-all border-b-2 ${activeTab === 'debug' ? 'text-white border-purple-500' : 'text-[#858585] border-transparent hover:text-white'}`}>
            <Bug size={12} /> DEBUG CONSOLE
          </button>
          <button onClick={() => setActiveTab('tasks')} className={`h-full flex items-center gap-1.5 px-1 text-[11px] font-bold tracking-wider transition-all border-b-2 ${activeTab === 'tasks' ? 'text-white border-pink-500' : 'text-[#858585] border-transparent hover:text-white'}`}>
            <List size={12} /> TASKS
          </button>
        </div>
        
        <div className="flex-grow" />

        {/* Action Icons */}
        <div className="flex items-center gap-3 pr-2">
          {activeTab === 'terminal' && (
            <>
              <button onClick={addTerminal} className="p-1 text-[#858585] hover:text-white hover:bg-[#333] rounded transition-colors" title="New Terminal (Ctrl+Shift+`)">
                <Plus size={16} />
              </button>
              <button onClick={() => toggleSplit(activeTerm.id)} className={`p-1 rounded transition-colors ${activeTerm.isSplit ? 'text-blue-400 bg-blue-500/10' : 'text-[#858585] hover:text-white hover:bg-[#333]'}`} title="Split Terminal (Ctrl+\)">
                <Columns size={16} />
              </button>
              <button onClick={() => removeTerminal(activeTerm.id)} className="p-1 text-[#858585] hover:text-white hover:bg-[#333] rounded transition-colors" title="Kill Terminal">
                <Trash2 size={16} />
              </button>
            </>
          )}
          <div className="w-px h-4 bg-[#333] mx-1" />
          <button className="text-[#858585] hover:text-white" title="Maximize Panel Size"><Maximize2 size={14} /></button>
          <button onClick={onClose} className="text-[#858585] hover:text-white" title="Close Panel"><X size={16} /></button>
        </div>
      </div>

      {/* Viewport Area */}
      <div className="flex-grow flex flex-col overflow-hidden relative">
        {activeTab === 'terminal' && (
          <>
            {/* Terminal Switcher Bar (Sub-tabs) */}
            <div className="flex bg-[#252526] h-8 border-b border-[#1a1a1a] items-center px-2 gap-1 overflow-x-auto no-scrollbar">
              {terminals.map((term, idx) => (
                <button
                  key={term.id}
                  onClick={() => setActiveTerminalIdx(idx)}
                  className={`flex items-center gap-2 px-3 py-1 rounded-sm text-[10px] font-medium transition-all min-w-[100px] group ${
                    activeTerminalIdx === idx 
                      ? 'bg-[#1e1e1e] text-white' 
                      : 'text-[#858585] hover:bg-[#2d2d2d] hover:text-[#cccccc]'
                  }`}
                >
                  <TermIcon size={10} className={activeTerminalIdx === idx ? 'text-blue-400' : ''} />
                  <span className="truncate flex-grow text-left">{idx + 1}: {term.name}</span>
                  {terminals.length > 1 && (
                    <X 
                      size={10} 
                      className="opacity-0 group-hover:opacity-100 hover:text-red-400" 
                      onClick={(e) => { e.stopPropagation(); removeTerminal(term.id); }}
                    />
                  )}
                </button>
              ))}
              <button onClick={addTerminal} className="p-1.5 text-[#858585] hover:text-white">
                <Plus size={12} />
              </button>
            </div>

            {/* Actual Terminal Display */}
            <div className="flex-grow flex overflow-hidden">
              <div className="flex-grow h-full">
                {renderTerminalContent(activeTerm)}
              </div>
              {activeTerm.isSplit && (
                <div className="flex-grow h-full border-l border-[#333]">
                  {renderTerminalContent({ ...activeTerm, id: `${activeTerm.id}-split`, history: ['Split Session Active', '---'], input: '' }, true)}
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'debug' && (
          <div className="flex-grow p-4 font-mono text-[12px] overflow-y-auto custom-scrollbar bg-black/10">
            <div className="flex items-center gap-2 mb-2 p-1.5 bg-blue-500/5 border border-blue-500/10 rounded">
              <RefreshCw size={12} className="text-blue-400 animate-spin" />
              <span className="text-[10px] text-blue-300 font-bold uppercase">Debugging active session...</span>
            </div>
            <div className="space-y-1">
              {debugLogs.map((log, i) => (
                <div key={i} className={`text-[11px] py-0.5 border-b border-white/5 ${
                  log.includes('[ERROR]') ? 'text-red-400' :
                  log.includes('[TRACE]') ? 'text-purple-400 font-bold' :
                  log.includes('[INFO]') ? 'text-blue-400' :
                  'text-[#858585]'
                }`}>
                  {log}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="flex-grow p-4 space-y-3 overflow-y-auto custom-scrollbar bg-black/10">
            {tasks.map(task => (
              <div key={task.id} className="bg-[#252526] p-4 rounded-lg border border-[#333] flex items-center justify-between group hover:border-[#444] transition-all shadow-lg">
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-lg ${task.status === 'running' ? 'bg-blue-500/10' : 'bg-[#1e1e1e]'}`}>
                    {task.status === 'running' ? <RefreshCw size={16} className="text-blue-400 animate-spin" /> : 
                     task.status === 'success' ? <CheckCircle2 size={16} className="text-emerald-500" /> :
                     <List size={16} className="text-[#858585]" />}
                  </div>
                  <div>
                    <div className="text-[11px] font-black text-white uppercase tracking-wider">{task.name}</div>
                    <div className="text-[10px] text-[#858585] font-mono mt-0.5">{task.command}</div>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  {task.status === 'running' && (
                    <div className="flex flex-col items-end gap-1.5">
                      <div className="w-32 h-1.5 bg-[#3c3c3c] rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 shadow-[0_0_8px_#3b82f6] transition-all duration-300" style={{ width: `${task.progress}%` }} />
                      </div>
                      <span className="text-[9px] font-bold text-blue-400 font-mono">{task.progress}%</span>
                    </div>
                  )}
                  <button 
                    onClick={() => executeTask(task.id)}
                    disabled={task.status === 'running'}
                    className={`p-2 rounded-lg transition-all ${task.status === 'running' ? 'opacity-30' : 'bg-[#007acc] hover:bg-blue-600 text-white shadow-md'}`}
                  >
                    <Play size={14} fill="currentColor" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Terminal;
