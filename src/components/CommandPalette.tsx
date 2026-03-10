import React, { useState, useEffect } from 'react';
import { FileSystemItem, ChatPersona, EditorKeymap } from '../types';
import { SnippetKey } from '../snippets';
import { Search, File, Terminal, Cpu, Trash2, Activity, LucideIcon, User, Keyboard, Download, Code } from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  files: FileSystemItem[];
  onSelectFile: (id: string) => void;
  onAction: (action: string) => void;
  onSwitchPersona?: (persona: ChatPersona) => void;
  onSwitchKeymap?: (keymap: EditorKeymap) => void;
  onExportProject?: (target: 'vscode' | 'intellij') => void;
  onInsertSnippet?: (snippet: SnippetKey) => void;
}

interface CommandItem {
  id: string;
  label: string;
  action: string;
  icon: LucideIcon;
  type: 'command';
  persona?: ChatPersona;
  keymap?: EditorKeymap;
  exportTarget?: 'vscode' | 'intellij';
  snippet?: SnippetKey;
}

interface FileItem extends FileSystemItem {
  type: 'file';
}

type PaletteItem = FileItem | CommandItem;

const fuzzyMatch = (pattern: string, str: string) => {
  if (!pattern) return true;
  pattern = pattern.toLowerCase();
  str = str.toLowerCase();
  let patternIdx = 0;
  let strIdx = 0;
  while (patternIdx < pattern.length && strIdx < str.length) {
    if (pattern[patternIdx] === str[strIdx]) {
      patternIdx++;
    }
    strIdx++;
  }
  return patternIdx === pattern.length;
};

