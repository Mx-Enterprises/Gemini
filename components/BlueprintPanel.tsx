
import React, { useMemo } from 'react';
import { LayoutGrid, FileCode, Folder, ChevronRight, Zap, Target, BookOpen } from 'lucide-react';
import { FileSystemItem } from '../types';

interface BlueprintPanelProps {
  files: FileSystemItem[];
  onSelectFile: (id: string) => void;
}

const BlueprintPanel: React.FC<BlueprintPanelProps> = ({ files, onSelectFile }) => {
  const rootItems = useMemo(() => files.filter(f => f.parentId === null), [files]);

  const renderNode = (item: FileSystemItem, depth: number = 0) => {
    const children = files.filter(f => f.parentId === item.id);
    const isFolder = item.type === 'folder';

    return (
      <div key={item.id} className="flex flex-col relative">
        <div 
          onClick={() => !isFolder && onSelectFile(item.id)}
          className={`group flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer mb-2 ${
            isFolder 
              ? 'bg-[#252526] border-[#333] hover:border-[#555]' 
              : 'bg-[#1e1e1e] border-[#333] hover:border-blue-500 hover:shadow-[0_0_15px_rgba(59,130,246,0.2)]'
          }`}
          style={{ marginLeft: `${depth * 24}px` }}
        >
          <div className={`p-1.5 rounded-lg ${isFolder ? 'bg-blue-500/10 text-blue-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
            {isFolder ? <Folder size={14} /> : <FileCode size={14} />}
          </div>
          <div className="flex-grow">
            <div className="text-[11px] font-bold text-[#e1e1e1] flex items-center justify-between">
              {item.name}
              {!isFolder && <Zap size={10} className="text-[#333] group-hover:text-blue-500 transition-colors" />}
            </div>
            {isFolder && (
                <div className="text-[9px] text-[#666] uppercase font-bold tracking-tighter mt-0.5">{children.length} MODULES</div>
            )}
          </div>
        </div>
        {children.length > 0 && (
          <div className="flex flex-col">
            <div 
              className="absolute left-[-12px] top-[-10px] bottom-6 w-px bg-[#333]" 
              style={{ left: `${depth * 24 + 16}px` }} 
            />
            {children.map(child => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] p-4 overflow-hidden select-none">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#969696] flex items-center gap-3">
          <LayoutGrid size={16} className="text-emerald-400" /> SYNAPSE BLUEPRINT
        </h2>
        <div className="flex gap-4">
             <div className="flex items-center gap-1 text-[9px] font-bold text-[#444] uppercase"><div className="w-1.5 h-1.5 rounded-full bg-blue-500" /> Container</div>
             <div className="flex items-center gap-1 text-[9px] font-bold text-[#444] uppercase"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Module</div>
        </div>
      </div>

      <div className="flex-grow overflow-y-auto custom-scrollbar pr-2 pb-20">
        <div className="bg-[#252526] border border-[#333] rounded-2xl p-4 mb-6">
          <h3 className="text-[10px] font-bold text-white uppercase tracking-widest mb-2 flex items-center gap-2">
            <Zap size={12} className="text-blue-400" /> How to use Synapse
          </h3>
          <p className="text-[10px] text-[#858585] leading-relaxed">
            The Synapse Blueprint visualizes your project's neural architecture. 
            <br/><br/>
            • <b>Blue Nodes</b> represent containers and folders.
            <br/>
            • <b>Emerald Nodes</b> represent individual modules and files.
            <br/>
            • Click any module to open it in the primary editor.
            <br/>
            • Use the <b>Optimize Graph</b> button below to re-calculate neural weights.
          </p>
        </div>
        <div className="relative">
             <div className="grid grid-cols-1 gap-4">
                {rootItems.map(item => renderNode(item))}
             </div>
        </div>
      </div>

      <div className="absolute bottom-6 left-6 right-6 p-4 bg-[#252526] border border-[#333] rounded-2xl shadow-2xl flex items-center justify-between z-20">
           <div className="flex items-center gap-3">
               <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                    <Target size={20} />
               </div>
               <div>
                   <h3 className="text-xs font-bold text-white uppercase tracking-wider">System Mapping</h3>
                   <p className="text-[10px] text-[#858585]">Awaiting codebase evolution...</p>
               </div>
           </div>
           <div className="flex gap-2">
               <button 
                 onClick={() => {
                   const docFile = files.find(f => f.name === 'NeuralSynapseIndex.md');
                   if (docFile) onSelectFile(docFile.id);
                 }}
                 className="px-4 py-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded-lg text-[10px] font-bold border border-blue-500/20 transition-all uppercase tracking-widest flex items-center gap-2"
               >
                 <BookOpen size={12} /> Index Docs
               </button>
               <button className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-[10px] font-bold text-white border border-white/10 transition-all uppercase tracking-widest">
                    Optimize Graph
               </button>
           </div>
      </div>
    </div>
  );
};

export default BlueprintPanel;
