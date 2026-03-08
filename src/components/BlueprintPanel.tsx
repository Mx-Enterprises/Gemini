import React from 'react';
import { Box, Layers, Component, Database, Server, Globe, ArrowRight } from 'lucide-react';

export default function BlueprintPanel() {
  return (
    <div className="h-full flex flex-col bg-[#0f172a] text-slate-300 font-sans overflow-hidden">
      <div className="p-6 border-b border-slate-800 bg-[#1e293b]">
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <Layers className="text-cyan-400" /> System Blueprint
        </h1>
        <p className="text-slate-400 mt-1">Architectural overview and component registry</p>
      </div>

      <div className="flex-1 p-8 overflow-y-auto custom-scrollbar">
        {/* Architecture Diagram (Mock) */}
        <div className="mb-8">
          <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 mb-4">High-Level Architecture</h2>
          <div className="bg-[#020617] border border-slate-800 rounded-xl p-8 flex items-center justify-center gap-8 overflow-x-auto">
            
            {/* Client */}
            <div className="flex flex-col items-center gap-2">
              <div className="w-24 h-24 bg-slate-800 rounded-xl border-2 border-slate-700 flex items-center justify-center text-slate-400">
                <Globe size={32} />
              </div>
              <span className="text-xs font-bold uppercase">Client (SPA)</span>
            </div>

            <ArrowRight className="text-slate-600" />

            {/* LB */}
            <div className="flex flex-col items-center gap-2">
              <div className="w-16 h-24 bg-slate-800 rounded-xl border-2 border-slate-700 flex items-center justify-center text-slate-400">
                <Server size={24} />
              </div>
              <span className="text-xs font-bold uppercase">Load Balancer</span>
            </div>

            <ArrowRight className="text-slate-600" />

            {/* API Cluster */}
            <div className="p-4 border-2 border-dashed border-slate-700 rounded-xl bg-slate-900/50">
              <div className="flex gap-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="w-20 h-20 bg-cyan-900/20 rounded-lg border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                    <Box size={24} />
                  </div>
                ))}
              </div>
              <div className="text-center mt-2 text-xs font-bold uppercase text-slate-500">API Cluster</div>
            </div>

            <ArrowRight className="text-slate-600" />

            {/* DB */}
            <div className="flex flex-col items-center gap-2">
              <div className="w-24 h-24 bg-slate-800 rounded-full border-2 border-slate-700 flex items-center justify-center text-slate-400">
                <Database size={32} />
              </div>
              <span className="text-xs font-bold uppercase">Primary DB</span>
            </div>

          </div>
        </div>

        {/* Component Registry */}
        <div className="grid grid-cols-2 gap-8">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 mb-4">Frontend Components</h2>
            <div className="space-y-2">
              {['App.tsx', 'ChatPanel.tsx', 'Editor.tsx', 'FileExplorer.tsx', 'Terminal.tsx'].map(comp => (
                <div key={comp} className="flex items-center gap-3 p-3 bg-[#1e293b] rounded border border-slate-700">
                  <Component size={16} className="text-cyan-400" />
                  <span className="font-mono text-sm text-white">{comp}</span>
                  <span className="ml-auto text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400">UI</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 mb-4">Backend Services</h2>
            <div className="space-y-2">
              {['geminiService.ts', 'lspService.ts', 'memoryService.ts', 'authService.ts'].map(serv => (
                <div key={serv} className="flex items-center gap-3 p-3 bg-[#1e293b] rounded border border-slate-700">
                  <Server size={16} className="text-emerald-400" />
                  <span className="font-mono text-sm text-white">{serv}</span>
                  <span className="ml-auto text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400">Service</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
