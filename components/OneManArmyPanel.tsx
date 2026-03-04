
import React, { useState, useRef, useEffect } from 'react';
import { Swords, Play, Loader2, CheckCircle2, AlertCircle, FileCode, Layers, User, ArrowRight, Save, Mic, MicOff } from 'lucide-react';
import { armyService } from '../services/armyService';
import { geminiService } from '../services/geminiService';
import { ArmyStep, FileSystemItem, File, ChatPersona } from '../types';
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
  
  // Swarm Visualization State
  const [swarm, setSwarm] = useState<{ id: number; status: 'idle' | 'working' | 'completed' | 'failed'; persona: ChatPersona }[]>(
    Array.from({ length: 500 }, (_, i) => ({
      id: i,
      status: 'idle',
      persona: ['engineer', 'architect', 'hacker', 'designer', 'tester', 'devops', 'product', 'cfo', 'legal', 'secretary', 'app_dev', 'sales', 'hr'][i % 13] as ChatPersona
    }))
  );

  // Voice State
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [steps]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await processAudio(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      loggerService.info('Army', 'Voice command initiated.');
    } catch (err) {
      console.error("Microphone error", err);
      loggerService.error('Army', 'Microphone access denied.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processAudio = async (blob: Blob) => {
    setIsTranscribing(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        const result = await geminiService.transcribeAudio(base64Audio, blob.type);
        if (result) {
          setMission(prev => prev ? prev + ' ' + result : result);
          loggerService.info('Army', 'Voice command transcribed.');
        }
      };
    } catch (err) {
       loggerService.error('Army', 'Transcription failed.');
    } finally {
      setIsTranscribing(false);
    }
  };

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
      
      // Animate swarm to working
      setSwarm(prev => prev.map(a => ({ ...a, status: Math.random() > 0.5 ? 'working' : 'idle' })));
      
      const plan = await armyService.generatePlan(mission, projectFiles);
      
      updateLastStep('completed', `Architecture defined: ${plan.length} files planned.`);
      
      const newFilesCache: { name: string; content: string }[] = [];

      // 2. Engineering Phase
      for (const item of plan) {
        if (item.type === 'file') {
            addStep('engineer', 'working', `Generating module: ${item.fileName}...`);
            
            // Animate specific agents in swarm
            setSwarm(prev => prev.map(a => 
              a.persona === 'engineer' ? { ...a, status: Math.random() > 0.3 ? 'working' : 'completed' } : a
            ));

            const content = await armyService.generateFileContent(item.fileName, item.description, mission, projectFiles);
            newFilesCache.push({ name: item.fileName, content });
            updateLastStep('completed', `Built ${item.fileName}`, content, item.fileName);
        }
      }

      setGeneratedFiles(newFilesCache);
      setSwarm(prev => prev.map(a => ({ ...a, status: 'completed' })));
      addStep('root', 'completed', 'Campaign successful. Review generated assets below.');

    } catch (error: any) {
      setSwarm(prev => prev.map(a => ({ ...a, status: 'failed' })));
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
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#252526] border-l border-gray-200 dark:border-[#333] w-full max-w-lg p-4">
      <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-[#969696] mb-4 flex items-center gap-2 select-none">
        <Swords size={14} className="text-red-400" /> 1-Man Army Console
      </h2>

      {/* Input Area */}
      <div className="bg-white dark:bg-[#1e1e1e] p-4 rounded-lg border border-gray-200 dark:border-[#333] shadow-lg mb-4">
        <div className="flex justify-between items-center mb-2">
            <label className="text-[10px] font-bold text-gray-500 dark:text-[#858585] uppercase block">Mission Objective</label>
            {isRecording && <span className="text-[10px] text-red-500 font-bold animate-pulse flex items-center gap-1">● RECORDING VOICE COMMAND</span>}
        </div>
        <div className="relative mb-3">
            <textarea
              value={mission}
              onChange={(e) => setMission(e.target.value)}
              placeholder={isRecording ? "Listening..." : "e.g., 'Build a fully functional Tetris game using React and Canvas'"}
              className={`w-full bg-gray-200 dark:bg-[#3c3c3c] text-gray-800 dark:text-white text-xs p-3 rounded-lg h-24 outline-none border resize-none transition-colors pr-10 ${isRecording ? 'border-red-500/50 bg-red-100 dark:bg-red-900/10' : 'border-gray-300 dark:border-[#444] focus:border-red-500'}`}
              disabled={isWorking}
            />
            <button
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isWorking || isTranscribing}
                className={`absolute bottom-2 right-2 p-2 rounded-full transition-all flex items-center justify-center ${
                    isRecording 
                    ? 'bg-red-600 hover:bg-red-700 text-white shadow-[0_0_15px_rgba(220,38,38,0.5)] scale-110' 
                    : 'bg-gray-200 dark:bg-[#2d2d30] text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white border border-gray-300 dark:border-[#444] hover:border-gray-400 dark:hover:border-white/20'
                }`}
                title={isRecording ? "Stop Recording" : "Dictate Mission"}
            >
                {isTranscribing ? <Loader2 size={14} className="animate-spin text-blue-400" /> : isRecording ? <MicOff size={14} /> : <Mic size={14} />}
            </button>
        </div>
        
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

        {/* Swarm Visualization */}
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-[#333]">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[9px] font-bold text-gray-500 dark:text-[#858585] uppercase tracking-widest">Neural Swarm (500 Agents)</span>
            <span className="text-[9px] font-mono text-gray-400">{swarm.filter(a => a.status === 'working').length} ACTIVE</span>
          </div>
          <div className="grid gap-0.5 h-20 overflow-hidden" style={{ gridTemplateColumns: 'repeat(25, minmax(0, 1fr))' }}>
            {swarm.map(agent => (
              <div 
                key={agent.id}
                className={`w-full aspect-square rounded-[1px] transition-all duration-500 ${
                  agent.status === 'working' ? 'bg-blue-500 animate-pulse shadow-[0_0_5px_rgba(59,130,246,0.5)]' :
                  agent.status === 'completed' ? 'bg-green-500' :
                  agent.status === 'failed' ? 'bg-red-500' :
                  'bg-gray-300 dark:bg-[#333]'
                }`}
                title={`${agent.persona} - ${agent.status}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Progress / Steps Area */}
      <div className="flex-grow overflow-hidden flex flex-col bg-white dark:bg-[#1e1e1e] rounded-lg border border-gray-200 dark:border-[#333] relative">
        <div className="p-2 border-b border-gray-200 dark:border-[#333] bg-gray-100 dark:bg-[#252526] text-[10px] font-bold text-gray-500 dark:text-[#858585] uppercase flex justify-between items-center">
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
            <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-[#444] opacity-50">
              <Swords size={32} className="mb-2" />
              <p className="text-[10px] uppercase tracking-widest">Systems Standby</p>
            </div>
          )}
          
          {steps.map((step) => (
            <div key={step.id} className="animate-in fade-in slide-in-from-left-2 duration-300">
              <div className="flex items-center gap-2 mb-1">
                <div className={`p-1 rounded bg-gray-200 dark:bg-[#2d2d2d] border border-gray-300 dark:border-[#333]`}>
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
                 step.status === 'failed' ? 'bg-red-100 dark:bg-red-900/10 border-red-200 dark:border-red-900/30 text-red-700 dark:text-red-300' : 
                 'bg-gray-100 dark:bg-[#2d2d30] border-gray-200 dark:border-[#333] text-gray-800 dark:text-[#cccccc]'
              }`}>
                {step.message}
                {step.output && (
                    <div className="mt-2 pt-2 border-t border-gray-200 dark:border-white/5">
                        <div className="flex items-center justify-between text-[9px] text-gray-500 dark:text-[#858585] mb-1">
                            <span className="font-mono">{step.fileName || 'Output'}</span>
                            <span className="uppercase">Preview</span>
                        </div>
                        <div className="font-mono text-[10px] opacity-70 line-clamp-4 bg-gray-200 dark:bg-black/20 p-1.5 rounded">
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
