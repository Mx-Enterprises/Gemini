import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { Play, CheckCircle2, AlertCircle, Loader2, Globe, FileText, Settings, Shield, Landmark } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { geminiService } from '../services/geminiService';
import { MODULE_THEMES } from '../config/themes';
import { PERSONA_PROMPTS } from '../config/personas';
import { useVoice } from '../context/VoiceContext';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type BusinessMode = 'cfo' | 'legal' | 'ops';

interface EntityConfig {
  jurisdiction: string;
  businessType: string;
  industry: string;
  annualRevenue: string;
}

interface WorkflowStep {
  id: string;
  title: string;
  persona: 'cfo' | 'legal';
  status: 'pending' | 'active' | 'completed' | 'error';
  output?: string;
}

export default function BusinessSuite() {
  const { lastCommand } = useVoice();
  const [activeMode, setActiveMode] = useState<BusinessMode>('cfo');
  const [config, setConfig] = useState<EntityConfig>({
    jurisdiction: 'USA (Delaware)',
    businessType: 'LLC',
    industry: 'SaaS / AI',
    annualRevenue: '$0 - $1M'
  });
  
  const [workflow, setWorkflow] = useState<WorkflowStep[]>([
    { id: 'legal_analysis', title: 'Legal Structure Analysis', persona: 'legal', status: 'pending' },
    { id: 'tax_optimization', title: 'Tax Optimization Strategy', persona: 'cfo', status: 'pending' },
    { id: 'compliance_check', title: 'Compliance Checklist', persona: 'legal', status: 'pending' }
  ]);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  // Voice Command Handler
  useEffect(() => {
    if (lastCommand?.type === 'NAVIGATE' && lastCommand.target === 'business') {
      // Already here
    } else if (lastCommand?.type === 'INPUT' && lastCommand.payload) {
      // Handle voice input for config if needed
    }
  }, [lastCommand]);

  const theme = activeMode === 'cfo' ? MODULE_THEMES.tax : MODULE_THEMES.legal;

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setCurrentStepIndex(0);
    
    // Reset workflow
    const newWorkflow = workflow.map(s => ({ ...s, status: 'pending' as const, output: undefined }));
    setWorkflow(newWorkflow);

    try {
      let context = `Entity Configuration:
      - Jurisdiction: ${config.jurisdiction}
      - Type: ${config.businessType}
      - Industry: ${config.industry}
      - Revenue: ${config.annualRevenue}`;

      for (let i = 0; i < newWorkflow.length; i++) {
        const step = newWorkflow[i];
        
        // Update UI to show active step
        setWorkflow(prev => prev.map((s, idx) => idx === i ? { ...s, status: 'active' } : s));
        setCurrentStepIndex(i);

        // Select System Prompt
        const systemPrompt = PERSONA_PROMPTS[step.persona];
        
        // Construct User Prompt with Context
        const userPrompt = `
        System Instruction: ${systemPrompt}
        
        Current Task: ${step.title}
        
        Context So Far:
        ${context}
        
        Please provide a detailed analysis and actionable recommendations.
        Use Google Search to find the latest regulations and tax codes for ${config.jurisdiction}.
        `;

        // Call Gemini
        const response = await geminiService.generateContent(userPrompt, step.persona, [], true); // true for googleSearch

        // Update Step with Output
        setWorkflow(prev => prev.map((s, idx) => idx === i ? { ...s, status: 'completed', output: response } : s));
        
        // Append to Context for next step
        context += `\n\n[${step.title} Output]:\n${response}`;
      }
    } catch (error) {
      console.error("Analysis failed", error);
      setWorkflow(prev => prev.map((s, idx) => idx === currentStepIndex ? { ...s, status: 'error' } : s));
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#1e1e1e] text-gray-300 font-sans overflow-hidden">
      {/* Header */}
      <div className={cn("h-14 border-b flex items-center px-6 justify-between select-none", theme.border, theme.bg)}>
        <div className="flex items-center gap-3">
          <theme.icon className={cn("w-6 h-6", theme.text)} />
          <h1 className="text-lg font-bold tracking-tight text-white uppercase">{theme.label}</h1>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setActiveMode('cfo')}
            className={cn("px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all", activeMode === 'cfo' ? "bg-amber-500/20 text-amber-400 border border-amber-500/50" : "hover:bg-white/5 text-gray-500")}
          >
            CFO Mode
          </button>
          <button 
            onClick={() => setActiveMode('legal')}
            className={cn("px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all", activeMode === 'legal' ? "bg-slate-500/20 text-slate-300 border border-slate-500/50" : "hover:bg-white/5 text-gray-500")}
          >
            Legal Mode
          </button>
        </div>
      </div>

      <div className="flex-grow flex overflow-hidden">
        {/* Sidebar: Entity Config */}
        <div className="w-80 border-r border-[#2b2b2b] bg-[#252526] flex flex-col overflow-y-auto custom-scrollbar">
          <div className="p-4 border-b border-[#2b2b2b]">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-4 flex items-center gap-2">
              <Settings size={12} /> Entity Configuration
            </h2>
            
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-gray-400">Jurisdiction</label>
                <input 
                  type="text" 
                  value={config.jurisdiction}
                  onChange={(e) => setConfig({...config, jurisdiction: e.target.value})}
                  className="w-full bg-[#1e1e1e] border border-[#333] rounded p-2 text-xs text-white focus:border-blue-500 outline-none transition-colors"
                />
              </div>
              
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-gray-400">Business Type</label>
                <select 
                  value={config.businessType}
                  onChange={(e) => setConfig({...config, businessType: e.target.value})}
                  className="w-full bg-[#1e1e1e] border border-[#333] rounded p-2 text-xs text-white focus:border-blue-500 outline-none transition-colors"
                >
                  <option>LLC</option>
                  <option>C-Corp</option>
                  <option>S-Corp</option>
                  <option>Sole Proprietorship</option>
                  <option>DAO</option>
                  <option>Trust</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-gray-400">Industry</label>
                <input 
                  type="text" 
                  value={config.industry}
                  onChange={(e) => setConfig({...config, industry: e.target.value})}
                  className="w-full bg-[#1e1e1e] border border-[#333] rounded p-2 text-xs text-white focus:border-blue-500 outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-gray-400">Annual Revenue</label>
                <select 
                  value={config.annualRevenue}
                  onChange={(e) => setConfig({...config, annualRevenue: e.target.value})}
                  className="w-full bg-[#1e1e1e] border border-[#333] rounded p-2 text-xs text-white focus:border-blue-500 outline-none transition-colors"
                >
                  <option>$0 - $1M</option>
                  <option>$1M - $5M</option>
                  <option>$5M - $20M</option>
                  <option>$20M+</option>
                </select>
              </div>
            </div>

            <button 
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className={cn(
                "w-full mt-6 py-2 rounded-md font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all",
                isAnalyzing ? "bg-gray-700 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20"
              )}
            >
              {isAnalyzing ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
              {isAnalyzing ? 'Analyzing...' : 'Run Analysis'}
            </button>
          </div>

          {/* Workflow Status */}
          <div className="p-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-4 flex items-center gap-2">
              <FileText size={12} /> Workflow Status
            </h2>
            <div className="space-y-2">
              {workflow.map((step, idx) => (
                <div 
                  key={step.id}
                  className={cn(
                    "p-3 rounded border text-xs transition-colors relative overflow-hidden",
                    step.status === 'active' ? "bg-blue-500/10 border-blue-500/30 text-blue-200" :
                    step.status === 'completed' ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200" :
                    step.status === 'error' ? "bg-red-500/10 border-red-500/30 text-red-200" :
                    "bg-[#1e1e1e] border-[#333] text-gray-500"
                  )}
                >
                  <div className="flex items-center justify-between relative z-10">
                    <span className="font-bold">{idx + 1}. {step.title}</span>
                    {step.status === 'completed' && <CheckCircle2 size={14} className="text-emerald-500" />}
                    {step.status === 'active' && <Loader2 size={14} className="animate-spin text-blue-500" />}
                    {step.status === 'error' && <AlertCircle size={14} className="text-red-500" />}
                  </div>
                  {step.status === 'active' && (
                    <motion.div 
                      layoutId="active-glow"
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent"
                      initial={{ x: '-100%' }}
                      animate={{ x: '100%' }}
                      transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content: Output */}
        <div className="flex-grow overflow-y-auto custom-scrollbar p-8 bg-[#1e1e1e] relative">
          <div className="max-w-4xl mx-auto space-y-8">
            {workflow.filter(s => s.status === 'completed').length === 0 && !isAnalyzing && (
              <div className="flex flex-col items-center justify-center h-64 text-gray-600">
                <Shield size={48} className="mb-4 opacity-20" />
                <p className="text-sm uppercase tracking-widest font-bold">Ready to Initialize Analysis</p>
                <p className="text-xs mt-2">Configure entity parameters and run the workflow.</p>
              </div>
            )}

            <AnimatePresence>
              {workflow.map((step) => (
                step.output && (
                  <motion.div
                    key={step.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-[#252526] border border-[#333] rounded-lg overflow-hidden shadow-xl"
                  >
                    <div className="bg-[#2b2b2b] px-4 py-2 border-b border-[#333] flex items-center justify-between">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        {step.persona === 'cfo' ? <Landmark size={14} className="text-amber-500" /> : <Shield size={14} className="text-slate-400" />}
                        {step.title}
                      </h3>
                      <div className="flex items-center gap-2 text-[10px] text-gray-500 uppercase tracking-wider">
                        <Globe size={12} /> Grounded with Google Search
                      </div>
                    </div>
                    <div className="p-6 text-sm text-gray-300 leading-relaxed markdown-body">
                      <ReactMarkdown>{step.output}</ReactMarkdown>
                    </div>
                  </motion.div>
                )
              ))}
            </AnimatePresence>
            
            {isAnalyzing && (
               <div className="flex items-center justify-center py-12">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 size={24} className="animate-spin text-blue-500" />
                    <span className="text-xs font-mono text-blue-400 animate-pulse">NEURAL_ENGINE_PROCESSING...</span>
                  </div>
               </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
