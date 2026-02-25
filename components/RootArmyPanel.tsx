
import React, { useState, useRef, useEffect } from 'react';
import { Skull, Play, Loader2, CheckCircle2, AlertCircle, FileCode, Layers, Lock, ArrowRight, Save, ShieldAlert, Zap } from 'lucide-react';
import { armyService } from '../services/armyService';
import { ArmyStep, FileSystemItem, File, ChatPersona } from '../types';
import { loggerService } from '../services/loggerService';

interface RootArmyPanelProps {
  files: FileSystemItem[];
  onCreateFile: (name: string, content: string) => void;
  onRefreshExplorer: () => void;
  currentPersona: ChatPersona;
}

const RootArmyPanel: React.FC<RootArmyPanelProps> = ({ files, onCreateFile, onRefreshExplorer, currentPersona }) => {
  const [mission, setMission] = useState('');
  const [isWorking, setIsWorking] = useState(false);
  const [steps, setSteps] = useState<ArmyStep[]>([]);
  const [generatedFiles, setGeneratedFiles] = useState<{ name: string; content: string }[]>([]);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [steps]);

  // Access Control Logic
  if (currentPersona !== 'root') {
    return (
      <div className="flex flex-col h-full bg-gray-100 dark:bg-black border-l border-gray-200 dark:border-[#333] w-full max-w-lg p-8 items-center justify-center text-center">
        <div className="mb-6 relative">
             <div className="absolute inset-0 bg-red-600 blur-2xl opacity-20 rounded-full animate-pulse"></div>
             <Lock size={64} className="text-red-500 relative z-10" />
        </div>
        <h2 className="text-xl font-black text-red-500 uppercase tracking-[0.3em] mb-2">Access Denied</h2>
        <p className="text-xs text-gray-500 dark:text-[#666] font-mono mb-8 max-w-xs leading-relaxed">
          The Omega Protocol is restricted to the <span className="text-white font-bold">MASTER CHIEF (ROOT)</span> agent only. 
          Please switch your active persona in the Neural Dock to proceed.
        </p>
        <div className="p-4 border border-red-200 dark:border-red-900/30 bg-red-50 dark:bg-red-900/10 rounded-xl text-[10px] text-red-600 dark:text-red-400 font-mono">
            ERROR: AUTH_TOKEN_INVALID
            <br/>
            REQUIRED_LEVEL: OMEGA
        </div>
      </div>
    );
  }

  const startCampaign = async () => {
    if (!mission.trim()) return;
    setIsWorking(true);
    setSteps([]);
    setGeneratedFiles([]);
    
    const projectFiles: File[] = files
      .filter(f => f.type === 'file')
      .map(f => ({ id: f.id, name: f.name, content: f.content || '', language: f.language || 'txt' }));

    try {
      // 1. Root Architect Phase
      addStep('root', 'working', 'ROOT KERNEL: Analyzing Omega Directive...');
      // Pass 'root' as the planning agent
      const plan = await armyService.generatePlan(mission, projectFiles, 'root');
      
      updateLastStep('completed', `Directive Parsed: ${plan.length} modules initialized.`);
      
      const newFilesCache: { name: string; content: string }[] = [];

      // 2. Root Execution Phase
      for (const item of plan) {
        if (item.type === 'file') {
            addStep('root', 'working', `ROOT EXECUTION: Forging ${item.fileName}...`);
            // Pass 'root' as the executing agent
            const content = await armyService.generateFileContent(item.fileName, item.description, mission, projectFiles, 'root');
            newFilesCache.push({ name: item.fileName, content });
            updateLastStep('completed', `Forged ${item.fileName}`, content, item.fileName);
        }
      }

      setGeneratedFiles(newFilesCache);
      addStep('root', 'completed', 'OMEGA PROTOCOL COMPLETE. ASSETS READY.');

    } catch (error: any) {
      updateLastStep('failed', `FATAL ERROR: ${error.message}`);
      loggerService.error('RootArmy', error.message);
    } finally {
      setIsWorking(false);
    }
  };

  const addStep = (agent: ArmyStep['agent'], status: ArmyStep['status'], message: string) => {
    setSteps(prev => [...prev, { id: Date.now().toString(), agent, status, message }]);
  };

  const updateLastStep = (status: ArmyStep['status'], message?: string, output?: string, fileName?: string) => {
    setSteps(prev => {
      const newSteps = [...prev];
      if (newSteps.length === 0) return prev;
      const last = newSteps[newSteps.length - 1];
      newSteps[newSteps.length - 1] = {
        ...last,
        status,
        message: message || last.message,
        output,
        fileName
      };
      return newSteps;
    });
  };

  const handleApplyAll = () => {
    generatedFiles.forEach(f => {
      onCreateFile(f.name, f.content);
    });
    setGeneratedFiles([]); 
    onRefreshExplorer();
    addStep('root', 'completed', 'Deployed to file system.');
  };

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-black border-l border-gray-200 dark:border-[#333] w-full max-w-lg p-4 font-mono">
      <h2 className="text-xs font-black uppercase tracking-[0.2em] text-gray-900 dark:text-white mb-4 flex items-center gap-3 select-none border-b border-gray-200 dark:border-white/10 pb-4">
        <Skull size={16} className="text-gray-900 dark:text-white animate-pulse" /> OMEGA PROTOCOL <span className="text-[8px] bg-gray-900 dark:bg-white text-white dark:text-black px-1 rounded">ROOT ONLY</span>
      </h2>

      {/* Input Area */}
      <div className="bg-white dark:bg-[#111] p-4 rounded-xl border border-gray-200 dark:border-white/10 shadow-[0_0_30px_rgba(0,0,0,0.05)] dark:shadow-[0_0_30px_rgba(255,255,255,0.05)] mb-4">
        <label className="text-[10px] font-bold text-gray-500 dark:text-[#666] uppercase mb-2 block flex items-center gap-2">
            <Zap size={10} className="text-gray-900 dark:text-white" /> Global Directive
        </label>
        <textarea
          value={mission}
          onChange={(e) => setMission(e.target.value)}
          placeholder="ENTER MASTER COMMAND..."
          className="w-full bg-gray-200 dark:bg-black text-gray-900 dark:text-white text-xs p-3 rounded-lg h-32 outline-none border border-gray-300 dark:border-[#333] resize-none focus:border-gray-500 dark:focus:border-white transition-colors mb-3 placeholder:text-gray-400 dark:placeholder:text-[#333]"
          disabled={isWorking}
        />
        <button
          onClick={startCampaign}
          disabled={!mission.trim() || isWorking}
          className={`w-full py-3 rounded-lg font-black text-xs flex items-center justify-center gap-2 transition-all uppercase tracking-widest ${
            isWorking ? 'bg-gray-200 dark:bg-[#222] text-gray-500 dark:text-[#555] cursor-not-allowed' : 'bg-gray-900 dark:bg-white hover:bg-gray-700 dark:hover:bg-[#ccc] text-white dark:text-black shadow-lg dark:shadow-[0_0_20px_rgba(255,255,255,0.2)]'
          }`}
        >
          {isWorking ? <Loader2 size={14} className="animate-spin" /> : <ShieldAlert size={14} />}
          {isWorking ? 'EXECUTING PROTOCOL...' : 'INITIATE OVERRIDE'}
        </button>
      </div>

      {/* Progress / Steps Area */}
      <div className="flex-grow overflow-hidden flex flex-col bg-gray-200 dark:bg-[#0a0a0a] rounded-xl border border-gray-300 dark:border-[#222] relative">
        <div className="p-2 border-b border-gray-300 dark:border-[#222] bg-gray-100 dark:bg-[#111] text-[10px] font-bold text-gray-500 dark:text-[#555] uppercase flex justify-between items-center px-4">
            <span>Kernel Log</span>
            {generatedFiles.length > 0 && !isWorking && (
                <button 
                    onClick={handleApplyAll}
                    className="flex items-center gap-1.5 bg-gray-900 dark:bg-white text-white dark:text-black hover:bg-gray-700 dark:hover:bg-[#ccc] px-2 py-1 rounded transition-colors"
                >
                    <Save size={10} /> DEPLOY
                </button>
            )}
        </div>
        
        <div ref={scrollRef} className="flex-grow overflow-y-auto p-3 space-y-3 custom-scrollbar">
          {steps.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-[#333] opacity-50">
              <Skull size={48} className="mb-4" />
              <p className="text-[10px] uppercase tracking-[0.3em]">Awaiting Command</p>
            </div>
          )}
          
          {steps.map((step) => (
            <div key={step.id} className="animate-in fade-in slide-in-from-left-2 duration-300">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-[10px] font-black uppercase tracking-wide text-gray-900 dark:text-white`}>
                  {step.agent}
                </span>
                <span className="ml-auto">
                    {step.status === 'working' && <Loader2 size={12} className="animate-spin text-gray-900 dark:text-white" />}
                    {step.status === 'completed' && <CheckCircle2 size={12} className="text-gray-900 dark:text-white" />}
                    {step.status === 'failed' && <AlertCircle size={12} className="text-red-500" />}
                </span>
              </div>
              <div className={`text-[11px] leading-relaxed p-3 rounded border font-mono ${
                 step.status === 'failed' ? 'bg-red-100 dark:bg-red-900/20 border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400' : 
                 'bg-gray-100 dark:bg-[#111] border-gray-200 dark:border-[#222] text-gray-600 dark:text-[#888]'
              }`}>
                {step.message}
                {step.output && (
                    <div className="mt-3 pt-3 border-t border-gray-200 dark:border-[#333]">
                        <div className="flex items-center justify-between text-[9px] text-gray-500 dark:text-[#555] mb-2">
                            <span className="font-bold text-gray-900 dark:text-white">{step.fileName}</span>
                        </div>
                        <div className="font-mono text-[10px] text-gray-800 dark:text-[#aaa] bg-gray-200 dark:bg-black p-2 rounded border border-gray-300 dark:border-[#222] line-clamp-4">
                            {step.output.substring(0, 300)}...
                        </div>
                    </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default RootArmyPanel;
