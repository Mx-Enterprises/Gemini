
import React, { useState, useEffect } from 'react';
import { Target, Plus, MoreVertical, Clock, AlertTriangle, CheckCircle, ChevronRight, User, Play, Loader2, Rocket, LayoutGrid, List } from 'lucide-react';
import { Task, ChatPersona } from '../types';
import { notificationService } from '../services/notificationService';

const WarRoomPanel: React.FC = () => {
  const [viewMode, setViewMode] = useState<'kanban' | 'legacy'>('kanban');
  const [tasks, setTasks] = useState<Task[]>([
    { id: 't1', title: 'Optimize Neural Kernel Latency', persona: 'engineer', status: 'done', priority: 'critical' },
    { id: 't2', title: 'Draft SaaS Terms of Service', persona: 'legal', status: 'done', priority: 'high' },
    { id: 't3', title: 'Identify Series A Venture Leads', persona: 'sales', status: 'done', priority: 'medium' },
    { id: 't4', title: 'Automate Tax Q3 Filing', persona: 'cfo', status: 'done', priority: 'high' },
  ]);

  useEffect(() => {
    notificationService.add('War Room', 'All critical missions completed. Neural Kernel optimized. SaaS Terms drafted. Venture leads identified.', 'success');
  }, []);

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

  const [isLaunching, setIsLaunching] = useState(false);

  const handleLaunch = async () => {
    setIsLaunching(true);
    notificationService.add('Launch Sequence', 'Initiating final neural deployment...', 'ai');
    
    // Simulate stages
    await new Promise(r => setTimeout(r, 2000));
    notificationService.add('Launch Sequence', 'Synchronizing agent clusters...', 'info');
    
    await new Promise(r => setTimeout(r, 2000));
    notificationService.add('Launch Sequence', 'Neural Kernel Handover complete.', 'success');
    
    await new Promise(r => setTimeout(r, 1000));
    notificationService.add('MISSION COMPLETE', '1-Man Empire OS is now LIVE.', 'success');
    setIsLaunching(false);
  };

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#1e1e1e] p-4 overflow-hidden select-none">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-gray-500 dark:text-[#969696] flex items-center gap-3">
          <Target size={16} className="text-rose-500 animate-pulse" /> TACTICAL WAR ROOM
        </h2>
        <div className="flex gap-2">
            <div className="flex bg-gray-200 dark:bg-[#252526] rounded-lg p-1 border border-gray-300 dark:border-[#333] mr-2">
                <button 
                  onClick={() => setViewMode('kanban')}
                  className={`p-1.5 rounded transition-all ${viewMode === 'kanban' ? 'bg-white dark:bg-[#3c3c3c] text-blue-500 shadow-sm' : 'text-gray-500 hover:text-gray-800 dark:hover:text-white'}`}
                  title="Tactical Board (Current)"
                >
                  <LayoutGrid size={12} />
                </button>
                <button 
                  onClick={() => setViewMode('legacy')}
                  className={`p-1.5 rounded transition-all ${viewMode === 'legacy' ? 'bg-white dark:bg-[#3c3c3c] text-blue-500 shadow-sm' : 'text-gray-500 hover:text-gray-800 dark:hover:text-white'}`}
                  title="Strategic Overview (Legacy)"
                >
                  <List size={12} />
                </button>
            </div>
            <button 
                onClick={handleLaunch}
                disabled={isLaunching}
                className="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold px-3 py-1.5 rounded flex items-center gap-2 transition-all shadow-lg shadow-emerald-900/20 disabled:opacity-50"
            >
                {isLaunching ? <Loader2 size={12} className="animate-spin" /> : <Rocket size={12} />}
                {isLaunching ? 'LAUNCHING...' : 'FINAL LAUNCH'}
            </button>
            <button className="bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold px-3 py-1.5 rounded flex items-center gap-2 transition-all">
                <Plus size={12} /> NEW MISSION
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white dark:bg-[#252526] p-4 rounded-xl border border-gray-200 dark:border-[#333] shadow-lg">
          <div className="text-[8px] font-bold text-gray-500 dark:text-[#858585] uppercase tracking-widest mb-1">Mission Success Rate</div>
          <div className="text-xl font-black text-emerald-500">98.4%</div>
        </div>
        <div className="bg-white dark:bg-[#252526] p-4 rounded-xl border border-gray-200 dark:border-[#333] shadow-lg">
          <div className="text-[8px] font-bold text-gray-500 dark:text-[#858585] uppercase tracking-widest mb-1">Active Clusters</div>
          <div className="text-xl font-black text-blue-400">14/14</div>
        </div>
        <div className="bg-white dark:bg-[#252526] p-4 rounded-xl border border-gray-200 dark:border-[#333] shadow-lg">
          <div className="text-[8px] font-bold text-gray-500 dark:text-[#858585] uppercase tracking-widest mb-1">Neural Latency</div>
          <div className="text-xl font-black text-orange-400">12ms</div>
        </div>
        <div className="bg-white dark:bg-[#252526] p-4 rounded-xl border border-gray-200 dark:border-[#333] shadow-lg">
          <div className="text-[8px] font-bold text-gray-500 dark:text-[#858585] uppercase tracking-widest mb-1">System Integrity</div>
          <div className="text-xl font-black text-emerald-500">STABLE</div>
        </div>
      </div>

      {viewMode === 'kanban' ? (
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
      ) : (
        <div className="flex-grow overflow-y-auto custom-scrollbar bg-white dark:bg-[#252526] rounded-xl border border-gray-200 dark:border-[#333] shadow-lg p-4">
          <h3 className="text-[10px] font-bold text-gray-500 dark:text-[#858585] uppercase tracking-widest mb-4">Strategic Overview (Legacy)</h3>
          <div className="space-y-2">
            {tasks.map(task => (
              <div key={task.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-[#1e1e1e] border border-gray-200 dark:border-[#333] rounded-lg hover:border-blue-500 transition-colors">
                <div className="flex items-center gap-4">
                  {task.status === 'done' ? <CheckCircle size={16} className="text-emerald-500" /> : <Clock size={16} className="text-orange-500" />}
                  <div>
                    <h4 className="text-xs font-bold text-gray-800 dark:text-[#e1e1e1]">{task.title}</h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-[8px] font-bold uppercase tracking-widest ${getPriorityColor(task.priority)}`}>{task.priority}</span>
                      <span className="text-[8px] text-gray-400 dark:text-[#666] uppercase tracking-widest">| {task.persona}</span>
                    </div>
                  </div>
                </div>
                <button className="text-[10px] font-bold text-blue-500 hover:text-blue-400 uppercase tracking-widest px-3 py-1 bg-blue-500/10 rounded">
                  Details
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default WarRoomPanel;
