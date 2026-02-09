
import React, { useState, useEffect } from 'react';
import ActivityBar from './components/ActivityBar';
import Editor from './components/Editor';
import ChatPanel from './components/ChatPanel';
import ImageEditorPanel from './components/ImageEditorPanel';
import MemoryPanel from './components/MemoryPanel';
import GitPanel from './components/GitPanel';
import FileExplorer from './components/FileExplorer';
import SearchPanel from './components/SearchPanel';
import Terminal from './components/Terminal';
import { SidebarTab, FileSystemItem, File, RemoteCursor } from './types';
// Added Sparkles for the landing screen.
import { Terminal as TermIcon, Brain, RefreshCw, Activity, Zap, Users, Share2, Circle, Sparkles } from 'lucide-react';
import { geminiService } from './services/geminiService';
import { memoryService } from './services/memoryService';
import { collaborationService } from './services/collaborationService';

const INITIAL_FS: FileSystemItem[] = [
  {
    id: '1',
    name: 'main.tsx',
    type: 'file',
    parentId: null,
    language: 'typescript',
    content: `// Peak Architectural Logic\nimport { heavyLogic } from './utils';\n\nasync function handleRequest(id: number) {\n  // Adaptive execution monitor\n  console.log("Kernel processing request:", id);\n  const result = await heavyLogic(id);\n  return { status: "success", payload: result };\n}`
  },
  {
    id: '2',
    name: 'utils.ts',
    type: 'file',
    parentId: null,
    language: 'typescript',
    content: `// Computation Core\nexport async function heavyLogic(val: number): Promise<number> {\n  // Optimized floating point simulation\n  return val * Math.PI * Math.E;\n}`
  },
  {
    id: 'f1',
    name: 'components',
    type: 'folder',
    parentId: null
  },
  {
    id: 'f1-1',
    name: 'Header.tsx',
    type: 'file',
    parentId: 'f1',
    language: 'typescript',
    content: `export const Header = () => <header>Gemini Pro Engine</header>;`
  }
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SidebarTab>('explorer');
  const [fileSystem, setFileSystem] = useState<FileSystemItem[]>(INITIAL_FS);
  const [activeFileId, setActiveFileId] = useState<string | null>('1');
  const [isTerminalOpen, setIsTerminalOpen] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Mandatory API Key selection state for high-quality models (Gemini 3 Pro series)
  const [hasKey, setHasKey] = useState<boolean | null>(null);

  useEffect(() => {
    // Check for an existing API key selection on mount.
    const checkKey = async () => {
      if ((window as any).aistudio && (window as any).aistudio.hasSelectedApiKey) {
        const selected = await (window as any).aistudio.hasSelectedApiKey();
        setHasKey(selected);
      } else {
        // Assume key is present or not required if aistudio helper is missing.
        setHasKey(true);
      }
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    if ((window as any).aistudio && (window as any).aistudio.openSelectKey) {
      await (window as any).aistudio.openSelectKey();
      // Assume success after triggering the selection to avoid race conditions.
      setHasKey(true);
    }
  };

  // Collaboration State
  const [isCollabActive, setIsCollabActive] = useState(false);
  const [remoteCursors, setRemoteCursors] = useState<RemoteCursor[]>([]);

  useEffect(() => {
    const unsub = collaborationService.onMessage((msg) => {
      if (msg.type === 'content_change' && isCollabActive) {
        setFileSystem(prev => prev.map(f => f.id === msg.fileId ? { ...f, content: msg.content } : f));
      } else if (msg.type === 'cursor_move' && isCollabActive) {
        setRemoteCursors(prev => {
          const others = prev.filter(c => c.id !== msg.cursor.id);
          return [...others, msg.cursor];
        });
      }
    });
    return unsub;
  }, [isCollabActive]);

  const currentFileItem = fileSystem.find(f => f.id === activeFileId && f.type === 'file');

  const projectFiles: File[] = fileSystem
    .filter(item => item.type === 'file')
    .map(item => ({
      id: item.id,
      name: item.name,
      content: item.content || '',
      language: item.language || 'typescript'
    }));

  const updateFileContent = (newContent: string) => {
    if (!activeFileId) return;
    setFileSystem(prev => prev.map(f => f.id === activeFileId ? { ...f, content: newContent } : f));
    if (isCollabActive) {
      collaborationService.broadcastContent(activeFileId, newContent);
    }
  };

  const handleApplyCode = (code: string) => {
    updateFileContent(code);
    setActiveTab('explorer');
  };

  const handleCreateItem = (type: 'file' | 'folder', parentId: string | null) => {
    const name = type === 'file' ? 'new_file.tsx' : 'new_folder';
    const newItem: FileSystemItem = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      type,
      parentId,
      language: type === 'file' ? 'typescript' : undefined,
      content: type === 'file' ? '// Start typing...' : undefined
    };
    setFileSystem(prev => [...prev, newItem]);
    if (type === 'file') setActiveFileId(newItem.id);
  };

  const handleDeleteItem = (id: string) => {
    const toDelete = new Set([id]);
    const findChildren = (pid: string) => {
      fileSystem.forEach(item => {
        if (item.parentId === pid) {
          toDelete.add(item.id);
          if (item.type === 'folder') findChildren(item.id);
        }
      });
    };
    findChildren(id);
    setFileSystem(prev => prev.filter(item => !toDelete.has(item.id)));
    if (activeFileId && toDelete.has(activeFileId)) setActiveFileId(null);
  };

  const handleRenameItem = (id: string, newName: string) => {
    setFileSystem(prev => prev.map(item => item.id === id ? { ...item, name: newName } : item));
  };

  const handleSelectSearchMatch = (fileId: string, line: number) => {
    setActiveFileId(fileId);
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const summary = await geminiService.analyzeProject(projectFiles);
      if (summary) {
        memoryService.saveMemory({ category: 'architecture', content: summary, weight: 'high' });
      }
    } catch (e: any) {
      // Re-prompt for API key if model access fails.
      if (e.message?.includes('Requested entity was not found.')) {
        await (window as any).aistudio.openSelectKey();
      }
      console.error(e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Mandatory Landing Screen for API Key Selection per GenAI Guidelines.
  if (hasKey === false) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#1e1e1e] text-white p-8 text-center">
        <div className="mb-8 p-4 bg-blue-500/10 rounded-full">
           <Sparkles size={48} className="text-blue-500 animate-pulse" />
        </div>
        <h1 className="text-2xl font-bold mb-4 uppercase tracking-[0.4em] text-white">Gemini Studio Pro</h1>
        <p className="text-[#858585] mb-8 max-w-md text-sm leading-relaxed font-mono">
          High-fidelity vision and reasoning models require an authenticated API key from a paid project.
        </p>
        <button 
          onClick={handleSelectKey}
          className="bg-[#007acc] hover:bg-blue-600 px-10 py-3 rounded-lg font-bold text-sm transition-all shadow-2xl shadow-blue-500/20 border border-blue-400/30"
        >
          SELECT PAID API KEY
        </button>
        <a 
          href="https://ai.google.dev/gemini-api/docs/billing" 
          target="_blank" 
          rel="noopener noreferrer"
          className="mt-8 text-[10px] text-blue-400 hover:underline uppercase tracking-[0.2em] opacity-50 hover:opacity-100 transition-opacity"
        >
          Learn about Billing & Quotas
        </a>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-[#1e1e1e] text-[#cccccc] overflow-hidden select-none">
      {/* Title Bar */}
      <div className="h-8 bg-[#3c3c3c] flex items-center justify-between px-4 text-[11px] font-medium border-b border-[#252526]">
        <div className="flex items-center gap-2">
          <div className="bg-[#007acc] px-1.5 rounded-sm text-white font-bold text-[9px] shadow-[0_0_8px_rgba(0,122,204,0.5)]">GSC PRO</div>
          <span className="opacity-50 tracking-[0.2em] font-mono">{currentFileItem?.name.toUpperCase() || 'NO FILE'}</span>
          {isCollabActive && (
            <div className="ml-4 flex items-center gap-2 px-2 py-0.5 bg-green-500/10 border border-green-500/20 rounded-full text-green-400 font-bold text-[9px]">
              <Users size={10} /> LIVE SHARE ACTIVE
            </div>
          )}
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-blue-400 font-bold tracking-tighter mr-2">
            <Activity size={12} className="animate-pulse" />
            <span className="font-mono uppercase">Sync Matrix: OK</span>
          </div>
          <button onClick={handleAnalyze} disabled={isAnalyzing} className="flex items-center gap-1.5 text-pink-400 hover:text-pink-300 disabled:opacity-50 transition-colors">
            {isAnalyzing ? <RefreshCw size={12} className="animate-spin" /> : <Brain size={12} />}
            <span className="font-mono">NEURAL SCAN</span>
          </button>
        </div>
      </div>

      <div className="flex-grow flex overflow-hidden">
        <ActivityBar activeTab={activeTab} setActiveTab={setActiveTab} />

        {/* Sidebar Container */}
        <div className="w-64 h-full bg-[#252526] flex flex-col border-r border-[#1e1e1e] overflow-hidden">
          {activeTab === 'explorer' && (
            <FileExplorer 
              items={fileSystem}
              activeFileId={activeFileId}
              onSelectFile={setActiveFileId}
              onCreateItem={handleCreateItem}
              onDeleteItem={handleDeleteItem}
              onRenameItem={handleRenameItem}
            />
          )}
          {activeTab === 'search' && (
            <SearchPanel 
              files={fileSystem} 
              onSelectMatch={handleSelectSearchMatch} 
            />
          )}
          {activeTab === 'memory' && <MemoryPanel />}
          {activeTab === 'git' && <GitPanel currentCode={currentFileItem?.content || ''} />}
        </div>

        {/* Main Content Area */}
        <div className="flex-grow flex flex-col overflow-hidden">
          <div className="flex-grow relative overflow-hidden flex flex-col">
            {currentFileItem ? (
              <Editor 
                content={currentFileItem.content || ''} 
                onChange={updateFileContent}
                fileName={currentFileItem.name}
                fileId={currentFileItem.id}
                remoteCursors={isCollabActive ? remoteCursors.filter(c => c.fileId === currentFileItem.id) : []}
              />
            ) : (
              <div className="flex-grow flex items-center justify-center bg-[#1e1e1e] text-[#555] font-mono uppercase tracking-[0.5em] text-sm">
                Workspace Empty
              </div>
            )}
          </div>

          {isTerminalOpen && (
            <div className="h-64">
              <Terminal onClose={() => setIsTerminalOpen(false)} />
            </div>
          )}
        </div>

        {/* Right Panels */}
        <div className="flex h-full border-l border-[#333]">
           {activeTab === 'ai' && <ChatPanel projectFiles={projectFiles} onApplyCode={handleApplyCode} />}
           {activeTab === 'image' && <ImageEditorPanel />}
        </div>
      </div>

      {/* Status Bar */}
      <div className="h-6 flex items-center justify-between px-3 text-[10px] bg-[#007acc]">
        <div className="flex items-center gap-4">
          <button onClick={() => setIsTerminalOpen(!isTerminalOpen)} className="flex items-center gap-1.5 hover:brightness-125 px-2 py-0.5 rounded transition-all font-mono font-bold text-white">
            <TermIcon size={10} /> TERMINAL
          </button>
          <button 
            onClick={() => setIsCollabActive(!isCollabActive)} 
            className={`flex items-center gap-1.5 hover:brightness-125 px-2 py-0.5 rounded transition-all font-mono font-bold ${isCollabActive ? 'bg-green-600 text-white' : 'text-white/60'}`}
          >
            <Share2 size={10} /> LIVE SHARE
          </button>
        </div>
        <div className="flex items-center gap-4 text-white">
          <span className="opacity-70 font-mono tracking-tighter">UTF-8 | TypeScript React</span>
          <div className="flex items-center gap-1 font-bold font-mono">
            <Circle size={8} className="fill-white animate-pulse text-green-400" />
            <span className="tracking-widest uppercase">Kernel Ready</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
