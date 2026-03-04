
import React, { useState } from 'react';
import { GitBranch, GitCommit, Sparkles, Plus, AlertCircle, Check, Minus, ArrowUp, ArrowDown, RefreshCw } from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { FileSystemItem } from '../types';

interface GitPanelProps {
  files: FileSystemItem[];
  onStage: (id: string) => void;
  onUnstage: (id: string) => void;
  onCommit: (message: string) => void;
  onPush: () => void;
  onPull: () => void;
}

const GitPanel: React.FC<GitPanelProps> = ({ files, onStage, onUnstage, onCommit, onPush, onPull }) => {
  const [commitMessage, setCommitMessage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCommitted, setIsCommitted] = useState(false);

  const changedFiles = files.filter(f => f.type === 'file' && f.gitStatus && !f.isStaged);
  const stagedFiles = files.filter(f => f.type === 'file' && f.isStaged);

  const handleSemanticCommit = async () => {
    if (stagedFiles.length === 0) return;
    setIsGenerating(true);
    try {
      const context = stagedFiles.map(f => `FILE: ${f.name}\n${f.content}`).join('\n---\n');
      const msg = await geminiService.generateCommitMessage(context);
      if (msg) setCommitMessage(msg);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const commit = () => {
    if (!commitMessage.trim() || stagedFiles.length === 0) return;
    onCommit(commitMessage);
    setIsCommitted(true);
    setTimeout(() => {
      setIsCommitted(false);
      setCommitMessage('');
    }, 2000);
  };

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#252526] border-l border-gray-200 dark:border-[#333] w-full max-w-md p-4 overflow-hidden">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-[#969696] flex items-center gap-2">
          <GitBranch size={14} className="text-orange-400" /> SOURCE CONTROL
        </h2>
        <div className="flex gap-1">
          <button onClick={onPull} className="p-1.5 hover:bg-gray-200 dark:hover:bg-white/5 rounded text-gray-500 hover:text-blue-400 transition-colors" title="Pull">
            <ArrowDown size={14} />
          </button>
          <button onClick={onPush} className="p-1.5 hover:bg-gray-200 dark:hover:bg-white/5 rounded text-gray-500 hover:text-emerald-400 transition-colors" title="Push">
            <ArrowUp size={14} />
          </button>
          <button onClick={() => {}} className="p-1.5 hover:bg-gray-200 dark:hover:bg-white/5 rounded text-gray-500 hover:text-white transition-colors" title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      <div className="flex-grow overflow-y-auto custom-scrollbar space-y-4 pr-1">
        {/* Staged Changes */}
        {stagedFiles.length > 0 && (
          <div className="bg-white dark:bg-[#1e1e1e] border border-gray-200 dark:border-[#333] rounded p-3">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] text-emerald-500 font-bold uppercase">Staged Changes</span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-1 rounded">{stagedFiles.length} Files</span>
            </div>
            <div className="space-y-1">
              {stagedFiles.map(file => (
                <div key={file.id} className="flex items-center gap-2 text-xs text-gray-700 dark:text-[#cccccc] hover:bg-gray-200 dark:hover:bg-[#2a2d2e] p-1.5 rounded cursor-default group transition-colors">
                  <span className="flex-grow truncate">{file.name}</span>
                  <button 
                    onClick={() => onUnstage(file.id)}
                    className="p-1 opacity-0 group-hover:opacity-100 hover:bg-red-500/20 rounded text-red-400 transition-all"
                  >
                    <Minus size={12} />
                  </button>
                  <span className="text-[10px] text-emerald-500 font-bold">A</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Changes */}
        <div className="bg-white dark:bg-[#1e1e1e] border border-gray-200 dark:border-[#333] rounded p-3">
          <div className="flex justify-between items-center mb-3">
            <span className="text-[10px] text-gray-500 dark:text-[#858585] font-bold uppercase">Changes</span>
            <span className="text-[10px] bg-blue-500/20 text-blue-400 px-1 rounded">{changedFiles.length} Files</span>
          </div>
          {changedFiles.length === 0 ? (
            <p className="text-[10px] text-gray-500 text-center py-2 italic uppercase tracking-widest">No changes detected</p>
          ) : (
            <div className="space-y-1">
              {changedFiles.map(file => (
                <div key={file.id} className="flex items-center gap-2 text-xs text-gray-700 dark:text-[#cccccc] hover:bg-gray-200 dark:hover:bg-[#2a2d2e] p-1.5 rounded cursor-default group transition-colors">
                  <span className="flex-grow truncate">{file.name}</span>
                  <button 
                    onClick={() => onStage(file.id)}
                    className="p-1 opacity-0 group-hover:opacity-100 hover:bg-blue-500/20 rounded text-blue-400 transition-all"
                  >
                    <Plus size={12} />
                  </button>
                  <span className="text-[10px] text-blue-400 font-bold">M</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Commit Section */}
        <div className="bg-white dark:bg-[#1e1e1e] border border-gray-200 dark:border-[#333] rounded p-3">
          <label className="text-[10px] text-gray-500 dark:text-[#858585] font-bold uppercase mb-2 block">Commit Message</label>
          <textarea
            value={commitMessage}
            onChange={(e) => setCommitMessage(e.target.value)}
            placeholder="What did you change? (Ctrl+Enter to commit)"
            className="w-full bg-gray-200 dark:bg-[#3c3c3c] text-gray-800 dark:text-white text-xs p-2 rounded h-24 outline-none border border-gray-300 dark:border-[#444] resize-none mb-3 focus:border-blue-500 transition-colors"
          />
          <div className="flex gap-2">
            <button 
              onClick={handleSemanticCommit}
              disabled={isGenerating || stagedFiles.length === 0}
              className="flex-1 bg-gray-200/50 dark:bg-white/5 hover:bg-gray-300/50 dark:hover:bg-white/10 text-gray-700 dark:text-white text-[10px] py-1.5 rounded flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
            >
              <Sparkles size={12} className={isGenerating ? 'animate-pulse text-blue-400' : 'text-blue-400'} />
              SUGGEST
            </button>
            <button 
              onClick={commit}
              disabled={!commitMessage.trim() || isCommitted || stagedFiles.length === 0}
              className={`flex-1 text-[10px] py-1.5 rounded font-bold flex items-center justify-center gap-1.5 transition-all ${
                isCommitted ? 'bg-green-600 text-white' : 'bg-[#007acc] hover:bg-blue-600 text-white'
              }`}
            >
              {isCommitted ? <Check size={12} /> : <GitCommit size={12} />}
              {isCommitted ? 'COMMITTED' : 'COMMIT'}
            </button>
          </div>
        </div>

        {stagedFiles.length > 0 && (
          <div className="p-3 bg-blue-900/10 border border-blue-900/20 rounded">
            <p className="text-[10px] text-blue-400 font-bold mb-1 flex items-center gap-1">
              <AlertCircle size={10} /> IMPACT ANALYSIS
            </p>
            <p className="text-[11px] text-gray-500 dark:text-[#858585] leading-snug">
              Staging {stagedFiles.length} files. AI recommends verifying state persistence after commit.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default GitPanel;
