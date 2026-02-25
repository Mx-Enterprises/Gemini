
import React, { useState, useMemo } from 'react';
import { Search, CaseSensitive, Regex, Type, ChevronRight, FileCode, X, Filter, ChevronDown, ReplaceAll, Trash2 } from 'lucide-react';
import { FileSystemItem, SearchMatch } from '../types';

interface SearchPanelProps {
  files: FileSystemItem[];
  onSelectMatch: (fileId: string, line: number) => void;
  onReplace?: (fileId: string, newContent: string) => void;
}

const SearchPanel: React.FC<SearchPanelProps> = ({ files, onSelectMatch, onReplace }) => {
  const [query, setQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [isReplaceOpen, setIsReplaceOpen] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [includePattern, setIncludePattern] = useState('');
  const [excludePattern, setExcludePattern] = useState('');
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // Compute search matches based on current filters and query
  const results = useMemo(() => {
    if (!query || query.length < 1) return [];
    
    const matches: SearchMatch[] = [];
    const searchFiles = files.filter(f => {
      if (f.type !== 'file') return false;
      const matchesInclude = !includePattern || f.name.toLowerCase().includes(includePattern.toLowerCase());
      const matchesExclude = excludePattern && f.name.toLowerCase().includes(excludePattern.toLowerCase());
      return matchesInclude && !matchesExclude;
    });

    let regex: RegExp;
    try {
      let pattern = useRegex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (wholeWord) pattern = `\\b${pattern}\\b`;
      regex = new RegExp(pattern, caseSensitive ? 'g' : 'gi');
    } catch (e) {
      return [];
    }

    searchFiles.forEach(file => {
      const lines = (file.content || '').split('\n');
      lines.forEach((lineText, lineIdx) => {
        let match;
        // Reset lastIndex for safety
        regex.lastIndex = 0;
        while ((match = regex.exec(lineText)) !== null) {
          matches.push({
            fileId: file.id,
            fileName: file.name,
            line: lineIdx + 1,
            text: lineText,
            index: match.index,
            length: match[0].length
          });
          if (!regex.global) break;
        }
      });
    });

    return matches;
  }, [query, useRegex, caseSensitive, wholeWord, files, includePattern, excludePattern]);

  // Group matches by file for cleaner display
  const groupedResults = useMemo(() => {
    const groups: Record<string, { name: string; matches: SearchMatch[] }> = {};
    results.forEach(m => {
      if (!groups[m.fileId]) groups[m.fileId] = { name: m.fileName, matches: [] };
      groups[m.fileId].matches.push(m);
    });
    return Object.entries(groups);
  }, [results]);

  // Global replace functionality
  const handleReplaceAll = () => {
    if (!onReplace || !query) return;

    let regex: RegExp;
    try {
      let pattern = useRegex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (wholeWord) pattern = `\\b${pattern}\\b`;
      regex = new RegExp(pattern, caseSensitive ? 'g' : 'gi');
    } catch (e) {
      return;
    }

    const filesToUpdate = new Set(results.map(r => r.fileId));
    
    filesToUpdate.forEach(fileId => {
      const file = files.find(f => f.id === fileId);
      if (file && file.content) {
        const newContent = file.content.replace(regex, replaceQuery);
        onReplace(fileId, newContent);
      }
    });
  };

  // Helper to render highlighted match text
  const highlightMatch = (text: string, index: number, length: number) => {
    const before = text.substring(0, index);
    const match = text.substring(index, index + length);
    const after = text.substring(index + length);
    
    return (
      <span className="truncate block">
        {before}
        <mark className="bg-yellow-500/40 text-white rounded-sm px-0.5">{match}</mark>
        {after}
      </span>
    );
  };

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#252526] text-gray-800 dark:text-[#cccccc] select-none">
      <div className="p-4 border-b border-gray-200 dark:border-[#1a1a1a] bg-gray-200 dark:bg-[#1e1e1e]/50">
        <div className="flex items-center gap-2 mb-4">
          <button 
            onClick={() => setIsReplaceOpen(!isReplaceOpen)}
            className={`p-1 hover:bg-gray-300 dark:hover:bg-[#3c3c3c] rounded transition-transform ${isReplaceOpen ? 'rotate-90' : ''}`}
          >
            <ChevronRight size={14} />
          </button>
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-[#969696] flex items-center gap-2 flex-grow">
            SEARCH & REPLACE
          </h2>
          <button 
            onClick={() => { setQuery(''); setReplaceQuery(''); }}
            className="p-1 hover:bg-gray-300 dark:hover:bg-[#3c3c3c] rounded text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white"
            title="Clear Search"
          >
            <Trash2 size={12} />
          </button>
        </div>

        <div className="space-y-2">
          {/* Search Input */}
          <div className="relative group">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search patterns..."
              className="w-full bg-gray-200 dark:bg-[#3c3c3c] border border-gray-300 dark:border-[#3c3c3c] focus:border-blue-500 outline-none text-xs p-2 rounded pr-24 font-mono"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
              <button 
                onClick={() => setCaseSensitive(!caseSensitive)}
                className={`p-1 rounded hover:bg-gray-300 dark:hover:bg-[#4c4c4c] transition-colors ${caseSensitive ? 'text-blue-500 bg-blue-500/10' : 'text-gray-500 dark:text-[#858585]'}`}
                title="Match Case (Ab)"
              >
                <CaseSensitive size={14} />
              </button>
              <button 
                onClick={() => setWholeWord(!wholeWord)}
                className={`p-1 rounded hover:bg-gray-300 dark:hover:bg-[#4c4c4c] transition-colors ${wholeWord ? 'text-blue-500 bg-blue-500/10' : 'text-gray-500 dark:text-[#858585]'}`}
                title="Match Whole Word ([ ])"
              >
                <Type size={14} />
              </button>
              <button 
                onClick={() => setUseRegex(!useRegex)}
                className={`p-1 rounded hover:bg-gray-300 dark:hover:bg-[#4c4c4c] transition-colors ${useRegex ? 'text-blue-500 bg-blue-500/10' : 'text-gray-500 dark:text-[#858585]'}`}
                title="Use Regular Expression (.*)"
              >
                <Regex size={14} />
              </button>
            </div>
          </div>

          {/* Replace Input */}
          {isReplaceOpen && (
            <div className="flex gap-2 animate-in slide-in-from-top-1 duration-200">
              <div className="relative group flex-grow">
                <input
                  value={replaceQuery}
                  onChange={(e) => setReplaceQuery(e.target.value)}
                  placeholder="Replace with..."
                  className="w-full bg-gray-200 dark:bg-[#3c3c3c] border border-gray-300 dark:border-[#3c3c3c] focus:border-blue-500 outline-none text-xs p-2 rounded font-mono"
                />
              </div>
              <button 
                onClick={handleReplaceAll}
                disabled={results.length === 0}
                className="p-2 bg-gray-300 dark:bg-[#3c3c3c] hover:bg-blue-600 hover:text-white text-gray-500 dark:text-[#858585] rounded transition-all disabled:opacity-30 disabled:hover:bg-gray-300 dark:disabled:hover:bg-[#3c3c3c]"
                title="Replace All"
              >
                <ReplaceAll size={14} />
              </button>
            </div>
          )}

          {/* Details / Filtering */}
          <button 
            onClick={() => setIsDetailsOpen(!isDetailsOpen)}
            className="flex items-center gap-1.5 text-[10px] text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white transition-colors"
          >
            {isDetailsOpen ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
            {isDetailsOpen ? 'HIDE FILTERS' : 'SHOW FILTERS'}
          </button>

          {isDetailsOpen && (
            <div className="space-y-2 animate-in slide-in-from-top-1 duration-200">
              <div className="flex items-center gap-2 bg-[#1e1e1e] p-1.5 rounded border border-[#333]">
                <Filter size={12} className="text-gray-500 dark:text-[#858585]" />
                <input
                  value={includePattern}
                  onChange={(e) => setIncludePattern(e.target.value)}
                  placeholder="files to include (e.g. .ts)"
                  className="bg-transparent border-none outline-none text-[10px] flex-grow font-mono"
                />
              </div>
              <div className="flex items-center gap-2 bg-white dark:bg-[#1e1e1e] p-1.5 rounded border border-gray-200 dark:border-[#333]">
                <X size={12} className="text-red-500/50" />
                <input
                  value={excludePattern}
                  onChange={(e) => setExcludePattern(e.target.value)}
                  placeholder="files to exclude"
                  className="bg-transparent border-none outline-none text-[10px] flex-grow font-mono"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex-grow overflow-y-auto custom-scrollbar">
        {groupedResults.length === 0 && query && (
          <div className="p-8 text-center text-gray-500 dark:text-[#858585] text-xs">
            No results found for "{query}"
          </div>
        )}
        
        {groupedResults.map(([fileId, group]) => (
          <div key={fileId} className="border-b border-gray-200 dark:border-[#1a1a1a]">
            <div className="flex items-center gap-2 px-4 py-2 bg-gray-200/30 dark:bg-[#2d2d30]/30 hover:bg-gray-200/50 dark:hover:bg-[#2d2d30]/50 cursor-pointer group">
              <ChevronRight size={14} className="text-gray-500 dark:text-[#858585]" />
              <FileCode size={14} className="text-blue-400" />
              <span className="text-[11px] font-medium truncate">{group.name}</span>
              <span className="ml-auto text-[10px] bg-gray-300 dark:bg-[#3c3c3c] text-gray-500 dark:text-[#858585] px-1.5 rounded-full group-hover:text-gray-800 dark:group-hover:text-white">
                {group.matches.length}
              </span>
            </div>
            <div className="flex flex-col">
              {group.matches.map((match, i) => (
                <div 
                  key={i}
                  onClick={() => onSelectMatch(match.fileId, match.line)}
                  className="flex items-center gap-4 py-1.5 px-8 hover:bg-gray-200 dark:hover:bg-[#2a2d2e] cursor-pointer text-[11px] font-mono border-l-2 border-transparent hover:border-blue-500"
                >
                  <span className="text-gray-500 dark:text-[#858585] w-6 text-right shrink-0">{match.line}</span>
                  <div className="truncate text-gray-800 dark:text-[#cccccc]">
                    {highlightMatch(match.text, match.index, match.length)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SearchPanel;
