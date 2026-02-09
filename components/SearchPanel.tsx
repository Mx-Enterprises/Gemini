
import React, { useState, useMemo } from 'react';
import { Search, CaseSensitive, Regex, Type, ChevronRight, FileCode, X, Filter } from 'lucide-react';
import { FileSystemItem, SearchMatch } from '../types';

interface SearchPanelProps {
  files: FileSystemItem[];
  onSelectMatch: (fileId: string, line: number) => void;
}

const SearchPanel: React.FC<SearchPanelProps> = ({ files, onSelectMatch }) => {
  const [query, setQuery] = useState('');
  const [useRegex, setUseRegex] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [includePattern, setIncludePattern] = useState('');

  const results = useMemo(() => {
    if (!query || query.length < 2) return [];
    
    const matches: SearchMatch[] = [];
    const searchFiles = files.filter(f => f.type === 'file' && (!includePattern || f.name.includes(includePattern)));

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
  }, [query, useRegex, caseSensitive, wholeWord, files, includePattern]);

  const groupedResults = useMemo(() => {
    const groups: Record<string, { name: string; matches: SearchMatch[] }> = {};
    results.forEach(m => {
      if (!groups[m.fileId]) groups[m.fileId] = { name: m.fileName, matches: [] };
      groups[m.fileId].matches.push(m);
    });
    return Object.entries(groups);
  }, [results]);

  return (
    <div className="flex flex-col h-full bg-[#252526] p-4 text-[#cccccc]">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#969696] flex items-center gap-2">
          <Search size={14} /> SEARCH
        </h2>
      </div>

      <div className="space-y-2 mb-4">
        <div className="relative group">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patterns..."
            className="w-full bg-[#3c3c3c] border border-[#3c3c3c] focus:border-blue-500 outline-none text-xs p-2 rounded pr-20"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
            <button 
              onClick={() => setCaseSensitive(!caseSensitive)}
              className={`p-1 rounded hover:bg-[#4c4c4c] transition-colors ${caseSensitive ? 'text-blue-400 bg-blue-500/10' : 'text-[#858585]'}`}
              title="Match Case"
            >
              <CaseSensitive size={14} />
            </button>
            <button 
              onClick={() => setUseRegex(!useRegex)}
              className={`p-1 rounded hover:bg-[#4c4c4c] transition-colors ${useRegex ? 'text-blue-400 bg-blue-500/10' : 'text-[#858585]'}`}
              title="Use Regular Expression"
            >
              <Regex size={14} />
            </button>
            <button 
              onClick={() => setWholeWord(!wholeWord)}
              className={`p-1 rounded hover:bg-[#4c4c4c] transition-colors ${wholeWord ? 'text-blue-400 bg-blue-500/10' : 'text-[#858585]'}`}
              title="Match Whole Word"
            >
              <Type size={14} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-[#1e1e1e] p-1.5 rounded border border-[#333]">
          <Filter size={12} className="text-[#858585]" />
          <input
            value={includePattern}
            onChange={(e) => setIncludePattern(e.target.value)}
            placeholder="files to include (e.g. *.tsx)"
            className="bg-transparent border-none outline-none text-[10px] flex-grow font-mono"
          />
        </div>
      </div>

      <div className="flex-grow overflow-y-auto custom-scrollbar">
        {groupedResults.length > 0 ? (
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-[#858585] uppercase mb-2">
              {results.length} results in {groupedResults.length} files
            </p>
            {groupedResults.map(([fileId, group]) => (
              <div key={fileId} className="group/file">
                <div className="flex items-center gap-2 py-1 px-1 hover:bg-[#2a2d2e] cursor-pointer rounded transition-colors text-xs font-medium">
                  <ChevronRight size={12} className="text-[#858585]" />
                  <FileCode size={14} className="text-blue-400" />
                  <span className="truncate">{group.name}</span>
                  <span className="ml-auto text-[10px] text-[#858585]">{group.matches.length}</span>
                </div>
                <div className="pl-6 space-y-0.5 mt-0.5">
                  {group.matches.map((match, idx) => (
                    <div 
                      key={idx}
                      onClick={() => onSelectMatch(match.fileId, match.line)}
                      className="py-1 px-2 hover:bg-[#2a2d2e] cursor-pointer rounded transition-colors flex flex-col"
                    >
                      <div className="text-[10px] font-mono text-white/80 truncate">
                        <span className="text-[#858585] mr-2">{match.line}:</span>
                        {match.text.trim()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : query.length >= 2 ? (
          <div className="flex flex-col items-center justify-center h-40 text-[#858585] opacity-50">
            <X size={32} />
            <span className="text-xs uppercase tracking-widest mt-2">No results</span>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default SearchPanel;
