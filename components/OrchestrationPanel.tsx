
import React, { useState, useEffect } from 'react';
import { 
  Workflow, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Play, 
  Loader2, 
  ChevronRight, 
  Cpu, 
  Zap, 
  ArrowRight, 
  Brain, 
  Target, 
  Users, 
  TrendingUp, 
  ShieldAlert, 
  Skull, 
  Terminal, 
  Palette, 
  Beaker, 
  Container, 
  BookOpen, 
  Search, 
  X, 
  Mic, 
  MicOff, 
  Paperclip, 
  FileImage, 
  FileVideo, 
  BrainCircuit, 
  History, 
  Download, 
  Copy, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  ZapOff, 
  Calculator, 
  FileText, 
  User, 
  Calendar, 
  Mail, 
  MessageSquare, 
  Phone, 
  Smartphone, 
  Radio, 
  Waves, 
  Activity, 
  VolumeX, 
  Briefcase, 
  Scale, 
  ShieldCheck, 
  UserCheck, 
  HardHat, 
  Sparkles 
} from 'lucide-react';
import { orchestrationService } from '../services/orchestrationService';
import { TaskOrchestration, OrchestrationTask, File, ChatPersona } from '../types';
import { notificationService } from '../services/notificationService';
import { loggerService } from '../services/loggerService';

interface OrchestrationPanelProps {
  projectFiles: File[];
}

