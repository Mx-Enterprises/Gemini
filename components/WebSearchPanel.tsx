
import React, { useState } from 'react';
import { Globe, Search, ArrowRight, ExternalLink, Loader2, History, RotateCw, Newspaper, Wifi, Sparkles, Link } from 'lucide-react';
import { geminiService } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const WebSearchPanel: React.FC = () => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ text: string; sources: { title: string; uri: string }[] } | null>(null);
  const [history, setHistory] = useState<string[]>([]);

  const handleSearch = async (searchQuery: string) => {
    if (!searchQuery.trim() || loading) return;
    setLoading(true);
    setResult(null);
    setQuery(searchQuery);
    
    try {
      if (!history.includes(searchQuery)) {
        setHistory(prev => [searchQuery, ...prev].slice(0, 5));
      }
      const response = await geminiService.searchGrounding(searchQuery);
      setResult(response);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#252526] border-l border-gray-200 dark:border-[#333] w-full max-w-lg p-4 overflow-hidden">
      <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-[#969696] mb-6 flex items-center gap-2 select-none">
        <Globe size={14} className="text-blue-400" /> GLOBAL WEB MATRIX
      </h2>

      {/* Search Input Area */}
      <div className="bg-white dark:bg-[#1e1e1e] p-4 rounded-xl border border-gray-200 dark:border-[#333] shadow-lg mb-6">
        <div className="relative mb-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch(query)}
            placeholder="Search the live web..."
            className="w-full bg-gray-200 dark:bg-[#3c3c3c] text-gray-800 dark:text-white text-xs p-3 pl-9 rounded-lg outline-none border border-gray-300 dark:border-[#444] focus:border-blue-500 transition-colors placeholder:text-gray-500 dark:placeholder:text-[#666]"
          />
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-[#858585]" />
          
          <button 
            onClick={() => handleSearch(query)}
            disabled={loading || !query.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded transition-colors disabled:opacity-50"
          >
            {loading ? <Loader2 size={12} className="animate-spin" /> : <ArrowRight size={12} />}
          </button>
        </div>

        {/* History / Quick Chips */}
        {history.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {history.map((h, i) => (
              <button
                key={i}
                onClick={() => handleSearch(h)}
                className="flex items-center gap-1.5 px-2 py-1 rounded bg-gray-200 dark:bg-[#2d2d30] border border-gray-300 dark:border-[#333] hover:border-gray-400 dark:hover:border-[#555] text-[10px] text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-[#ccc] transition-colors truncate max-w-[150px]"
              >
                <History size={10} />
                <span className="truncate">{h}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Area */}
      <div className="flex-grow overflow-y-auto custom-scrollbar pr-1">
        {loading ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-[#444] space-y-4">
            <div className="relative">
               <Globe size={48} className="animate-pulse text-blue-900" />
               <Loader2 size={24} className="absolute inset-0 m-auto animate-spin text-blue-500" />
            </div>
            <p className="text-[10px] uppercase tracking-widest animate-pulse">Scanning Neural Uplink...</p>
          </div>
        ) : result ? (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Answer Card */}
            <div className="bg-white dark:bg-[#1e1e1e] p-5 rounded-xl border border-gray-200 dark:border-[#333] mb-4 shadow-xl">
               <div className="flex items-center gap-2 mb-3 text-blue-400 text-[10px] font-bold uppercase tracking-widest">
                  <Sparkles size={12} /> Intelligence Summary
               </div>
               <div className="prose prose-sm max-w-none text-[12px] leading-relaxed text-gray-700 dark:text-[#ccc]">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {result.text}
                  </ReactMarkdown>
               </div>
            </div>

            {/* Sources Card */}
            {result.sources.length > 0 && (
              <div className="bg-white dark:bg-[#1e1e1e] p-4 rounded-xl border border-gray-200 dark:border-[#333]">
                <div className="flex items-center gap-2 mb-3 text-gray-500 dark:text-[#858585] text-[10px] font-bold uppercase tracking-widest">
                   <Link size={12} /> Grounding Sources
                </div>
                <div className="space-y-2">
                  {result.sources.map((source, i) => (
                    <a 
                      key={i} 
                      href={source.uri} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-2 rounded bg-gray-100 dark:bg-[#252526] hover:bg-gray-200 dark:hover:bg-[#2d2d30] border border-transparent hover:border-gray-300 dark:hover:border-[#444] transition-all group"
                    >
                      <div className="w-6 h-6 rounded bg-gray-200 dark:bg-[#333] flex items-center justify-center text-gray-500 dark:text-[#666] shrink-0">
                         <Newspaper size={12} />
                      </div>
                      <div className="flex-grow min-w-0">
                         <div className="text-[11px] font-bold text-blue-400 truncate group-hover:text-blue-300 transition-colors">
                            {source.title}
                         </div>
                         <div className="text-[9px] text-gray-500 dark:text-[#666] truncate">{source.uri}</div>
                      </div>
                      <ExternalLink size={12} className="text-gray-400 dark:text-[#444] group-hover:text-gray-600 dark:group-hover:text-[#858585]" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-[#444] opacity-40">
            <Wifi size={48} className="mb-4" />
            <p className="text-[10px] uppercase tracking-[0.2em]">Uplink Ready</p>
          </div>
        )}
      </div>

      <div className="mt-4 p-3 bg-blue-500/5 border border-blue-500/10 rounded-lg flex items-start gap-3">
          <Globe size={14} className="text-blue-500/50 mt-0.5" />
          <div className="text-[10px] text-gray-500 dark:text-[#666] leading-relaxed">
             <strong className="text-blue-500 dark:text-blue-400">Gemini 3 Flash</strong> Grounding is active. 
             Results are synthesized in real-time from live web indices.
          </div>
      </div>
    </div>
  );
};

export default WebSearchPanel;
