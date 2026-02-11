
import React, { useState, useRef, useEffect } from 'react';
import { Swords, Play, Loader2, CheckCircle2, AlertCircle, FileCode, Layers, User, ArrowRight, Save } from 'lucide-react';
import { armyService } from '../services/armyService';
import { ArmyStep, FileSystemItem, File } from '../types';
import { loggerService } from '../services/loggerService';

interface OneManArmyPanelProps {
  files: FileSystemItem[];
  onCreateFile: (name: string, content: string) => void;
  onRefreshExplorer: () => void;
}

const OneManArmyPanel: React.FC<OneManArmyPanelProps> = ({ files, onCreateFile, onRefreshExplorer }) => {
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

  const startCampaign = async () => {
    if (!mission.trim()) return;
    setIsWorking(true);
    setSteps([]);
    setGeneratedFiles([]);
    
    const projectFiles: File[] = files
      .filter(f => f.type === 'file')
      .map(f => ({ id: f.id, name: f.name, content: f.content || '', language: f.language || 'txt' }));

    try {
      // 1. Architect Phase
      addStep('architect', 'working', 'Analyzing mission and designing system architecture...');
      const plan = await armyService.generatePlan(mission, projectFiles);
      
      updateLastStep('completed', `Architecture defined: ${plan.length} files planned.`);
      
      const newFilesCache: { name: string; content: string }[] = [];

      // 2. Engineering Phase (Parallel or Serial - Serial for better stability)
      for (const item of plan) {
        if (item.type === 'file') {
            addStep('engineer', 'working', `Generating module: ${item.fileName}...`);
            const content = await armyService.generateFileContent(item.fileName, item.description, mission, projectFiles);
            newFilesCache.push({ name: item.fileName, content });
            updateLastStep('completed', `Built ${item.fileName}`, content, item.fileName);
        }
      }

      setGeneratedFiles(newFilesCache);
      addStep('root', 'completed', 'Campaign successful. Review generated assets below.');

    } catch (error: any) {
      updateLastStep('failed', `Mission Critical Failure: ${error.message}`);
      loggerService.error('Army', error.message);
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
    setGeneratedFiles([]); // Clear queue
    onRefreshExplorer(); // Trigger explorer update visually if needed
    addStep('devops', 'completed', 'All modules deployed to file system.');
  };

  const getAgentIcon = (agent: string) => {
    switch (agent) {
      case 'architect': return <Layers size={14} className="text-purple-400" />;
      case 'engineer': return <FileCode size={14} className="text-blue-400" />;
      case 'root': return <CheckCircle2 size={14} className="text-green-400" />;
      case 'devops': return <Save size={14} className="text-orange-400" />;
      default: return <User size={14} />;
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#252526] border-l border-[#333] w-full max-w-lg p-4">
      <h2 className="text-xs font-bold uppercase tracking-wider text-[#969696] mb-4 flex items-center gap-2 select-none">
        <Swords size={14} className="text-red-400" /> 1-Man Army Console
      </h2>

      {/* Input Area */}
      <div className="bg-[#1e1e1e] p-4 rounded-lg border border-[#333] shadow-lg mb-4">
        <label className="text-[10px] font-bold text-[#858585] uppercase mb-2 block">Mission Objective</label>
        <textarea
          value={mission}
          onChange={(e) => setMission(e.target.value)}
          placeholder="e.g., 'Build a fully functional Tetris game using React and Canvas'"
          className="w-full bg-[#3c3c3c] text-white text-xs p-3 rounded-lg h-24 outline-none border border-[#444] resize-none focus:border-red-500 transition-colors mb-3"
          disabled={isWorking}
        />
        <button
          onClick={startCampaign}
          disabled={!mission.trim() || isWorking}
          className={`w-full py-2.5 rounded font-bold text-xs flex items-center justify-center gap-2 transition-all ${
            isWorking ? 'bg-[#333] text-[#666] cursor-not-allowed' : 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-900/20'
          }`}
        >
          {isWorking ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
          {isWorking ? 'EXECUTING CAMPAIGN...' : 'DEPLOY ARMY'}
        </button>
      </div>

      {/* Progress / Steps Area */}
      <div className="flex-grow overflow-hidden flex flex-col bg-[#1e1e1e] rounded-lg border border-[#333] relative">
        <div className="p-2 border-b border-[#333] bg-[#252526] text-[10px] font-bold text-[#858585] uppercase flex justify-between items-center">
            <span>Operation Log</span>
            {generatedFiles.length > 0 && !isWorking && (
                <button 
                    onClick={handleApplyAll}
                    className="flex items-center gap-1.5 bg-green-600/20 hover:bg-green-600/40 text-green-400 px-2 py-1 rounded transition-colors"
                >
                    <Save size={10} /> APPLY ALL ({generatedFiles.length})
                </button>
            )}
        </div>
        
        <div ref={scrollRef} className="flex-grow overflow-y-auto p-3 space-y-3 custom-scrollbar">
          {steps.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-[#444] opacity-50">
              <Swords size={32} className="mb-2" />
              <p className="text-[10px] uppercase tracking-widest">Systems Standby</p>
            </div>
          )}
          
          {steps.map((step) => (
            <div key={step.id} className="animate-in fade-in slide-in-from-left-2 duration-300">
              <div className="flex items-center gap-2 mb-1">
                <div className={`p-1 rounded bg-[#2d2d2d] border border-[#333]`}>
                   {getAgentIcon(step.agent)}
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-wide ${
                  step.agent === 'architect' ? 'text-purple-400' :
                  step.agent === 'engineer' ? 'text-blue-400' :
                  step.agent === 'root' ? 'text-green-400' :
                  'text-orange-400'
                }`}>
                  {step.agent}
                </span>
                <span className="ml-auto">
                    {step.status === 'working' && <Loader2 size={12} className="animate-spin text-[#666]" />}
                    {step.status === 'completed' && <CheckCircle2 size={12} className="text-green-500" />}
                    {step.status === 'failed' && <AlertCircle size={12} className="text-red-500" />}
                </span>
              </div>
              <div className={`ml-7 text-[11px] leading-relaxed p-2 rounded border ${
                 step.status === 'failed' ? 'bg-red-900/10 border-red-900/30 text-red-300' : 
                 'bg-[#2d2d2d] border-[#333] text-[#cccccc]'
              }`}>
                {step.message}
                {step.output && (
                    <div className="mt-2 pt-2 border-t border-white/5">
                        <div className="flex items-center justify-between text-[9px] text-[#858585] mb-1">
                            <span className="font-mono">{step.fileName || 'Output'}</span>
                            <span className="uppercase">Preview</span>
                        </div>
                        <div className="font-mono text-[10px] opacity-70 line-clamp-4 bg-black/20 p-1.5 rounded">
                            {step.output.substring(0, 200)}...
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

export default OneManArmyPanel;