const OrchestrationPanel: React.FC<OrchestrationPanelProps> = ({ projectFiles }) => {
  const [request, setRequest] = useState('');
  const [orchestration, setOrchestration] = useState<TaskOrchestration | null>(null);
  const [isPlanning, setIsPlanning] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);

  const team: { id: ChatPersona; icon: any; label: string; color: string }[] = [
    { id: 'root', icon: <Skull size={14} />, label: 'MASTER CHIEF', color: 'text-white' },
    { id: 'cfo', icon: <Calculator size={14} />, label: 'CFO', color: 'text-emerald-400' },
    { id: 'sales', icon: <TrendingUp size={14} />, label: 'Sales', color: 'text-green-500' },
    { id: 'legal', icon: <Scale size={14} />, label: 'Legal', color: 'text-slate-300' },
    { id: 'hr', icon: <Users size={14} />, label: 'HR', color: 'text-pink-300' },
    { id: 'secretary', icon: <Briefcase size={14} />, label: 'Secretary', color: 'text-rose-400' },
    { id: 'app_dev', icon: <Smartphone size={14} />, label: 'Platform Dev', color: 'text-orange-400' },
    { id: 'hacker', icon: <Terminal size={14} />, label: 'Hacker', color: 'text-purple-400' },
    { id: 'engineer', icon: <UserCheck size={14} />, label: 'Engineer', color: 'text-blue-400' },
    { id: 'architect', icon: <ShieldCheck size={14} />, label: 'Architect', color: 'text-indigo-400' },
    { id: 'designer', icon: <Palette size={14} />, label: 'Designer', color: 'text-cyan-400' },
    { id: 'tester', icon: <Beaker size={14} />, label: 'Chaos Lead', color: 'text-amber-400' },
    { id: 'devops', icon: <Container size={14} />, label: 'DevOps', color: 'text-emerald-400' },
    { id: 'product', icon: <BookOpen size={14} />, label: 'Product', color: 'text-pink-400' },
  ];

  const getAgentIcon = (persona: ChatPersona) => {
    return team.find(t => t.id === persona)?.icon || <User size={14} />;
  };

  const getAgentColor = (persona: ChatPersona) => {
    return team.find(t => t.id === persona)?.color || 'text-gray-400';
  };

  const handlePlan = async () => {
    if (!request.trim()) return;
    setIsPlanning(true);
    try {
      const plan = await orchestrationService.createPlan(request, projectFiles);
      setOrchestration(plan);
      notificationService.add('Orchestrator', 'Neural Plan Generated.', 'success');
    } catch (error) {
      notificationService.add('Orchestrator', 'Planning Fault.', 'error');
    } finally {
      setIsPlanning(false);
    }
  };

  const handleExecute = async () => {
    if (!orchestration) return;
    setIsExecuting(true);
    setOrchestration(prev => prev ? { ...prev, status: 'executing' } : null);

    const updatedTasks = [...orchestration.tasks];
    
    for (let i = 0; i < updatedTasks.length; i++) {
      const task = updatedTasks[i];
      
      // Check dependencies
      const dependenciesMet = task.dependencies.every(depId => 
        updatedTasks.find(t => t.id === depId)?.status === 'completed'
      );

      if (!dependenciesMet) {
        loggerService.warn('Orchestrator', `Skipping task ${task.title} - dependencies not met.`);
        continue;
      }

      updatedTasks[i].status = 'in_progress';
      setOrchestration(prev => prev ? { ...prev, tasks: [...updatedTasks] } : null);

      try {
        const result = await orchestrationService.executeTask(task, projectFiles, orchestration);
        updatedTasks[i].status = 'completed';
        updatedTasks[i].result = result;
        setOrchestration(prev => prev ? { ...prev, tasks: [...updatedTasks] } : null);
      } catch (error) {
        updatedTasks[i].status = 'failed';
        setOrchestration(prev => prev ? { ...prev, tasks: [...updatedTasks], status: 'failed' } : null);
        setIsExecuting(false);
        return;
      }
    }

    setOrchestration(prev => prev ? { ...prev, status: 'completed' } : null);
    setIsExecuting(false);
    notificationService.add('Orchestrator', 'Neural Mission Accomplished.', 'success');
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#1e1e1e] border-l border-gray-200 dark:border-[#333] w-full max-w-md p-4 overflow-hidden">
      <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-gray-500 dark:text-[#969696] mb-6 flex items-center gap-2">
        <Workflow size={14} className="text-indigo-400" /> Neural Orchestrator
      </h2>

      <div className="flex-grow overflow-y-auto custom-scrollbar space-y-6 pr-1">
        {/* Request Input */}
        <div className="bg-gray-100 dark:bg-[#252526] border border-gray-200 dark:border-[#333] rounded-xl p-4 shadow-lg">
          <label className="text-[10px] text-gray-500 dark:text-[#858585] font-bold uppercase mb-2 block tracking-widest">Global Objective</label>
          <textarea
            value={request}
            onChange={(e) => setRequest(e.target.value)}
            placeholder="Describe a complex mission..."
            className="w-full bg-white dark:bg-[#1e1e1e] text-gray-800 dark:text-white text-xs p-3 rounded-lg h-24 outline-none border border-gray-300 dark:border-[#444] resize-none mb-4 focus:border-indigo-500 transition-colors shadow-inner"
          />
          <button 
            onClick={handlePlan}
            disabled={isPlanning || !request.trim() || isExecuting}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold py-2.5 rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 uppercase tracking-widest"
          >
            {isPlanning ? <Loader2 size={14} className="animate-spin" /> : <Brain size={14} />}
            {isPlanning ? 'Synthesizing Plan...' : 'Generate Neural Plan'}
          </button>
        </div>

        {/* Orchestration Flow */}
        {orchestration && (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${
                  orchestration.status === 'completed' ? 'bg-emerald-500' : 
                  orchestration.status === 'executing' ? 'bg-blue-500 animate-pulse' : 
                  orchestration.status === 'failed' ? 'bg-rose-500' : 'bg-gray-500'
                }`} />
                <span className="text-[10px] font-bold text-gray-900 dark:text-white uppercase tracking-widest">
                  {orchestration.status.toUpperCase()}
                </span>
              </div>
              {orchestration.status === 'planning' && (
                <button 
                  onClick={handleExecute}
                  className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 uppercase tracking-widest flex items-center gap-1"
                >
                  <Play size={12} /> Execute Mission
                </button>
              )}
            </div>

            <div className="space-y-3 relative">
              {/* Connection Line */}
              <div className="absolute left-[19px] top-4 bottom-4 w-0.5 bg-gray-300 dark:bg-[#333] z-0" />

              {orchestration.tasks.map((task, idx) => (
                <div key={task.id} className="relative z-10 flex gap-4 group">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all shadow-lg ${
                    task.status === 'completed' ? 'bg-emerald-500/10 border-emerald-500 text-emerald-500' : 
                    task.status === 'in_progress' ? 'bg-blue-500/10 border-blue-500 text-blue-500 animate-pulse' : 
                    task.status === 'failed' ? 'bg-rose-500/10 border-rose-500 text-rose-500' : 
                    'bg-gray-100 dark:bg-[#2d2d30] border-gray-300 dark:border-[#333] text-gray-500'
                  }`}>
                    {task.status === 'completed' ? <Check size={18} /> : 
                     task.status === 'in_progress' ? <Loader2 size={18} className="animate-spin" /> : 
                     idx + 1}
                  </div>
                  <div className={`flex-grow bg-gray-100 dark:bg-[#252526] border rounded-xl p-3 transition-all ${
                    task.status === 'in_progress' ? 'border-blue-500 shadow-blue-500/10' : 'border-gray-200 dark:border-[#333]'
                  }`}>
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-tight">{task.title}</h4>
                      <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/5 dark:bg-black/20 border border-black/10 dark:border-white/5 text-[8px] font-bold ${getAgentColor(task.assignedPersona)}`}>
                        {getAgentIcon(task.assignedPersona)}
                        {task.assignedPersona.toUpperCase()}
                      </div>
                    </div>
                    <p className="text-[10px] text-gray-500 dark:text-[#858585] leading-relaxed mb-2">{task.description}</p>
                    
                    {task.status === 'completed' && task.result && (
                      <div className="mt-2 pt-2 border-t border-gray-200 dark:border-[#333]">
                        <div className="text-[8px] font-bold text-emerald-500 uppercase tracking-widest mb-1 flex items-center gap-1">
                          <Zap size={10} /> Neural Output
                        </div>
                        <p className="text-[10px] text-gray-600 dark:text-[#cccccc] italic line-clamp-2">{task.result}</p>
                      </div>
                    )}

                    {task.dependencies.length > 0 && (
                      <div className="mt-2 flex items-center gap-1.5">
                        <span className="text-[8px] font-bold text-gray-400 uppercase tracking-tighter">Prerequisites:</span>
                        <div className="flex gap-1">
                          {task.dependencies.map(depId => (
                            <div key={depId} className="w-1.5 h-1.5 rounded-full bg-indigo-500/50" title={`Depends on ${depId}`} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!orchestration && !isPlanning && (
          <div className="flex flex-col items-center justify-center py-12 text-center space-y-4 opacity-40">
            <div className="p-4 bg-gray-100 dark:bg-[#252526] rounded-full">
              <Cpu size={32} className="text-gray-400" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-500 dark:text-[#858585] uppercase tracking-[0.2em]">Orchestrator Idle</p>
              <p className="text-[10px] text-gray-400 dark:text-[#555] max-w-[200px] mt-1">Awaiting global mission parameters to begin neural planning.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrchestrationPanel;
