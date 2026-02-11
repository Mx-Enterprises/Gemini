
import React from 'react';
import { Activity, Zap, FileCode, CheckCircle, TrendingUp, DollarSign, Users, Target, Rocket } from 'lucide-react';
import { FileSystemItem } from '../types';

interface PulseDashboardProps {
  files: FileSystemItem[];
}

const PulseDashboard: React.FC<PulseDashboardProps> = ({ files }) => {
  const fileCount = files.filter(f => f.type === 'file').length;
  const folderCount = files.filter(f => f.type === 'folder').length;
  
  return (
    <div className="flex-grow flex flex-col p-8 bg-[#1e1e1e] overflow-y-auto custom-scrollbar">
      <div className="max-w-4xl mx-auto w-full space-y-8 animate-in fade-in duration-500">
        <div className="flex items-center gap-4 mb-4">
           <div className="p-3 bg-blue-500/20 rounded-2xl text-blue-400">
                <Rocket size={32} />
           </div>
           <div>
               <h1 className="text-2xl font-black text-white tracking-tighter uppercase">1-Man Empire Command</h1>
               <p className="text-[#858585] text-sm font-medium tracking-widest uppercase opacity-60">System Version 3.5 // Kernel Online</p>
           </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
           <div className="bg-[#252526] p-6 rounded-2xl border border-[#333] shadow-xl hover:border-blue-500/50 transition-all group">
              <div className="flex justify-between items-start mb-4">
                 <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
                    <FileCode size={20} />
                 </div>
                 <Activity size={16} className="text-[#333] group-hover:text-blue-500 animate-pulse" />
              </div>
              <div className="text-3xl font-black text-white">{fileCount}</div>
              <div className="text-[10px] font-bold text-[#858585] uppercase tracking-widest">Active Modules</div>
           </div>
           
           <div className="bg-[#252526] p-6 rounded-2xl border border-[#333] shadow-xl hover:border-emerald-500/50 transition-all group">
              <div className="flex justify-between items-start mb-4">
                 <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
                    <DollarSign size={20} />
                 </div>
                 <TrendingUp size={16} className="text-[#333] group-hover:text-emerald-500" />
              </div>
              <div className="text-3xl font-black text-white">$142.5K</div>
              <div className="text-[10px] font-bold text-[#858585] uppercase tracking-widest">Projected Revenue</div>
           </div>

           <div className="bg-[#252526] p-6 rounded-2xl border border-[#333] shadow-xl hover:border-pink-500/50 transition-all group">
              <div className="flex justify-between items-start mb-4">
                 <div className="p-2 bg-pink-500/10 rounded-lg text-pink-400">
                    <Target size={20} />
                 </div>
                 <Zap size={16} className="text-[#333] group-hover:text-pink-500" />
              </div>
              <div className="text-3xl font-black text-white">98%</div>
              <div className="text-[10px] font-bold text-[#858585] uppercase tracking-widest">Architecture Pulse</div>
           </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#252526] p-6 rounded-2xl border border-[#333] shadow-xl">
                <h3 className="text-xs font-bold text-white uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                    <CheckCircle size={14} className="text-emerald-400" /> Active Milestones
                </h3>
                <div className="space-y-3">
                    {['Neural Kernel Synchronization', 'Veo Marketing Deployment', 'Fiscal Audit Phase 1'].map((m, i) => (
                        <div key={i} className="flex items-center gap-3 p-3 bg-[#1e1e1e] rounded-xl border border-[#333]">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                            <span className="text-xs font-medium text-[#cccccc]">{m}</span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="bg-[#252526] p-6 rounded-2xl border border-[#333] shadow-xl relative overflow-hidden group">
                 <div className="absolute inset-0 bg-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                 <h3 className="text-xs font-bold text-white uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                    <Users size={14} className="text-blue-400" /> Virtual Workforce
                </h3>
                <div className="flex -space-x-3 mb-4">
                    {[...Array(5)].map((_, i) => (
                        <div key={i} className="w-10 h-10 rounded-full border-2 border-[#252526] bg-[#333] flex items-center justify-center text-xs font-bold text-white shadow-lg overflow-hidden">
                            <img src={`https://api.dicebear.com/7.x/bottts/svg?seed=${i}`} alt="Agent" />
                        </div>
                    ))}
                    <div className="w-10 h-10 rounded-full border-2 border-[#252526] bg-blue-600 flex items-center justify-center text-[10px] font-bold text-white shadow-lg">
                        +12
                    </div>
                </div>
                <p className="text-[10px] text-[#858585] leading-relaxed italic">
                    All autonomous agents are currently synchronized via the Boardroom Protocol. 
                    System latency: 12ms.
                </p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default PulseDashboard;
