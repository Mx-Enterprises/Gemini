
import React, { useState } from 'react';
import { Target, Plus, MoreVertical, Clock, AlertTriangle, CheckCircle, ChevronRight, User, Play, Loader2 } from 'lucide-react';
import { Task, ChatPersona } from '../types';

const WarRoomPanel: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([
    { id: 't1', title: 'Optimize Neural Kernel Latency', persona: 'engineer', status: 'in_progress', priority: 'critical' },
    { id: 't2', title: 'Draft SaaS Terms of Service', persona: 'legal', status: 'todo', priority: 'high' },
    { id: 't3', title: 'Identify Series A Venture Leads', persona: 'sales', status: 'backlog', priority: 'medium' },
    { id: 't4', title: 'Automate Tax Q3 Filing', persona: 'cfo', status: 'done', priority: 'high' },
  ]);

  const columns: { id: Task['status']; label: string; color: string }[] = [
    { id: 'backlog', label: 'Strategic Backlog', color: 'bg-zinc-500' },
    { id: 'todo', label: 'Tactical Queue', color: 'bg-blue-500' },
    { id: 'in_progress', label: 'Active Missions', color: 'bg-orange-500' },
    { id: 'done', label: 'Completed Objectives', color: 'bg-emerald-500' },
  ];

  const moveTask = (id: string, newStatus: Task['status']) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status: newStatus } : t));
  };

  const getPriorityColor = (p: Task['priority']) => {
    switch (p) {
      case 'critical': return 'text-rose-500';
      case 'high': return 'text-orange-400';
      case 'medium': return 'text-yellow-400';
      default: return 'text-blue-400';
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#1e1e1e] p-4 overflow-hidden select-none">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-gray-500 dark:text-[#969696] flex items-center gap-3">
          <Target size={16} className="text-rose-500 animate-pulse" /> TACTICAL WAR ROOM
        </h2>
        <button className="bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold px-3 py-1.5 rounded flex items-center gap-2 transition-all">
          <Plus size={12} /> NEW MISSION
        </button>
      </div>

      <div className="flex gap-4 h-full overflow-x-auto pb-4 custom-scrollbar">
        {columns.map(col => (
          <div key={col.id} className="flex-shrink-0 w-72 flex flex-col h-full">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${col.color}`} />
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-[#858585]">{col.label}</span>
              </div>
              <span className="text-[10px] bg-gray-200 dark:bg-[#2d2d30] px-2 py-0.5 rounded text-gray-500 dark:text-[#858585] font-bold">
                {tasks.filter(t => t.status === col.id).length}
              </span>
            </div>

            <div className="flex-grow space-y-3 overflow-y-auto pr-1">
              {tasks.filter(t => t.status === col.id).map(task => (
                <div key={task.id} className="bg-white dark:bg-[#252526] border border-gray-200 dark:border-[#333] p-3 rounded-xl hover:border-gray-400 dark:hover:border-[#555] transition-all cursor-grab active:cursor-grabbing group">
                  <div className="flex justify-between items-start mb-2">
                    <span className={`text-[8px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded bg-black/5 dark:bg-black/20 ${getPriorityColor(task.priority)}`}>
                      {task.priority}
                    </span>
                    <button className="text-gray-400 dark:text-[#444] group-hover:text-gray-800 dark:group-hover:text-white transition-colors">
                      <MoreVertical size={12} />
                    </button>
                  </div>
                  <h4 className="text-xs font-bold text-gray-800 dark:text-[#e1e1e1] mb-3 leading-tight">{task.title}</h4>
                  <div className="flex items-center justify-between mt-auto">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-gray-200 dark:bg-[#333] border border-gray-300 dark:border-[#444] flex items-center justify-center overflow-hidden">
                        <img src={`https://api.dicebear.com/7.x/bottts/svg?seed=${task.persona}`} alt={task.persona} />
                      </div>
                      <span className="text-[9px] font-bold text-gray-500 dark:text-[#666] uppercase tracking-tighter">{task.persona}</span>
                    </div>
                    {task.status === 'in_progress' ? (
                       <Loader2 size={12} className="text-orange-500 animate-spin" />
                    ) : (
                       <button onClick={() => moveTask(task.id, 'in_progress')} className="opacity-0 group-hover:opacity-100 transition-opacity">
                         <Play size={10} className="text-blue-400" />
                       </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WarRoomPanel;
