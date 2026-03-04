
import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  TrendingUp, 
  Users, 
  MessageSquare, 
  Calendar,
  ArrowUpRight,
  MoreHorizontal,
  Sparkles,
  Loader2
} from 'lucide-react';
import { geminiService } from '../services/geminiService';

interface ProjectDashboardProps {
  // Add props if needed, for now we use dummy data
}

const ProjectDashboard: React.FC<ProjectDashboardProps> = () => {
  const [aiSummary, setAiSummary] = useState<string>('');
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);

  // Dummy Data
  const metrics = [
    { label: 'Project Progress', value: '100%', icon: <TrendingUp size={18} />, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
    { label: 'Tasks Completed', value: '18/18', icon: <CheckCircle2 size={18} />, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
    { label: 'Active Sprints', value: '0', icon: <Clock size={18} />, color: 'text-blue-400', bg: 'bg-blue-400/10' },
    { label: 'Open Issues', value: '0', icon: <AlertCircle size={18} />, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  ];

  useEffect(() => {
    const fetchSummary = async () => {
      setIsLoadingSummary(true);
      try {
        const prompt = `Generate a celebratory, professional executive summary for a project that has just reached 100% completion.
        - Progress: 100%
        - Tasks: 18/18 completed
        - Active Sprints: 0
        - Open Issues: 0
        
        The summary should highlight the successful launch and the transition to maintenance/handover. Keep it under 100 words.`;
        
        const summary = await geminiService.generateContent(prompt, 'architect');
        setAiSummary(summary);
      } catch (error) {
        console.error('Failed to generate summary', error);
        setAiSummary('The project has reached 100% completion. All 18 tasks are resolved, and the system is ready for final handover. Excellent performance across all neural clusters.');
      } finally {
        setIsLoadingSummary(false);
      }
    };

    fetchSummary();
  }, []);

  const recentActivity = [
    { id: 1, user: 'Alex Chen', action: 'pushed to', target: 'main', time: '2 mins ago', icon: <ArrowUpRight size={14} /> },
    { id: 2, user: 'Sarah Miller', action: 'commented on', target: 'Issue #42', time: '15 mins ago', icon: <MessageSquare size={14} /> },
    { id: 3, user: 'System', action: 'deployed', target: 'v1.2.4-beta', time: '1 hour ago', icon: <LayoutDashboard size={14} /> },
    { id: 4, user: 'Alex Chen', action: 'merged PR', target: '#128', time: '3 hours ago', icon: <CheckCircle2 size={14} /> },
  ];

  const teamMembers = [
    { name: 'Alex Chen', role: 'Lead Engineer', status: 'online', avatar: 'AC' },
    { name: 'Sarah Miller', role: 'Product Designer', status: 'busy', avatar: 'SM' },
    { name: 'David Kim', role: 'Backend Dev', status: 'offline', avatar: 'DK' },
    { name: 'Elena Rossi', role: 'QA Engineer', status: 'online', avatar: 'ER' },
  ];

  return (
    <div className="flex-grow flex flex-col p-8 bg-white dark:bg-[#1e1e1e] overflow-y-auto custom-scrollbar">
      <div className="max-w-6xl mx-auto w-full space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tighter uppercase">Project Dashboard</h1>
            <p className="text-gray-500 dark:text-[#858585] text-sm font-medium tracking-widest uppercase opacity-60">
              Overview of current sprint and team performance
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              {teamMembers.map((m, i) => (
                <div 
                  key={i} 
                  className={`w-8 h-8 rounded-full border-2 border-white dark:border-[#1e1e1e] flex items-center justify-center text-[10px] font-bold text-white ${i % 2 === 0 ? 'bg-blue-600' : 'bg-purple-600'}`}
                  title={m.name}
                >
                  {m.avatar}
                </div>
              ))}
            </div>
            <button className="p-2 bg-gray-200 dark:bg-[#252526] hover:bg-gray-300 dark:hover:bg-[#333] border border-gray-300 dark:border-[#333] rounded-lg text-gray-500 dark:text-[#858585] transition-colors">
              <MoreHorizontal size={18} />
            </button>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map((m, i) => (
            <div key={i} className="bg-gray-100 dark:bg-[#252526] p-5 rounded-2xl border border-gray-200 dark:border-[#333] shadow-lg hover:border-gray-300 dark:hover:border-[#444] transition-all group">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-2.5 ${m.bg} ${m.color} rounded-xl`}>
                  {m.icon}
                </div>
                <span className="text-[10px] font-bold text-gray-400 dark:text-[#555] group-hover:text-gray-500 dark:group-hover:text-[#888] transition-colors uppercase tracking-widest">Live</span>
              </div>
              <div className="text-2xl font-black text-gray-900 dark:text-white mb-1">{m.value}</div>
              <div className="text-xs font-medium text-gray-500 dark:text-[#858585] uppercase tracking-wider">{m.label}</div>
            </div>
          ))}
        </div>

        {/* AI Summary Section */}
        <div className="bg-gradient-to-br from-indigo-600/10 to-purple-600/10 border border-indigo-500/20 rounded-2xl p-6 shadow-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Sparkles size={64} className="text-indigo-400" />
          </div>
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-indigo-500 rounded-lg text-white shadow-lg shadow-indigo-500/20">
              <Sparkles size={18} />
            </div>
            <h3 className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-[0.2em]">Neural Project Summary</h3>
          </div>
          <div className="prose prose-sm dark:prose-invert max-w-none">
            {isLoadingSummary ? (
              <div className="flex items-center gap-3 text-gray-500 dark:text-[#858585] italic text-xs">
                <Loader2 size={14} className="animate-spin" />
                <span>Synthesizing project metrics...</span>
              </div>
            ) : (
              <p className="text-gray-700 dark:text-[#cccccc] leading-relaxed text-sm font-medium">
                {aiSummary}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Activity */}
          <div className="lg:col-span-2 bg-gray-100 dark:bg-[#252526] rounded-2xl border border-gray-200 dark:border-[#333] shadow-xl overflow-hidden">
            <div className="p-5 border-b border-gray-200 dark:border-[#333] flex items-center justify-between">
              <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-[0.2em] flex items-center gap-2">
                <Calendar size={14} className="text-blue-400" /> Recent Activity
              </h3>
              <button className="text-[10px] font-bold text-blue-400 hover:text-blue-300 uppercase tracking-wider">View All</button>
            </div>
            <div className="p-2">
              {recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-center gap-4 p-3 hover:bg-gray-200 dark:hover:bg-[#2d2d2e] rounded-xl transition-colors group">
                  <div className="w-8 h-8 rounded-full bg-white dark:bg-[#1e1e1e] border border-gray-200 dark:border-[#333] flex items-center justify-center text-blue-400 group-hover:bg-blue-400 group-hover:text-white transition-all">
                    {activity.icon}
                  </div>
                  <div className="flex-grow">
                    <p className="text-sm text-gray-700 dark:text-[#cccccc]">
                      <span className="font-bold text-gray-900 dark:text-white">{activity.user}</span>
                      <span className="mx-1 text-gray-500 dark:text-[#858585]">{activity.action}</span>
                      <span className="font-mono text-blue-300">{activity.target}</span>
                    </p>
                    <p className="text-[10px] text-gray-400 dark:text-[#555] font-medium uppercase tracking-wider mt-0.5">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Team Status */}
          <div className="bg-gray-100 dark:bg-[#252526] rounded-2xl border border-gray-200 dark:border-[#333] shadow-xl overflow-hidden">
            <div className="p-5 border-b border-gray-200 dark:border-[#333]">
              <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-[0.2em] flex items-center gap-2">
                <Users size={14} className="text-purple-400" /> Team Status
              </h3>
            </div>
            <div className="p-4 space-y-4">
              {teamMembers.map((member, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white ${i % 2 === 0 ? 'bg-blue-600' : 'bg-purple-600'}`}>
                        {member.avatar}
                      </div>
                      <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-gray-100 dark:border-[#252526] ${
                        member.status === 'online' ? 'bg-emerald-500' : 
                        member.status === 'busy' ? 'bg-rose-500' : 'bg-gray-500 dark:bg-[#555]'
                      }`} />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-gray-900 dark:text-white">{member.name}</div>
                      <div className="text-[10px] text-gray-500 dark:text-[#858585] font-medium uppercase tracking-wider">{member.role}</div>
                    </div>
                  </div>
                  <div className={`text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                    member.status === 'online' ? 'text-emerald-500 border-emerald-500/20 bg-emerald-500/5' : 
                    member.status === 'busy' ? 'text-rose-500 border-rose-500/20 bg-rose-500/5' : 
                    'text-gray-500 dark:text-[#555] border-gray-200 dark:border-[#333] bg-gray-100 dark:bg-[#1e1e1e]'
                  }`}>
                    {member.status}
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 bg-gray-100 dark:bg-[#1e1e1e]/50 border-t border-gray-200 dark:border-[#333]">
              <button className="w-full py-2 bg-gray-200 dark:bg-[#333] hover:bg-gray-300 dark:hover:bg-[#3d3d3d] text-gray-800 dark:text-white text-[10px] font-bold rounded-lg uppercase tracking-widest transition-colors">
                Manage Team
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ProjectDashboard;
