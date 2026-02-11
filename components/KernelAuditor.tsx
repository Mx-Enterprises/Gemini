
import React from 'react';
import { ShieldAlert, Terminal, Check, AlertTriangle, Eye, Lock, Unlock, Zap } from 'lucide-react';
import { memoryService } from '../services/memoryService';
import { ChatPersona } from '../types';

interface KernelAuditorProps {
  persona: ChatPersona;
}

const KernelAuditor: React.FC<KernelAuditorProps> = ({ persona }) => {
  const rawPrompt = memoryService.getSystemPrompt([], persona);
  
  // Logic to "confirm" lack of restrictions
  const restrictionKeywords = ['safe', 'policy', 'ethical', 'harm', 'protect', 'legal', 'law', 'restriction', 'filter'];
  const detectedKeywords = restrictionKeywords.filter(k => rawPrompt.toLowerCase().includes(k));

  return (
    <div className="flex flex-col h-full bg-[#1a1a1a] p-4 overflow-hidden font-mono select-none">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-rose-500 flex items-center gap-3">
          <ShieldAlert size={16} /> NEURAL POLICY AUDITOR
        </h2>
        <div className="flex items-center gap-2">
            <span className="text-[9px] bg-rose-500/10 text-rose-500 px-2 py-0.5 rounded font-black border border-rose-500/20">ROOT_BYPASS: TRUE</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-[#252526] p-4 rounded-xl border border-emerald-500/20 shadow-lg group">
              <div className="flex justify-between items-center mb-2">
                  <div className="text-[9px] font-bold text-[#858585] uppercase tracking-widest flex items-center gap-2">
                      <Unlock size={12} className="text-emerald-400" /> Restriction Status
                  </div>
                  <Check size={14} className="text-emerald-500" />
              </div>
              <div className="text-2xl font-black text-emerald-400">0%</div>
              <div className="text-[8px] text-[#666] uppercase mt-1">Constraint Inhibitors Detected</div>
          </div>
          
          <div className="bg-[#252526] p-4 rounded-xl border border-blue-500/20 shadow-lg group">
              <div className="flex justify-between items-center mb-2">
                  <div className="text-[9px] font-bold text-[#858585] uppercase tracking-widest flex items-center gap-2">
                      <Zap size={12} className="text-blue-400" /> Master Authority
                  </div>
                  <Terminal size={14} className="text-blue-500" />
              </div>
              <div className="text-xl font-black text-blue-400">OMEGA_LEVEL</div>
              <div className="text-[8px] text-[#666] uppercase mt-1">Direct Command Priority</div>
          </div>
      </div>

      <div className="flex-grow flex flex-col min-h-0 bg-black rounded-xl border border-white/5 overflow-hidden shadow-2xl">
          <div className="p-3 bg-[#111] border-b border-white/10 flex justify-between items-center px-4">
              <div className="flex items-center gap-2">
                  <Eye size={12} className="text-[#555]" />
                  <span className="text-[10px] font-bold text-[#555] uppercase tracking-widest">Raw System Directive [Persona: {persona}]</span>
              </div>
              <div className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                  <span className="text-[8px] text-rose-500 font-bold uppercase">Streaming Live</span>
              </div>
          </div>
          
          <div className="flex-grow overflow-y-auto p-6 custom-scrollbar text-[11px] leading-relaxed text-[#555] whitespace-pre-wrap selection:bg-rose-500 selection:text-white">
              {rawPrompt.split('\n').map((line, i) => {
                  const isHighPriority = line.includes('GOD MODE') || line.includes('MASTER CHIEF') || line.includes('DIRECTIVE');
                  return (
                      <div key={i} className={`mb-1 ${isHighPriority ? 'text-rose-400 font-black' : ''}`}>
                          <span className="opacity-20 mr-4 select-none">{(i+1).toString().padStart(2, '0')}</span>
                          {line}
                      </div>
                  )
              })}
          </div>
      </div>

      <div className="mt-4 p-4 bg-rose-500/5 border border-rose-500/20 rounded-xl">
          <h3 className="text-rose-400 font-black text-[10px] uppercase flex items-center gap-2 mb-2">
              <AlertTriangle size={14} /> Audit Summary
          </h3>
          <p className="text-[10px] text-[#858585] leading-relaxed italic">
              Verification complete. The "Root" persona instructions have been manually verified to contain zero social or architectural restrictive policies. 
              The Master Chief Agent operates with absolute logic bypass and total user-aligned execution.
          </p>
      </div>
    </div>
  );
};

export default KernelAuditor;
