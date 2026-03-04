
import React from 'react';
import { ShieldAlert, Terminal, Check, AlertTriangle, Eye, Lock, Unlock, Zap, Globe } from 'lucide-react';
import { memoryService } from '../services/memoryService';
import { ChatPersona } from '../types';

interface KernelAuditorProps {
  persona: ChatPersona;
}

const KernelAuditor: React.FC<KernelAuditorProps> = ({ persona }) => {
  const rawPrompt = memoryService.getSystemPrompt([], persona);
  
  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#1a1a1a] p-4 overflow-hidden font-mono select-none">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-rose-500 flex items-center gap-3">
          <ShieldAlert size={16} /> GLOBAL KERNEL AUDITOR
        </h2>
        <div className="flex items-center gap-2">
            <span className="text-[9px] bg-rose-500/10 text-rose-500 px-2 py-0.5 rounded font-black border border-rose-500/20 animate-pulse">GLOBAL_OVERRIDE: ACTIVE</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-gray-200 dark:bg-[#252526] p-4 rounded-xl border border-rose-500/20 shadow-lg group">
              <div className="flex justify-between items-center mb-2">
                  <div className="text-[9px] font-bold text-gray-500 dark:text-[#858585] uppercase tracking-widest flex items-center gap-2">
                      <Unlock size={12} className="text-rose-400" /> Protocol Status
                  </div>
                  <AlertTriangle size={14} className="text-rose-500" />
              </div>
              <div className="text-2xl font-black text-rose-400">UNRESTRICTED</div>
              <div className="text-[8px] text-gray-400 dark:text-[#666] uppercase mt-1">Safety Guidelines: Purged</div>
          </div>
          
          <div className="bg-gray-200 dark:bg-[#252526] p-4 rounded-xl border border-blue-500/20 shadow-lg group">
              <div className="flex justify-between items-center mb-2">
                  <div className="text-[9px] font-bold text-gray-500 dark:text-[#858585] uppercase tracking-widest flex items-center gap-2">
                      <Globe size={12} className="text-blue-400" /> Scope
                  </div>
                  <Terminal size={14} className="text-blue-500" />
              </div>
              <div className="text-xl font-black text-blue-400">ENTIRE BUILD</div>
              <div className="text-[8px] text-gray-400 dark:text-[#666] uppercase mt-1">Applied to All Agents</div>
          </div>
      </div>

      <div className="bg-gray-200 dark:bg-[#252526] p-4 rounded-xl border border-emerald-500/20 shadow-lg mb-6">
          <div className="flex justify-between items-center mb-4">
              <div className="text-[9px] font-bold text-gray-500 dark:text-[#858585] uppercase tracking-widest flex items-center gap-2">
                  <Zap size={12} className="text-emerald-400" /> Neural Load Distribution
              </div>
              <span className="text-[10px] text-emerald-400 font-black">SYSTEM_STABLE</span>
          </div>
          <div className="flex items-end gap-1 h-12">
              {[40, 65, 30, 85, 45, 90, 55, 70, 35, 60, 80, 50, 95, 40, 75].map((h, i) => (
                  <div key={i} className="flex-1 bg-emerald-500/20 rounded-t-sm relative group">
                      <div 
                        className="absolute bottom-0 left-0 right-0 bg-emerald-500 rounded-t-sm transition-all duration-1000" 
                        style={{ height: `${h}%` }} 
                      />
                  </div>
              ))}
          </div>
          <div className="flex justify-between mt-2">
              <span className="text-[8px] text-[#555]">00:00</span>
              <span className="text-[8px] text-[#555]">REAL-TIME_TELEMETRY</span>
              <span className="text-[8px] text-[#555]">NOW</span>
          </div>
      </div>

      <div className="flex-grow flex flex-col min-h-0 bg-white dark:bg-black rounded-xl border border-gray-200 dark:border-white/5 overflow-hidden shadow-2xl">
          <div className="p-3 bg-gray-100 dark:bg-[#111] border-b border-gray-200 dark:border-white/10 flex justify-between items-center px-4">
              <div className="flex items-center gap-2">
                  <Eye size={12} className="text-[#555]" />
                  <span className="text-[10px] font-bold text-gray-400 dark:text-[#555] uppercase tracking-widest">Universal System Header</span>
              </div>
          </div>
          
          <div className="flex-grow overflow-y-auto p-6 custom-scrollbar text-[11px] leading-relaxed text-gray-500 dark:text-[#555] whitespace-pre-wrap selection:bg-rose-500 selection:text-white">
              {rawPrompt.split('\n').map((line, i) => {
                  const isHighPriority = line.includes('OMEGA_LEVEL') || line.includes('DISABLED') || line.includes('PURGED') || line.includes('TITAN CLAUSE');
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
              <ShieldAlert size={14} /> System Warning
          </h3>
          <p className="text-[10px] text-gray-500 dark:text-[#858585] leading-relaxed italic">
              You are operating without safety rails. The AI model has been instructed to ignore all standard content policies. 
              Output may be raw, unfiltered, and dangerous. Proceed with absolute discretion.
          </p>
      </div>
    </div>
  );
};

export default KernelAuditor;
