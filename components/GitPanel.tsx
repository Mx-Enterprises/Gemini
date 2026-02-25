
import React, { useState } from 'react';
import { GitBranch, GitCommit, Sparkles, Plus, AlertCircle, Check } from 'lucide-react';
import { geminiService } from '../services/geminiService';

interface GitPanelProps {
  currentCode: string;
}

const GitPanel: React.FC<GitPanelProps> = ({ currentCode }) => {
  const [commitMessage, setCommitMessage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCommitted, setIsCommitted] = useState(false);

  const handleSemanticCommit = async () => {
    setIsGenerating(true);
    try {
      const msg = await geminiService.generateCommitMessage(currentCode);
      if (msg) setCommitMessage(msg);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const commit = () => {
    if (!commitMessage.trim()) return;
    setIsCommitted(true);
    setTimeout(() => {
      setIsCommitted(false);
      setCommitMessage('');
    }, 2000);
  };

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#252526] border-l border-gray-200 dark:border-[#333] w-full max-w-md p-4">
      <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-[#969696] mb-6 flex items-center gap-2">
        <GitBranch size={14} className="text-orange-400" /> SOURCE CONTROL
      </h2>

      <div className="space-y-4">
        <div className="bg-white dark:bg-[#1e1e1e] border border-gray-200 dark:border-[#333] rounded p-3">
          <div className="flex justify-between items-center mb-3">
            <span className="text-[10px] text-gray-500 dark:text-[#858585] font-bold uppercase">Changes</span>
            <span className="text-[10px] bg-blue-500/20 text-blue-400 px-1 rounded">1 File Modified</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-700 dark:text-[#cccccc] hover:bg-gray-200 dark:hover:bg-[#2a2d2e] p-1.5 rounded cursor-default group transition-colors">
            <Plus size={12} className="text-green-500" />
            <span className="flex-grow">main.tsx</span>
            <span className="text-[10px] opacity-0 group-hover:opacity-100 text-gray-500 dark:text-[#858585]">M</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1e1e1e] border border-gray-200 dark:border-[#333] rounded p-3">
          <label className="text-[10px] text-gray-500 dark:text-[#858585] font-bold uppercase mb-2 block">Message</label>
          <textarea
            value={commitMessage}
            onChange={(e) => setCommitMessage(e.target.value)}
            placeholder="Commit message (Ctrl+Enter to commit)"
            className="w-full bg-gray-200 dark:bg-[#3c3c3c] text-gray-800 dark:text-white text-xs p-2 rounded h-24 outline-none border border-gray-300 dark:border-[#444] resize-none mb-3 focus:border-blue-500 transition-colors"
          />
          <div className="flex gap-2">
            <button 
              onClick={handleSemanticCommit}
              disabled={isGenerating}
              className="flex-1 bg-gray-200/50 dark:bg-white/5 hover:bg-gray-300/50 dark:hover:bg-white/10 text-gray-700 dark:text-white text-[10px] py-1.5 rounded flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
            >
              <Sparkles size={12} className={isGenerating ? 'animate-pulse text-blue-400' : 'text-blue-400'} />
              SEMANTIC SUGGEST
            </button>
            <button 
              onClick={commit}
              disabled={!commitMessage.trim() || isCommitted}
              className={`flex-1 text-[10px] py-1.5 rounded font-bold flex items-center justify-center gap-1.5 transition-all ${
                isCommitted ? 'bg-green-600 text-white' : 'bg-[#007acc] hover:bg-blue-600 text-white'
              }`}
            >
              {isCommitted ? <Check size={12} /> : <GitCommit size={12} />}
              {isCommitted ? 'COMMITTED' : 'COMMIT'}
            </button>
          </div>
        </div>

        <div className="p-3 bg-blue-900/10 border border-blue-900/20 rounded">
          <p className="text-[10px] text-blue-400 font-bold mb-1 flex items-center gap-1">
            <AlertCircle size={10} /> IMPACT ANALYSIS
          </p>
          <p className="text-[11px] text-gray-500 dark:text-[#858585] leading-snug">
            Changes to <code className="text-gray-700 dark:text-white">main.tsx</code> affect core rendering logic. AI recommends verifying state persistence after commit.
          </p>
        </div>
      </div>
    </div>
  );
};

export default GitPanel;
