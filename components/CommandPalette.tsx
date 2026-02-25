
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, FileCode, User, Zap, Terminal, Layout, Skull, ShieldAlert, ArrowRight } from 'lucide-react';
import { FileSystemItem, ChatPersona } from '../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  files: FileSystemItem[];
  onSelectFile: (id: string) => void;
  onSwitchPersona: (p: ChatPersona) => void;
  onAction: (action: string) => void;
}

const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, files, onSelectFile, onSwitchPersona, onAction }) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Grouped commands - Memoized to prevent recreation on every render
  const commands = useMemo(() => [
    // Files
    ...files.filter(f => f.type === 'file').map(f => ({
      id: f.id,
      label: f.name,
      group: 'Files',
      icon: <FileCode size={14} />,
      action: () => onSelectFile(f.id)
    })),
    // Personas
    { id: 'p_root', label: 'Switch Persona: ROOT (Omega)', group: 'Agents', icon: <Skull size={14} className="text-red-500" />, action: () => onSwitchPersona('root') },
    { id: 'p_eng', label: 'Switch Persona: Engineer', group: 'Agents', icon: <User size={14} className="text-blue-400" />, action: () => onSwitchPersona('engineer') },
    { id: 'p_arch', label: 'Switch Persona: Architect', group: 'Agents', icon: <User size={14} className="text-indigo-400" />, action: () => onSwitchPersona('architect') },
    { id: 'p_hacker', label: 'Switch Persona: Hacker', group: 'Agents', icon: <Terminal size={14} className="text-green-400" />, action: () => onSwitchPersona('hacker') },
    { id: 'p_cfo', label: 'Switch Persona: CFO', group: 'Agents', icon: <User size={14} className="text-emerald-400" />, action: () => onSwitchPersona('cfo') },
    // Actions
    { id: 'a_term', label: 'Toggle Terminal', group: 'View', icon: <Terminal size={14} />, action: () => onAction('toggle_terminal') },
    { id: 'a_sim', label: 'Toggle Neural Sandbox', group: 'View', icon: <Layout size={14} />, action: () => onAction('toggle_sandbox') },
    { id: 'a_scan', label: 'Run Security Audit', group: 'System', icon: <ShieldAlert size={14} />, action: () => onAction('audit') },
    { id: 'a_clear', label: 'Purge Memory Cache', group: 'System', icon: <Zap size={14} />, action: () => onAction('clear_memory') },
  ], [files, onSelectFile, onSwitchPersona, onAction]);

  const filtered = useMemo(() => 
    commands.filter(c => c.label.toLowerCase().includes(query.toLowerCase())), 
  [commands, query]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
      setActiveIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex(prev => (prev + 1) % filtered.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex(prev => (prev - 1 + filtered.length) % filtered.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filtered[activeIndex]) {
          filtered[activeIndex].action();
          onClose();
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, filtered, activeIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/30 dark:bg-black/50 backdrop-blur-sm z-[200] flex justify-center items-start pt-[10vh]" onClick={onClose}>
      <div 
        className="w-full max-w-2xl bg-gray-100 dark:bg-[#252526] rounded-xl shadow-2xl border border-gray-300 dark:border-[#444] flex flex-col overflow-hidden animate-in fade-in slide-in-from-top-4 duration-200"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-3 border-b border-gray-200 dark:border-[#333] flex items-center gap-3">
          <Search size={16} className="text-gray-500 dark:text-[#858585]" />
          <input 
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-grow bg-transparent text-lg text-gray-900 dark:text-white outline-none placeholder-gray-400 dark:placeholder-[#666]"
            placeholder="Type a command or search files..."
          />
          <div className="flex gap-1">
             <kbd className="px-2 py-0.5 bg-gray-200 dark:bg-[#333] rounded text-[10px] text-gray-500 dark:text-[#aaa] font-mono border border-gray-300 dark:border-[#444]">↑↓</kbd>
             <kbd className="px-2 py-0.5 bg-gray-200 dark:bg-[#333] rounded text-[10px] text-gray-500 dark:text-[#aaa] font-mono border border-gray-300 dark:border-[#444]">Enter</kbd>
          </div>
        </div>
        
        <div className="max-h-[60vh] overflow-y-auto custom-scrollbar p-2">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-gray-500 dark:text-[#666]">No matching commands</div>
          ) : (
            filtered.map((cmd, i) => (
              <button
                key={cmd.id}
                onClick={() => { cmd.action(); onClose(); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                  i === activeIndex ? 'bg-blue-600 text-white' : 'text-gray-700 dark:text-[#ccc] hover:bg-gray-200 dark:hover:bg-[#2a2d2e]'
                }`}
                onMouseEnter={() => setActiveIndex(i)}
              >
                <div className={`shrink-0 ${i === activeIndex ? 'text-white' : 'text-gray-500 dark:text-[#858585]'}`}>
                  {cmd.icon}
                </div>
                <div className="flex-grow">
                  <div className="text-sm font-medium">{cmd.label}</div>
                  <div className={`text-[10px] ${i === activeIndex ? 'text-blue-200' : 'text-gray-400 dark:text-[#666]'}`}>
                    {cmd.group}
                  </div>
                </div>
                {i === activeIndex && <ArrowRight size={14} className="opacity-50" />}
              </button>
            ))
          )}
        </div>
        
        <div className="p-2 bg-gray-200 dark:bg-[#1e1e1e] border-t border-gray-300 dark:border-[#333] flex justify-between items-center text-[10px] text-gray-500 dark:text-[#666] px-4">
             <span>Gemini Studio Kernel v3.5</span>
             <div className="flex gap-2">
                <span>Select</span>
                <span className="font-bold text-gray-600 dark:text-[#888]">↵</span>
             </div>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
