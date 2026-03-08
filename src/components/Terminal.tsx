import React, { useState, useEffect, useRef } from 'react';
import { FileSystemItem } from '../types';

interface TerminalProps {
  onClose: () => void;
  files?: FileSystemItem[];
  onCreateFile?: (name: string, content: string) => void;
  onDeleteItem?: (id: string) => void;
  onCreateFolder?: (name: string) => void;
}

export default function Terminal({ onClose, files = [], onCreateFile, onDeleteItem, onCreateFolder }: TerminalProps) {
  const [history, setHistory] = useState<string[]>(['$ gemini-studio-code initialized', 'Type "help" for commands.']);
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const handleCommand = (cmd: string) => {
    const parts = cmd.trim().split(' ');
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);

    let output = '';

    switch (command) {
      case 'help':
        output = 'Available commands: help, clear, ls, cat <file>, touch <file>, mkdir <folder>, rm <file>, echo <text>, whoami, date';
        break;
      case 'clear':
        setHistory([]);
        return;
      case 'ls':
        output = files.map(f => (f.type === 'folder' ? `[${f.name}]` : f.name)).join('  ');
        break;
      case 'cat':
        if (args.length === 0) {
          output = 'Usage: cat <filename>';
        } else {
          const file = files.find(f => f.name === args[0] && f.type === 'file');
          output = file ? (file.content || '') : `File not found: ${args[0]}`;
        }
        break;
      case 'touch':
        if (args.length === 0) {
          output = 'Usage: touch <filename>';
        } else {
          onCreateFile?.(args[0], '');
          output = `Created file: ${args[0]}`;
        }
        break;
      case 'mkdir':
        if (args.length === 0) {
          output = 'Usage: mkdir <foldername>';
        } else {
          onCreateFolder?.(args[0]);
          output = `Created directory: ${args[0]}`;
        }
        break;
      case 'rm':
        if (args.length === 0) {
          output = 'Usage: rm <filename>';
        } else {
          const fileToDelete = files.find(f => f.name === args[0]);
          if (fileToDelete) {
            onDeleteItem?.(fileToDelete.id);
            output = `Removed: ${args[0]}`;
          } else {
            output = `File not found: ${args[0]}`;
          }
        }
        break;
      case 'echo':
        output = args.join(' ');
        break;
      case 'whoami':
        output = 'gemini-user';
        break;
      case 'date':
        output = new Date().toString();
        break;
      case '':
        break;
      default:
        output = `Command not found: ${command}`;
    }

    setHistory(prev => [...prev, `$ ${cmd}`, output].filter(Boolean));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleCommand(input);
      setInput('');
    }
  };

  return (
    <div className="h-full bg-[#1e1e1e] text-[#cccccc] p-4 font-mono text-sm flex flex-col border-t border-[#2b2b2b]">
      <div className="flex justify-between items-center mb-2 select-none">
        <h3 className="font-bold text-xs tracking-widest text-[#888]">TERMINAL</h3>
        <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">✕</button>
      </div>
      <div className="flex-1 overflow-y-auto space-y-1 custom-scrollbar p-2 bg-[#000000] rounded border border-[#333]">
        {history.map((line, i) => (
          <div key={i} className={`${line.startsWith('$') ? 'text-green-400 font-bold' : 'text-gray-300'}`}>
            {line}
          </div>
        ))}
        <div className="flex items-center text-green-400">
          <span className="mr-2">$</span>
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="bg-transparent border-none outline-none text-gray-200 flex-1 font-mono"
            autoFocus
            spellCheck={false}
          />
        </div>
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