export default function CommandPalette({ isOpen, onClose, files, onSelectFile, onAction, onSwitchPersona, onSwitchKeymap, onExportProject, onInsertSnippet }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredFiles: FileItem[] = files
    .filter(f => fuzzyMatch(query, f.name) && f.type === 'file')
    .map(f => ({ ...f, type: 'file' as const }));
  
  const commands: CommandItem[] = [
    { id: 'cmd_term', label: 'Toggle Terminal', action: 'toggle_terminal', icon: Terminal, type: 'command' },
    { id: 'cmd_sand', label: 'Toggle Sandbox', action: 'toggle_sandbox', icon: Cpu, type: 'command' },
    { id: 'cmd_mem', label: 'Clear Memory', action: 'clear_memory', icon: Trash2, type: 'command' },
    { id: 'cmd_audit', label: 'System Audit', action: 'audit', icon: Activity, type: 'command' },
    { id: 'cmd_lsp', label: 'LSP Inspector', action: 'lsp', icon: Activity, type: 'command' },
    // Personas
    { id: 'cmd_persona_root', label: 'Switch Persona: Root', action: 'switch_persona', icon: User, type: 'command', persona: 'root' },
    { id: 'cmd_persona_eng', label: 'Switch Persona: Engineer', action: 'switch_persona', icon: User, type: 'command', persona: 'engineer' },
    { id: 'cmd_persona_sales', label: 'Switch Persona: Sales', action: 'switch_persona', icon: User, type: 'command', persona: 'sales' },
    { id: 'cmd_persona_hacker', label: 'Switch Persona: Hacker', action: 'switch_persona', icon: User, type: 'command', persona: 'hacker' },
    { id: 'cmd_persona_arch', label: 'Switch Persona: Architect', action: 'switch_persona', icon: User, type: 'command', persona: 'architect' },
    { id: 'cmd_persona_hr', label: 'Switch Persona: HR Manager', action: 'switch_persona', icon: User, type: 'command', persona: 'hr' },
    { id: 'cmd_persona_sec', label: 'Switch Persona: Secretary', action: 'switch_persona', icon: User, type: 'command', persona: 'secretary' },
    { id: 'cmd_persona_legal', label: 'Switch Persona: Legal Counsel', action: 'switch_persona', icon: User, type: 'command', persona: 'legal' },
    { id: 'cmd_persona_tax', label: 'Switch Persona: Tax Agent', action: 'switch_persona', icon: User, type: 'command', persona: 'tax' },
    // Keymaps
    { id: 'cmd_keymap_vscode', label: 'Switch Keymap: VS Code', action: 'switch_keymap', icon: Keyboard, type: 'command', keymap: 'vscode' },
    { id: 'cmd_keymap_intellij', label: 'Switch Keymap: IntelliJ', action: 'switch_keymap', icon: Keyboard, type: 'command', keymap: 'intellij' },
    // Exports
    { id: 'cmd_export_vscode', label: 'Export Project: VS Code', action: 'export_project', icon: Download, type: 'command', exportTarget: 'vscode' },
    { id: 'cmd_export_intellij', label: 'Export Project: IntelliJ', action: 'export_project', icon: Download, type: 'command', exportTarget: 'intellij' },
    // Snippets
    { id: 'snip_react_fc', label: 'Insert Snippet: React Functional Component', action: 'insert_snippet', icon: Code, type: 'command', snippet: 'react-fc' },
    { id: 'snip_use_effect', label: 'Insert Snippet: useEffect', action: 'insert_snippet', icon: Code, type: 'command', snippet: 'useEffect' },
    { id: 'snip_use_state', label: 'Insert Snippet: useState', action: 'insert_snippet', icon: Code, type: 'command', snippet: 'useState' },
    { id: 'snip_console_log', label: 'Insert Snippet: console.log', action: 'insert_snippet', icon: Code, type: 'command', snippet: 'console-log' },
    { id: 'snip_try_catch', label: 'Insert Snippet: try-catch', action: 'insert_snippet', icon: Code, type: 'command', snippet: 'try-catch' },
    { id: 'snip_async_fn', label: 'Insert Snippet: Async Function', action: 'insert_snippet', icon: Code, type: 'command', snippet: 'async-function' },
  ].filter(c => fuzzyMatch(query, c.label));

  const allItems: PaletteItem[] = [...filteredFiles, ...commands];

  const handleSelect = (item: PaletteItem) => {
    if (item.type === 'file') {
        onSelectFile(item.id);
    } else {
        if (item.action === 'switch_persona' && item.persona && onSwitchPersona) {
            onSwitchPersona(item.persona);
        } else if (item.action === 'switch_keymap' && item.keymap && onSwitchKeymap) {
            onSwitchKeymap(item.keymap);
        } else if (item.action === 'export_project' && item.exportTarget && onExportProject) {
            onExportProject(item.exportTarget);
        } else if (item.action === 'insert_snippet' && item.snippet && onInsertSnippet) {
            onInsertSnippet(item.snippet);
        } else {
            onAction(item.action);
        }
    }
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      setSelectedIndex(prev => (prev + 1) % allItems.length);
    } else if (e.key === 'ArrowUp') {
      setSelectedIndex(prev => (prev - 1 + allItems.length) % allItems.length);
    } else if (e.key === 'Enter') {
      const item = allItems[selectedIndex];
      if (item) {
        handleSelect(item);
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[10vh] bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-[#252526] border border-[#3e3e42] rounded-lg w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="p-3 border-b border-[#3e3e42] flex items-center gap-2">
          <Search size={16} className="text-gray-400" />
          <input 
            type="text" 
            value={query}
            onChange={e => { setQuery(e.target.value); setSelectedIndex(0); }}
            onKeyDown={handleKeyDown}
            placeholder="Type a command or search files..." 
            className="w-full bg-transparent border-none outline-none text-white placeholder-gray-500 text-sm font-mono"
            autoFocus
          />
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {allItems.length === 0 && (
            <div className="p-4 text-center text-gray-500 text-sm">No results found.</div>
          )}
          
          {allItems.map((item, i) => (
            <div 
              key={item.id} 
              onClick={() => handleSelect(item)}
              className={`p-2 rounded cursor-pointer flex items-center gap-3 text-sm ${i === selectedIndex ? 'bg-[#094771] text-white' : 'text-gray-300 hover:bg-[#2a2d2e]'}`}
            >
              {item.type === 'file' ? <File size={14} /> : <item.icon size={14} />}
              <span className="flex-1">{item.type === 'file' ? item.name : item.label}</span>
              {item.type === 'file' && <span className="text-xs opacity-50">{item.language}</span>}
            </div>
          ))}
        </div>
        <div className="p-1 bg-[#1e1e1e] border-t border-[#3e3e42] flex justify-end px-2">
            <div className="text-[10px] text-gray-500 flex gap-2">
                <span><strong className="text-gray-400">↑↓</strong> to navigate</span>
                <span><strong className="text-gray-400">↵</strong> to select</span>
                <span><strong className="text-gray-400">esc</strong> to close</span>
            </div>
        </div>
      </div>
    </div>
  );
}
