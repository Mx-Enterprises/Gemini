
import React, { useState, useEffect } from 'react';
import { Brain, Plus, Trash2, Zap, Save, RefreshCw, Star, Info } from 'lucide-react';
import { memoryService } from '../services/memoryService';
import { MemoryFragment } from '../types';

const MemoryPanel: React.FC = () => {
  const [memories, setMemories] = useState<MemoryFragment[]>([]);
  const [newContent, setNewContent] = useState('');
  const [category, setCategory] = useState<MemoryFragment['category']>('preference');
  const [weight, setWeight] = useState<MemoryFragment['weight']>('medium');
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    setMemories(memoryService.getMemories());
  }, []);

  const handleAdd = () => {
    if (!newContent.trim()) return;
    const added = memoryService.saveMemory({ category, content: newContent, weight });
    setMemories([...memories, added]);
    setNewContent('');
  };

  const handleDelete = (id: string) => {
    memoryService.deleteMemory(id);
    setMemories(memories.filter(m => m.id !== id));
  };

  const syncBrain = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setMemories(memoryService.getMemories());
      setIsSyncing(false);
    }, 1000);
  };

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#252526] border-l border-gray-200 dark:border-[#333] w-full max-w-md p-4 overflow-hidden">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-[#969696] flex items-center gap-2">
          <Brain size={14} className="text-pink-400" /> NEURAL SYNAPSE INDEX
        </h2>
        <button 
          onClick={syncBrain}
          className={`text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white ${isSyncing ? 'animate-spin' : ''}`}
        >
          <RefreshCw size={14} />
        </button>
      </div>

      <div className="bg-white dark:bg-[#1e1e1e] p-3 rounded border border-gray-200 dark:border-[#333] mb-6 shadow-inner">
        <p className="text-[10px] text-gray-500 dark:text-[#858585] font-bold uppercase mb-2">Inject Manual Context</p>
        <div className="flex gap-2 mb-2">
          <select 
            value={category} 
            onChange={(e) => setCategory(e.target.value as any)}
            className="flex-grow bg-gray-200 dark:bg-[#3c3c3c] text-gray-800 dark:text-white text-xs p-2 rounded outline-none border border-gray-300 dark:border-[#444]"
          >
            <option value="preference">User Preference</option>
            <option value="architecture">Project Architecture</option>
            <option value="standard">Code Standards</option>
            <option value="goal">Project Goal</option>
          </select>
          <select 
            value={weight} 
            onChange={(e) => setWeight(e.target.value as any)}
            className={`bg-gray-200 dark:bg-[#3c3c3c] text-xs p-2 rounded outline-none border border-gray-300 dark:border-[#444] font-bold ${
              weight === 'high' ? 'text-yellow-500' : weight === 'medium' ? 'text-blue-500' : 'text-gray-500'
            }`}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        <textarea 
          value={newContent}
          onChange={(e) => setNewContent(e.target.value)}
          placeholder="e.g. 'Prioritize functional purity'"
          className="w-full bg-gray-200 dark:bg-[#3c3c3c] text-gray-800 dark:text-white text-xs p-2 rounded h-20 outline-none border border-gray-300 dark:border-[#444] resize-none mb-2 focus:border-pink-500 transition-colors"
        />
        <button 
          onClick={handleAdd}
          className="w-full bg-[#007acc] hover:bg-blue-600 text-white text-xs py-2 rounded font-bold flex items-center justify-center gap-2 transition-colors shadow-lg"
        >
          <Save size={12} /> COMMIT SYNAPSE
        </button>
      </div>

      <div className="flex-grow overflow-y-auto space-y-3 pr-2 custom-scrollbar">
        {memories.sort((a,b) => {
          const w = { high: 3, medium: 2, low: 1 };
          return w[b.weight] - w[a.weight];
        }).map((m) => (
          <div key={m.id} className={`bg-white dark:bg-[#2d2d30] border p-3 rounded group relative transition-all hover:border-gray-300 dark:hover:border-[#444] ${
            m.weight === 'high' ? 'border-yellow-500/30 shadow-[0_0_10px_rgba(234,179,8,0.05)]' : 'border-gray-200 dark:border-[#333]'
          }`}>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-tighter ${
                  m.category === 'preference' ? 'bg-blue-900/50 text-blue-300' :
                  m.category === 'architecture' ? 'bg-purple-900/50 text-purple-300' :
                  m.category === 'standard' ? 'bg-green-900/50 text-green-300' :
                  'bg-pink-900/50 text-pink-300'
                }`}>
                  {m.category}
                </span>
                {m.weight === 'high' && <Star size={10} className="text-yellow-500 fill-yellow-500" />}
                {m.content.startsWith('Learned:') && (
                  <span title="Adaptive Learning">
                    <Zap size={10} className="text-pink-400" />
                  </span>
                )}
              </div>
              <button 
                onClick={() => handleDelete(m.id)}
                className="opacity-0 group-hover:opacity-100 text-gray-500 dark:text-[#858585] hover:text-red-500 dark:hover:text-red-400 transition-all"
              >
                <Trash2 size={12} />
              </button>
            </div>
            <p className="text-xs text-gray-700 dark:text-[#cccccc] leading-relaxed font-mono">
              {m.content.startsWith('Learned:') ? (
                <span className="opacity-50 italic">{m.content}</span>
              ) : (
                m.content
              )}
            </p>
          </div>
        ))}
        {memories.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center opacity-20 text-center py-10 text-gray-500 dark:text-inherit">
            <Zap size={32} className="mb-2" />
            <p className="text-xs text-gray-500 dark:text-inherit">Neutral Sandbox. Indexing offline.</p>
          </div>
        )}
      </div>

      <div className="mt-4 p-3 bg-blue-900/10 border border-blue-900/20 rounded">
        <div className="flex items-center gap-1 text-blue-400 font-bold text-[10px] mb-1">
          <span title="Adaptive Engine Information">
            <Info size={10} />
          </span> ADAPTIVE ENGINE
        </div>
        <p className="text-[11px] text-gray-500 dark:text-[#858585] leading-snug">
          Neural weighting is active. The engine automatically promotes patterns discovered during refactor operations.
        </p>
      </div>
    </div>
  );
};

export default MemoryPanel;
