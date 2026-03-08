import React from 'react';
import { motion } from 'framer-motion';
import { Cpu, Terminal, BookOpen, ArrowUpRight, FileJson, FileCode, CheckCircle } from 'lucide-react';

export function DashboardView({ onNavigate }: { onNavigate: (tab: 'dashboard' | 'generator') => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="p-8 max-w-5xl mx-auto space-y-8 text-white h-full overflow-y-auto"
    >
      <header>
        <h1 className="text-3xl font-bold mb-2">Welcome to Gemini Studio</h1>
        <p className="text-[#cccccc] max-w-2xl">
          An educational platform designed to explore the architecture of modern development tools. 
          Learn how VS Code extensions work, understand language servers, and experiment with AI-driven code generation.
        </p>
      </header>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-[#252526] border border-[#3e3e42] rounded-xl p-6 hover:border-blue-500/50 transition-colors group cursor-pointer" onClick={() => onNavigate('generator')}>
          <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center text-blue-500 mb-4 group-hover:bg-blue-500 group-hover:text-white transition-colors">
            <Cpu size={24} />
          </div>
          <h3 className="text-xl font-bold mb-2">Extension Generator</h3>
          <p className="text-sm text-[#cccccc] opacity-80">
            Scaffold a complete VS Code extension with TypeScript, including `package.json` configuration, 
            activation events, and a basic command structure.
          </p>
        </div>

        <div className="bg-[#252526] border border-[#3e3e42] rounded-xl p-6 hover:border-emerald-500/50 transition-colors group cursor-not-allowed opacity-60">
          <div className="w-12 h-12 bg-emerald-500/10 rounded-lg flex items-center justify-center text-emerald-500 mb-4">
            <Terminal size={24} />
          </div>
          <h3 className="text-xl font-bold mb-2">LSP Playground (Coming Soon)</h3>
          <p className="text-sm text-[#cccccc] opacity-80">
            Interactive environment to test Language Server Protocol implementations. 
            Send JSON-RPC messages and visualize responses in real-time.
          </p>
        </div>
      </div>

      <div className="bg-[#252526] border border-[#3e3e42] rounded-xl p-6">
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
          <BookOpen size={20} className="text-purple-400" />
          Educational Resources
        </h3>
        <div className="space-y-3">
          <ResourceLink title="VS Code Extension API Documentation" url="https://code.visualstudio.com/api" />
          <ResourceLink title="Language Server Protocol Specification" url="https://microsoft.github.io/language-server-protocol/" />
          <ResourceLink title="TypeScript Handbook" url="https://www.typescriptlang.org/docs/" />
        </div>
      </div>
    </motion.div>
  );
}

function ResourceLink({ title, url }: { title: string, url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3 rounded-lg bg-[#1e1e1e] border border-[#3e3e42] hover:border-[#cccccc] transition-colors group">
      <span className="text-sm text-[#cccccc] group-hover:text-white transition-colors">{title}</span>
      <ArrowUpRight size={14} className="text-[#cccccc] opacity-50 group-hover:opacity-100" />
    </a>
  );
}

export function GeneratorView() {
  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="p-8 flex flex-col items-center justify-center min-h-full text-white"
    >
      <div className="max-w-2xl w-full space-y-8">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#007acc]/20 text-[#007acc] mb-4">
            <CheckCircle size={32} />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">VS Code Extension Generated</h1>
          <p className="text-[#cccccc]">The basic structure for your extension has been created.</p>
        </div>

        <div className="bg-[#252526] border border-[#3e3e42] rounded-lg overflow-hidden">
          <div className="px-4 py-2 bg-[#333333] border-b border-[#3e3e42] flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-[#ff5f56]" />
            <div className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
            <div className="w-3 h-3 rounded-full bg-[#27c93f]" />
            <span className="ml-2 text-xs font-mono text-[#cccccc] opacity-60">Generated Files</span>
          </div>
          <div className="p-4 space-y-2">
            <FileItem icon={FileJson} name="package.json" desc="Extension manifest & scripts" />
            <FileItem icon={FileCode} name="src/extension.ts" desc="Main entry point with activate()" />
            <FileItem icon={FileJson} name="tsconfig.extension.json" desc="TypeScript configuration" />
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Terminal size={18} />
            Next Steps
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Step number="01" title="Open Folder" desc="Open this directory in VS Code" />
            <Step number="02" title="Install" desc="Run `npm install` to get dependencies" />
            <Step number="03" title="Debug" desc="Press F5 to launch the Extension Host" />
          </div>
        </div>

        <div className="pt-8 border-t border-[#3e3e42] text-center">
          <p className="text-xs text-[#cccccc] opacity-50 font-mono">
            Generated by Gemini Studio Code • Ready for Development
          </p>
        </div>
      </div>
    </motion.div>
  );
}

function FileItem({ icon: Icon, name, desc }: { icon: React.ElementType, name: string, desc: string }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded hover:bg-[#2a2d2e] transition-colors group cursor-default">
      <Icon size={18} className="text-[#007acc] group-hover:text-[#4fc1ff] transition-colors" />
      <div className="flex-1">
        <p className="text-sm font-mono text-[#cccccc]">{name}</p>
        <p className="text-xs text-[#cccccc] opacity-50">{desc}</p>
      </div>
    </div>
  );
}

function Step({ number, title, desc }: { number: string, title: string, desc: string }) {
  return (
    <div className="bg-[#252526] border border-[#3e3e42] p-4 rounded hover:border-[#007acc]/50 transition-colors">
      <span className="text-xs font-mono text-[#007acc] opacity-60 mb-2 block">{number}</span>
      <h3 className="text-sm font-bold text-white mb-1">{title}</h3>
      <p className="text-xs text-[#cccccc] opacity-60">{desc}</p>
    </div>
  );
}
