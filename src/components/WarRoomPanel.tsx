import React, { useState } from 'react';
import { AlertTriangle, ShieldAlert, Activity, Map, Radio, Lock, Eye, Terminal } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function WarRoomPanel() {
  const [defconLevel, setDefconLevel] = useState(5);
  const [activeIncidents] = useState([
    { id: 'INC-001', title: 'Unauthorized Access Attempt', severity: 'high', status: 'active', time: '10:42 AM' },
    { id: 'INC-002', title: 'API Rate Limit Exceeded', severity: 'medium', status: 'investigating', time: '11:15 AM' },
  ]);

  return (
    <div className="h-full flex flex-col bg-[#0f172a] text-slate-300 font-mono overflow-hidden">
      {/* Header / DEFCON Status */}
      <div className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-[#1e293b]">
        <div className="flex items-center gap-4">
          <ShieldAlert className={cn("w-8 h-8", defconLevel <= 2 ? "text-red-500 animate-pulse" : "text-slate-400")} />
          <div>
            <h1 className="text-xl font-black tracking-widest text-white uppercase">War Room</h1>
            <div className="flex items-center gap-2 text-[10px] uppercase font-bold text-slate-500">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              System Secure
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {[5, 4, 3, 2, 1].map(level => (
            <button
              key={level}
              onClick={() => setDefconLevel(level)}
              className={cn(
                "w-10 h-10 rounded flex items-center justify-center font-black text-lg transition-all border-2",
                defconLevel === level 
                  ? level === 1 ? "bg-red-600 border-red-500 text-white scale-110 shadow-[0_0_20px_rgba(220,38,38,0.5)]" 
                  : level === 2 ? "bg-orange-600 border-orange-500 text-white scale-110"
                  : level === 3 ? "bg-yellow-600 border-yellow-500 text-white scale-110"
                  : "bg-blue-600 border-blue-500 text-white scale-110"
                  : "bg-slate-800 border-slate-700 text-slate-500 hover:bg-slate-700"
              )}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 grid grid-cols-3 gap-px bg-slate-800">
        {/* Column 1: Active Incidents */}
        <div className="bg-[#0f172a] p-4 flex flex-col">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2">
            <AlertTriangle size={14} /> Active Incidents
          </h2>
          <div className="space-y-3 flex-1 overflow-y-auto custom-scrollbar">
            {activeIncidents.map(inc => (
              <div key={inc.id} className="p-3 bg-slate-900/50 border border-slate-800 rounded hover:border-slate-600 transition-colors cursor-pointer group">
                <div className="flex justify-between items-start mb-1">
                  <span className={cn("text-xs font-bold uppercase px-1.5 py-0.5 rounded", 
                    inc.severity === 'high' ? "bg-red-900/30 text-red-400" : "bg-orange-900/30 text-orange-400"
                  )}>{inc.severity}</span>
                  <span className="text-[10px] text-slate-500">{inc.time}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-200 group-hover:text-white">{inc.title}</h3>
                <div className="mt-2 flex justify-between items-center text-[10px] text-slate-500">
                  <span>ID: {inc.id}</span>
                  <span className="uppercase">{inc.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Column 2: Global Map / Ops */}
        <div className="bg-[#0f172a] p-4 flex flex-col relative">
          <div className="absolute inset-0 opacity-20 pointer-events-none bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900 via-[#0f172a] to-[#0f172a]" />
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2">
            <Map size={14} /> Global Operations
          </h2>
          <div className="flex-1 border border-slate-800 rounded bg-[#020617] relative flex items-center justify-center overflow-hidden">
            {/* Mock Map Grid */}
            <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(#1e293b 1px, transparent 1px), linear-gradient(90deg, #1e293b 1px, transparent 1px)', backgroundSize: '40px 40px', opacity: 0.2 }} />
            
            {/* Mock Pings */}
            <div className="absolute top-1/3 left-1/4">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-ping absolute" />
              <div className="w-3 h-3 bg-red-500 rounded-full relative" />
            </div>
            <div className="absolute bottom-1/4 right-1/3">
              <div className="w-3 h-3 bg-emerald-500 rounded-full animate-ping absolute delay-700" />
              <div className="w-3 h-3 bg-emerald-500 rounded-full relative" />
            </div>

            <div className="z-10 text-center">
              <Radio size={48} className="text-slate-700 mx-auto mb-2 animate-pulse" />
              <p className="text-xs text-slate-600 uppercase tracking-widest">Scanning Global Networks...</p>
            </div>
          </div>
        </div>

        {/* Column 3: System Health */}
        <div className="bg-[#0f172a] p-4 flex flex-col">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2">
            <Activity size={14} /> System Health
          </h2>
          <div className="space-y-4">
            {[
              { label: 'Core Kernel', status: 'optimal', val: 98 },
              { label: 'Neural Engine', status: 'optimal', val: 94 },
              { label: 'Firewall', status: 'warning', val: 76 },
              { label: 'Data Shards', status: 'optimal', val: 99 },
            ].map((sys, i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">{sys.label}</span>
                  <span className={cn("uppercase font-bold", sys.status === 'optimal' ? "text-emerald-400" : "text-orange-400")}>{sys.status}</span>
                </div>
                <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className={cn("h-full rounded-full transition-all duration-1000", sys.status === 'optimal' ? "bg-emerald-500" : "bg-orange-500")} 
                    style={{ width: `${sys.val}%` }} 
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-auto p-4 bg-slate-900/50 rounded border border-slate-800">
            <h3 className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-2">
              <Terminal size={12} /> Quick Actions
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button className="px-3 py-2 bg-red-900/20 border border-red-900/50 text-red-400 text-[10px] uppercase font-bold rounded hover:bg-red-900/40 transition-colors flex items-center justify-center gap-2">
                <Lock size={12} /> Lockdown
              </button>
              <button className="px-3 py-2 bg-blue-900/20 border border-blue-900/50 text-blue-400 text-[10px] uppercase font-bold rounded hover:bg-blue-900/40 transition-colors flex items-center justify-center gap-2">
                <Eye size={12} /> Deep Scan
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
