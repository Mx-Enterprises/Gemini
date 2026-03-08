import React, { useState } from 'react';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { BookOpen, ArrowRight, Loader2, Save, X, Globe, Library } from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { geminiService } from '../services/geminiService';
import { MODULE_THEMES } from '../config/themes';
import { notificationService } from '../services/notificationService';
import { FileSystemItem } from '../types';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type NexusMode = 'curriculum' | 'resources' | 'synthesis' | 'principles';

interface KnowledgeNexusProps {
  files?: FileSystemItem[];
  onSelectFile?: (id: string) => void;
  onCreateFile?: (name: string, content: string) => void;
}

export default function KnowledgeNexus({ files = [], onSelectFile, onCreateFile }: KnowledgeNexusProps) {
  const [activeMode, setActiveMode] = useState<NexusMode>('curriculum');
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const theme = MODULE_THEMES[activeMode];

  const handleSearch = async () => {
    if (!query.trim()) return;
    setIsSearching(true);
    setResult(null);

    try {
      let userPrompt = '';

      if (activeMode === 'curriculum') {
        userPrompt = `
        Create a "Zero-to-Hero" learning curriculum for: "${query}".
        
        Structure the response into three distinct tiers:
        1. **Beginner (The Foundation)**: Core concepts, first principles, and basic terminology.
        2. **Intermediate (The Practitioner)**: Practical application, tools, and common workflows.
        3. **Advanced (The Master)**: Edge cases, optimization, and expert-level strategies.
        
        For each tier, suggest specific topics to study and potential projects.
        `;
      } else if (activeMode === 'resources') {
        userPrompt = `
        Curate a list of high-quality, FREE, and OPEN-SOURCE resources for learning about: "${query}".
        
        Prioritize:
        - Official Documentation
        - GitHub Repositories
        - Free Courses (e.g., MIT OpenCourseWare, freeCodeCamp)
        - Community Wikis
        
        Format as a structured list with links and brief descriptions of why each resource is valuable.
        `;
      } else if (activeMode === 'synthesis') {
        userPrompt = `
        Provide a bias-free synthesis of the topic: "${query}".
        
        Directives:
        1. Present multiple viewpoints on the topic.
        2. Outline key arguments for each perspective.
        3. Explain the underlying context and history.
        4. Avoid taking a definitive stance or showing preference.
        5. Conclude with a summary of the consensus (if any) and the main points of contention.
        `;
      } else if (activeMode === 'principles') {
        userPrompt = `
        Explain the concept of "${query}" from first principles.
        
        Directives:
        1. Break the concept down to its fundamental truths / axioms.
        2. Build up the explanation from these basics.
        3. Avoid analogies if possible, or use them only after the core concept is explained.
        4. Focus on the 'why' and 'how' at the most basic level.
        `;
      }

      // Enable Google Search grounding for up-to-date knowledge
      const response = await geminiService.generateContent(userPrompt, 'nexus', [], true);
      setResult(response);
    } catch (error: unknown) {
      console.error("Nexus search failed", error);
      setResult(`Error accessing the Nexus: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSave = () => {
    if (!result || !onCreateFile) return;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `nexus_${activeMode}_${query.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${timestamp}.md`;
    onCreateFile(filename, result);
    notificationService.add('File Saved', `${filename} saved to workspace.`, 'success');
  };

  const savedArticles = files.filter(f => f.name.startsWith('nexus_') && f.type === 'file');

  return (
    <div className="h-full flex flex-col bg-[#1e1e1e] text-gray-300 font-sans overflow-hidden">
      {/* Header */}
      <div className={cn("h-14 border-b flex items-center px-6 justify-between select-none", theme.border, theme.bg)}>
        <div className="flex items-center gap-3">
          <theme.icon className={cn("w-6 h-6", theme.text)} />
          <h1 className="text-lg font-bold tracking-tight text-white uppercase">{theme.label}</h1>
        </div>
        <div className="flex gap-2">
          {(['curriculum', 'resources', 'synthesis', 'principles'] as NexusMode[]).map((mode) => (
            <button 
              key={mode}
              onClick={() => setActiveMode(mode)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all", 
                activeMode === mode 
                  ? cn(MODULE_THEMES[mode].bg, MODULE_THEMES[mode].text, "border", MODULE_THEMES[mode].border) 
                  : "hover:bg-white/5 text-gray-500"
              )}
            >
              {MODULE_THEMES[mode].label.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-grow flex overflow-hidden relative">
        
        {/* Sidebar for saved knowledge */}
        <div className="w-64 border-r border-[#333] bg-[#1a1a1a] flex flex-col shrink-0">
          <div className="p-4 border-b border-[#333] flex items-center gap-2">
            <Library size={16} className="text-blue-400" />
            <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Saved Knowledge</h2>
          </div>
          <div className="flex-grow overflow-y-auto custom-scrollbar p-2 space-y-1">
            {savedArticles.map(file => (
              <button
                key={file.id}
                onClick={() => onSelectFile && onSelectFile(file.id)}
                className="w-full text-left px-3 py-2 rounded-md hover:bg-[#333] text-sm text-gray-300 truncate transition-colors flex items-center gap-2"
                title={file.name}
              >
                <BookOpen size={14} className="text-gray-500 shrink-0" />
                <span className="truncate">{file.name.replace('nexus_', '').replace('.md', '').replace(/_/g, ' ')}</span>
              </button>
            ))}
            {savedArticles.length === 0 && (
              <div className="p-4 text-center text-xs text-gray-500">
                No saved knowledge yet. Search and save to build your library.
              </div>
            )}
          </div>
        </div>

        {/* Search Area */}
        <div className="flex-grow flex flex-col overflow-hidden relative">
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-5 pointer-events-none" />
          
          <div className="max-w-4xl mx-auto w-full p-8 flex flex-col h-full">
            {/* Search Input */}
            <div className="relative mb-8">
              <input 
                type="text" 
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder={
                  activeMode === 'curriculum' ? "What do you want to master?" : 
                  activeMode === 'resources' ? "What resources are you looking for?" :
                  activeMode === 'synthesis' ? "What topic needs unbiased analysis?" :
                  "What concept needs first-principles breakdown?"
                }
                className="w-full bg-[#252526] border border-[#333] rounded-xl px-6 py-4 pr-32 text-lg text-white placeholder-gray-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all shadow-2xl"
              />
              <div className="absolute right-14 top-3 flex items-center gap-2">
                <div className="flex items-center gap-1 text-xs text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded border border-emerald-500/20" title="Live Web Search Enabled">
                  <Globe size={14} />
                  <span>Live</span>
                </div>
                {query && (
                  <button 
                    onClick={() => setQuery('')}
                    className="p-1 text-gray-500 hover:text-white transition-colors"
                  >
                    <X size={20} />
                  </button>
                )}
              </div>
              <button 
                onClick={handleSearch}
                disabled={isSearching || !query.trim()}
                className="absolute right-3 top-3 p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSearching ? <Loader2 size={20} className="animate-spin" /> : <ArrowRight size={20} />}
              </button>
            </div>

            {/* Results Area */}
            <div className="flex-grow overflow-y-auto custom-scrollbar relative">
              {!result && !isSearching && (
                <div className="flex flex-col items-center justify-center h-full text-gray-600 opacity-50">
                  <BookOpen size={64} className="mb-6" />
                  <p className="text-sm uppercase tracking-widest font-bold">Knowledge Nexus Awaiting Query</p>
                  <p className="text-xs mt-2 max-w-md text-center">Enter a topic above to generate a comprehensive guide. The Nexus uses live web search to ensure information is up-to-date.</p>
                </div>
              )}

              {isSearching && (
                 <div className="flex flex-col items-center justify-center h-full">
                    <div className="relative w-24 h-24">
                      <div className="absolute inset-0 border-4 border-blue-500/20 rounded-full animate-ping" />
                      <div className="absolute inset-2 border-4 border-blue-500/40 rounded-full animate-pulse" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Loader2 size={32} className="animate-spin text-blue-400" />
                      </div>
                    </div>
                    <p className="mt-8 text-xs font-mono text-blue-400 animate-pulse">Searching the Web & Synthesizing...</p>
                 </div>
              )}

              {result && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#252526] border border-[#333] rounded-xl p-8 shadow-2xl relative group"
                >
                  {onCreateFile && (
                    <button 
                      onClick={handleSave}
                      className="absolute top-4 right-4 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-all z-10 flex items-center gap-2 text-sm font-medium"
                      title="Save to Library"
                    >
                      <Save size={16} /> Save to Library
                    </button>
                  )}
                  <div className="markdown-body text-gray-300 leading-relaxed mt-4">
                    <ReactMarkdown
                      components={{
                        code({inline, className, children, ...props}: React.HTMLAttributes<HTMLElement> & { inline?: boolean }) {
                          const match = /language-(\w+)/.exec(className || '')
                          return !inline && match ? (
                            <SyntaxHighlighter
                              {...props}
                              style={vscDarkPlus as Record<string, React.CSSProperties>}
                              language={match[1]}
                              PreTag="div"
                            >
                              {String(children).replace(/\n$/, '')}
                            </SyntaxHighlighter>
                          ) : (
                            <code {...props} className={className}>
                              {children}
                            </code>
                          )
                        }
                      }}
                    >
                      {result}
                    </ReactMarkdown>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
