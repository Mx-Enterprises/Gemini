import React, { useState, useEffect } from 'react';
import { 
  Terminal, 
  Settings, 
  Power, 
  Activity, 
  Code2, 
  Layers, 
  Cpu, 
  ArrowRightLeft,
  CheckCircle2,
  XCircle,
  Play
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from './lib/utils';

// --- Components ---

const StatusBadge = ({ active }: { active: boolean }) => (
  <div className={cn(
    "flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider",
    active ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" : "bg-zinc-500/10 text-zinc-500 border border-zinc-500/20"
  )}>
    <div className={cn("w-1.5 h-1.5 rounded-full", active ? "bg-emerald-500 animate-pulse" : "bg-zinc-500")} />
    {active ? "Active" : "Idle"}
  </div>
);

const CodeBlock = ({ code, title }: { code: string, title: string }) => (
  <div className="bg-zinc-950 border border-zinc-800 rounded-lg overflow-hidden">
    <div className="px-4 py-2 border-bottom border-zinc-800 bg-zinc-900/50 flex items-center justify-between">
      <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-widest italic">{title}</span>
      <div className="flex gap-1.5">
        <div className="w-2 h-2 rounded-full bg-zinc-700" />
        <div className="w-2 h-2 rounded-full bg-zinc-700" />
        <div className="w-2 h-2 rounded-full bg-zinc-700" />
      </div>
    </div>
    <pre className="p-4 text-xs font-mono text-zinc-300 overflow-x-auto leading-relaxed">
      <code>{code}</code>
    </pre>
  </div>
);

// --- Main App ---

export default function App() {
  const [status, setStatus] = useState({ isInitialized: false, isShutdown: false });
  const [logs, setLogs] = useState<{ id: string, msg: string, type: 'client' | 'server' }[]>([]);
  const [loading, setLoading] = useState(false);

  const addLog = (msg: string, type: 'client' | 'server') => {
    setLogs(prev => [{ id: Math.random().toString(36).substr(2, 9), msg, type }, ...prev].slice(0, 10));
  };

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/lsp/status');
      const data = await res.json();
      setStatus(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleInitialize = async () => {
    setLoading(true);
    addLog("Sending 'initialize' request...", 'client');
    try {
      const res = await fetch('/api/lsp/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "initialize",
          params: {
            processId: 1234,
            rootUri: "file:///workspace",
            capabilities: {}
          }
        })
      });
      const data = await res.json();
      addLog(`Received response: ${JSON.stringify(data.result.capabilities).slice(0, 50)}...`, 'server');
      await fetchStatus();
    } catch (e) {
      addLog("Error during initialization", 'server');
    } finally {
      setLoading(false);
    }
  };

  const handleShutdown = async () => {
    setLoading(true);
    addLog("Sending 'shutdown' request...", 'client');
    try {
      const res = await fetch('/api/lsp/shutdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 2,
          method: "shutdown"
        })
      });
      addLog("Received shutdown confirmation", 'server');
      await fetchStatus();
    } catch (e) {
      addLog("Error during shutdown", 'server');
    } finally {
      setLoading(false);
    }
  };

  const serverCode = `import { createConnection } from 'vscode-languageserver/node';

const connection = createConnection(process.stdin, process.stdout);

connection.onInitialize((params) => {
  return {
    capabilities: {
      textDocumentSync: TextDocumentSyncKind.Incremental,
      hoverProvider: true,
      completionProvider: { resolveProvider: true }
    }
  };
});

connection.onShutdown(() => {
  // Cleanup logic
});

connection.listen();`;

  const clientCode = `{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {
    "processId": 1234,
    "rootUri": "file:///workspace",
    "capabilities": { ... }
  }
}`;

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-zinc-900 selection:text-white">
      {/* Header */}
      <header className="border-b border-[#141414] p-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#141414] text-white flex items-center justify-center rounded-sm">
            <Layers size={20} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight uppercase">LSP Server Architect</h1>
            <p className="text-[10px] font-mono opacity-50 uppercase tracking-widest">Language Server Protocol Explorer v1.0</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-mono opacity-50 uppercase">Server Status</span>
            <StatusBadge active={status.isInitialized && !status.isShutdown} />
          </div>
          <div className="w-px h-8 bg-[#141414]/10" />
          <button 
            onClick={() => window.location.reload()}
            className="p-2 hover:bg-zinc-200 rounded-full transition-colors"
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Core Components */}
        <div className="lg:col-span-4 space-y-8">
          <section>
            <h2 className="font-serif italic text-sm uppercase opacity-50 mb-4 tracking-widest">01 / Core Components</h2>
            <div className="space-y-4">
              {[
                { icon: ArrowRightLeft, title: "Transport Layer", desc: "JSON-RPC over StdIn/StdOut or WebSockets." },
                { icon: Cpu, title: "JSON-RPC Handler", desc: "Parses messages and routes to handlers." },
                { icon: Activity, title: "Lifecycle Manager", desc: "Handles init, shutdown, and exit states." },
                { icon: Code2, title: "Language Logic", desc: "The actual AST parsing and analysis engine." }
              ].map((item, i) => (
                <div key={i} className="group flex gap-4 p-4 border border-[#141414]/10 rounded-lg hover:bg-white transition-all cursor-default">
                  <div className="w-10 h-10 rounded bg-[#141414]/5 flex items-center justify-center group-hover:bg-[#141414] group-hover:text-white transition-colors">
                    <item.icon size={18} />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-tight">{item.title}</h3>
                    <p className="text-xs opacity-60 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="p-6 bg-[#141414] text-white rounded-xl space-y-4">
            <div className="flex items-center gap-2">
              <Terminal size={16} className="text-emerald-400" />
              <h3 className="text-[11px] font-mono uppercase tracking-widest">Interactive Console</h3>
            </div>
            <div className="space-y-2 h-48 overflow-y-auto font-mono text-[10px] scrollbar-hide">
              {logs.length === 0 && <p className="opacity-30 italic">No activity recorded...</p>}
              {logs.map((log) => (
                <div key={log.id} className={cn(
                  "flex gap-2 p-1.5 rounded",
                  log.type === 'client' ? "bg-blue-500/10 text-blue-300" : "bg-emerald-500/10 text-emerald-300"
                )}>
                  <span className="opacity-50">[{log.type.toUpperCase()}]</span>
                  <span>{log.msg}</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button 
                disabled={status.isInitialized || loading}
                onClick={handleInitialize}
                className="flex items-center justify-center gap-2 py-2 px-4 bg-white text-black text-[10px] font-bold uppercase rounded hover:bg-emerald-400 transition-colors disabled:opacity-30 disabled:hover:bg-white"
              >
                <Play size={12} /> Initialize
              </button>
              <button 
                disabled={!status.isInitialized || status.isShutdown || loading}
                onClick={handleShutdown}
                className="flex items-center justify-center gap-2 py-2 px-4 border border-white/20 text-white text-[10px] font-bold uppercase rounded hover:bg-red-500 hover:border-red-500 transition-colors disabled:opacity-30"
              >
                <Power size={12} /> Shutdown
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Code & Flow */}
        <div className="lg:col-span-8 space-y-8">
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h2 className="font-serif italic text-sm uppercase opacity-50 tracking-widest">02 / Client Request</h2>
              <CodeBlock code={clientCode} title="initialize.json" />
            </div>
            <div className="space-y-4">
              <h2 className="font-serif italic text-sm uppercase opacity-50 tracking-widest">03 / Server Implementation</h2>
              <CodeBlock code={serverCode} title="server.ts" />
            </div>
          </section>

          <section className="bg-white border border-[#141414]/10 rounded-xl p-8">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-lg font-bold uppercase tracking-tight">Lifecycle Flow</h2>
                <p className="text-xs opacity-50">Visualizing the initialization and shutdown handshake.</p>
              </div>
              <div className="flex gap-4">
                <div className="flex items-center gap-2 text-[10px] font-mono uppercase">
                  <div className="w-2 h-2 rounded-full bg-blue-500" /> Client
                </div>
                <div className="flex items-center gap-2 text-[10px] font-mono uppercase">
                  <div className="w-2 h-2 rounded-full bg-emerald-500" /> Server
                </div>
              </div>
            </div>

            <div className="relative py-12 px-4">
              {/* Vertical Line */}
              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-zinc-200 -translate-x-1/2" />
              
              <div className="space-y-12 relative">
                {/* Step 1 */}
                <div className="flex items-center justify-between">
                  <div className="w-5/12 text-right">
                    <div className={cn(
                      "inline-block p-3 rounded-lg border transition-all",
                      status.isInitialized ? "bg-blue-50 border-blue-200" : "bg-zinc-50 border-zinc-100 opacity-50"
                    )}>
                      <p className="text-[10px] font-bold uppercase mb-1">Initialize Request</p>
                      <p className="text-[9px] opacity-60">Client sends capabilities & root URI</p>
                    </div>
                  </div>
                  <div className={cn(
                    "w-8 h-8 rounded-full border-2 flex items-center justify-center z-10 transition-colors",
                    status.isInitialized ? "bg-blue-500 border-blue-200 text-white" : "bg-white border-zinc-200 text-zinc-300"
                  )}>
                    <CheckCircle2 size={14} />
                  </div>
                  <div className="w-5/12" />
                </div>

                {/* Step 2 */}
                <div className="flex items-center justify-between">
                  <div className="w-5/12" />
                  <div className={cn(
                    "w-8 h-8 rounded-full border-2 flex items-center justify-center z-10 transition-colors",
                    status.isInitialized ? "bg-emerald-500 border-emerald-200 text-white" : "bg-white border-zinc-200 text-zinc-300"
                  )}>
                    <CheckCircle2 size={14} />
                  </div>
                  <div className="w-5/12 text-left">
                    <div className={cn(
                      "inline-block p-3 rounded-lg border transition-all",
                      status.isInitialized ? "bg-emerald-50 border-emerald-200" : "bg-zinc-50 border-zinc-100 opacity-50"
                    )}>
                      <p className="text-[10px] font-bold uppercase mb-1">Initialize Response</p>
                      <p className="text-[9px] opacity-60">Server returns its own capabilities</p>
                    </div>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex items-center justify-between">
                  <div className="w-5/12 text-right">
                    <div className={cn(
                      "inline-block p-3 rounded-lg border transition-all",
                      status.isShutdown ? "bg-blue-50 border-blue-200" : "bg-zinc-50 border-zinc-100 opacity-50"
                    )}>
                      <p className="text-[10px] font-bold uppercase mb-1">Shutdown Request</p>
                      <p className="text-[9px] opacity-60">Client asks server to stop processing</p>
                    </div>
                  </div>
                  <div className={cn(
                    "w-8 h-8 rounded-full border-2 flex items-center justify-center z-10 transition-colors",
                    status.isShutdown ? "bg-blue-500 border-blue-200 text-white" : "bg-white border-zinc-200 text-zinc-300"
                  )}>
                    <CheckCircle2 size={14} />
                  </div>
                  <div className="w-5/12" />
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-[#141414] p-6 text-center">
        <p className="text-[10px] font-mono opacity-40 uppercase tracking-widest">
          Built for Technical Education • Protocol Version 3.17
        </p>
      </footer>
    </div>
  );
}
