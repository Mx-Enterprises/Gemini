
import React, { useState, useEffect } from 'react';
import { Target, Zap, Loader2, CheckCircle, AlertCircle, Play, Send, Layout, User, ChevronRight, MessageSquare } from 'lucide-react';
import { orchestrationService } from '../services/orchestrationService';
import { TaskOrchestration, OrchestrationTask, FileSystemItem, File } from '../types';
import { notificationService } from '../services/notificationService';

interface OrchestrationPanelProps {
  files: FileSystemItem[];
}

const OrchestrationPanel: React.FC<OrchestrationPanelProps> = ({ files }) => {
  const [request, setRequest] = useState('');
  const [orchestration, setOrchestration] = useState<TaskOrchestration | null>(null);
  const [isPlanning, setIsPlanning] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);

  const contextFiles: File[] = files
    .filter(f => f.type === 'file' && f.content)
    .map(f => ({
      id: f.id,
      name: f.name,
      content: f.content!,
      language: f.language || 'text'
    }));

  const handleStartOrchestration = async () => {
    if (!request.trim()) return;

    setIsPlanning(true);
    setOrchestration(null);

    try {
      const tasks = await orchestrationService.decomposeRequest(request, contextFiles);
      const newOrchestration: TaskOrchestration = {
        id: Math.random().toString(36).substr(2, 9),
        originalRequest: request,
        tasks: tasks,
        status: 'planning',
        timestamp: Date.now()
      };
      setOrchestration(newOrchestration);
      setIsPlanning(false);
      
      notificationService.add('Orchestration', 'Plan generated. Ready to execute.', 'info');
    } catch (error) {
      console.error('Planning failed', error);
      setIsPlanning(false);
      notificationService.add('Orchestration', 'Failed to generate plan.', 'error');
    }
  };

  const executeOrchestration = async () => {
    if (!orchestration) return;

    setIsExecuting(true);
    setOrchestration(prev => prev ? { ...prev, status: 'executing' } : null);

    const tasks = [...orchestration.tasks];
    const completedTaskIds = new Set<string>();
    let previousResults = "";

    const executeNextAvailableTasks = async (): Promise<boolean> => {
      // Find tasks that are pending and have all dependencies met
      const availableTasks = tasks.filter(t => 
        t.status === 'pending' && 
        t.dependencies.every(depId => completedTaskIds.has(depId))
      );

      if (availableTasks.length === 0) {
        // Check if we are actually done or stuck
        const allDone = tasks.every(t => t.status === 'completed');
        const anyFailed = tasks.some(t => t.status === 'failed');
        return allDone || anyFailed;
      }

      // Execute available tasks (we can do them in parallel or sequence)
      // For better UI feedback, we'll do them in sequence but they are logically independent
      for (const task of availableTasks) {
        const taskIdx = tasks.findIndex(t => t.id === task.id);
        tasks[taskIdx] = { ...task, status: 'in_progress' };
        setOrchestration(prev => prev ? { ...prev, tasks: [...tasks] } : null);

        try {
          const result = await orchestrationService.executeTask(task, contextFiles, previousResults);
          tasks[taskIdx] = { ...tasks[taskIdx], status: 'completed', result };
          completedTaskIds.add(task.id);
          previousResults += `\n\n--- Task: ${task.title} ---\n${result}`;
          setOrchestration(prev => prev ? { ...prev, tasks: [...tasks] } : null);
        } catch (error) {
          console.error(`Task ${task.id} failed`, error);
          tasks[taskIdx] = { ...tasks[taskIdx], status: 'failed' };
          setOrchestration(prev => prev ? { ...prev, tasks: [...tasks], status: 'failed' } : null);
          return true; // Stop execution
        }
      }

      return executeNextAvailableTasks(); // Recurse to find next batch
    };

    const isFinished = await executeNextAvailableTasks();

    if (isFinished && tasks.every(t => t.status === 'completed')) {
      // Aggregate results
      try {
        const finalResult = await orchestrationService.aggregateResults(orchestration.originalRequest, tasks);
        setOrchestration(prev => prev ? { ...prev, status: 'completed', finalResult } : null);
        notificationService.add('Orchestration', 'All tasks completed successfully.', 'success');
      } catch (error) {
        console.error('Aggregation failed', error);
        setOrchestration(prev => prev ? { ...prev, status: 'failed' } : null);
      }
    }

    setIsExecuting(false);
  };

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#1e1e1e] p-6 overflow-hidden">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-gray-500 dark:text-[#969696] flex items-center gap-3">
          <Target size={18} className="text-rose-500 animate-pulse" /> AI TASK ORCHESTRATOR
        </h2>
        <div className="flex gap-2">
           {orchestration && orchestration.status === 'planning' && (
             <button 
               onClick={executeOrchestration}
               disabled={isExecuting}
               className="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold px-4 py-2 rounded-lg flex items-center gap-2 transition-all shadow-lg shadow-emerald-900/20"
             >
               {isExecuting ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
               EXECUTE MISSION
             </button>
           )}
        </div>
      </div>

      <div className="flex flex-col gap-6 h-full overflow-hidden">
        {/* Input Area */}
        <div className="bg-white dark:bg-[#252526] border border-gray-200 dark:border-[#333] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <Zap size={16} className="text-yellow-500" />
            <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-[#858585]">Complex Mission Request</span>
          </div>
          <div className="flex gap-3">
            <textarea
              value={request}
              onChange={(e) => setRequest(e.target.value)}
              placeholder="Describe a complex project or request that requires multiple agents..."
              className="flex-grow bg-gray-50 dark:bg-[#1e1e1e] border border-gray-200 dark:border-[#333] rounded-xl p-3 text-xs text-gray-800 dark:text-[#e1e1e1] outline-none focus:border-blue-500 transition-all resize-none h-24"
            />
            <button 
              onClick={handleStartOrchestration}
              disabled={isPlanning || !request.trim()}
              className="bg-blue-600 hover:bg-blue-500 text-white px-6 rounded-xl flex flex-col items-center justify-center gap-2 transition-all disabled:opacity-50 shadow-lg shadow-blue-900/20"
            >
              {isPlanning ? <Loader2 size={24} className="animate-spin" /> : <Send size={24} />}
              <span className="text-[9px] font-bold uppercase">Plan</span>
            </button>
          </div>
        </div>

        {/* Tasks Display */}
        <div className="flex-grow overflow-y-auto custom-scrollbar space-y-4 pr-2">
          {isPlanning && (
            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
              <Loader2 size={32} className="animate-spin mb-4 text-blue-500" />
              <p className="text-xs font-mono animate-pulse">Architect is decomposing mission parameters...</p>
            </div>
          )}

          {orchestration && (
            <div className="space-y-6">
              {/* Visual Flow Representation */}
              <div className="bg-white dark:bg-[#252526] border border-gray-200 dark:border-[#333] rounded-2xl p-4 overflow-x-auto no-scrollbar">
                <div className="flex items-center gap-4 min-w-max pb-2">
                  {orchestration.tasks.map((task, idx) => (
                    <React.Fragment key={task.id}>
                      <div className="flex flex-col items-center gap-2">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                          task.status === 'completed' ? 'bg-emerald-500/10 border-emerald-500 text-emerald-500' :
                          task.status === 'in_progress' ? 'bg-blue-500/10 border-blue-500 text-blue-500 animate-pulse' :
                          task.status === 'failed' ? 'bg-rose-500/10 border-rose-500 text-rose-500' :
                          'bg-gray-100 dark:bg-[#1e1e1e] border-gray-300 dark:border-[#444] text-gray-400'
                        }`}>
                          <img src={`https://api.dicebear.com/7.x/bottts/svg?seed=${task.assignedPersona}`} alt={task.assignedPersona} className="w-6 h-6" />
                        </div>
                        <span className="text-[8px] font-bold uppercase truncate max-w-[60px]">{task.title}</span>
                      </div>
                      {idx < orchestration.tasks.length - 1 && (
                        <ChevronRight size={14} className="text-gray-300 dark:text-[#444] flex-shrink-0" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {orchestration.tasks.map((task, idx) => (
                  <div 
                    key={task.id} 
                    className={`bg-white dark:bg-[#252526] border rounded-2xl p-4 transition-all ${
                      task.status === 'in_progress' ? 'border-blue-500 shadow-lg shadow-blue-900/10' : 
                      task.status === 'completed' ? 'border-emerald-500/50' : 'border-gray-200 dark:border-[#333]'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-gray-400">#{idx + 1}</span>
                        <div className={`w-2 h-2 rounded-full ${
                          task.status === 'completed' ? 'bg-emerald-500' : 
                          task.status === 'in_progress' ? 'bg-blue-500 animate-pulse' : 
                          task.status === 'failed' ? 'bg-rose-500' : 'bg-gray-300 dark:bg-[#444]'
                        }`} />
                        <h4 className="text-xs font-bold text-gray-800 dark:text-[#e1e1e1]">{task.title}</h4>
                      </div>
                      <div className="flex items-center gap-1.5 px-2 py-1 bg-gray-100 dark:bg-[#1e1e1e] rounded-lg border border-gray-200 dark:border-[#333]">
                        <div className="w-4 h-4 rounded-full overflow-hidden">
                           <img src={`https://api.dicebear.com/7.x/bottts/svg?seed=${task.assignedPersona}`} alt={task.assignedPersona} />
                        </div>
                        <span className="text-[9px] font-black uppercase text-gray-500 dark:text-[#858585]">{task.assignedPersona}</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-[#969696] mb-4 leading-relaxed">{task.description}</p>
                    
                    {task.dependencies.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-3">
                        {task.dependencies.map(depId => {
                          const depTask = orchestration.tasks.find(t => t.id === depId);
                          return (
                            <span key={depId} className="text-[8px] bg-gray-100 dark:bg-[#1e1e1e] text-gray-400 px-1.5 py-0.5 rounded border border-gray-200 dark:border-[#333]">
                              Requires: {depTask?.title || depId}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {task.result && (
                      <div className="mt-4 p-3 bg-gray-50 dark:bg-[#1e1e1e] rounded-xl border border-gray-200 dark:border-[#333] max-h-32 overflow-y-auto custom-scrollbar">
                        <pre className="text-[10px] text-gray-600 dark:text-[#aaa] whitespace-pre-wrap font-mono">{task.result}</pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {orchestration.finalResult && (
                <div className="bg-gradient-to-br from-blue-600/10 to-indigo-600/10 border border-blue-500/30 rounded-2xl p-6 mt-8">
                  <div className="flex items-center gap-3 mb-4">
                    <MessageSquare size={18} className="text-blue-500" />
                    <h3 className="text-sm font-bold text-gray-800 dark:text-white uppercase tracking-widest">Mission Summary</h3>
                  </div>
                  <div className="prose prose-sm dark:prose-invert max-w-none text-xs text-gray-700 dark:text-[#ccc] leading-relaxed">
                    {orchestration.finalResult.split('\n').map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {!orchestration && !isPlanning && (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400 opacity-50">
              <Layout size={48} className="mb-4" />
              <p className="text-xs font-bold uppercase tracking-widest">No Active Orchestration</p>
              <p className="text-[10px] mt-2">Enter a request above to begin mission planning.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrchestrationPanel;
