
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
import DistributionPanel from './components/DistributionPanel';
import ImageViewer from './components/ImageViewer';
import { SidebarTab, FileSystemItem, File, RemoteCursor, Message, ChatPersona } from './types';
import { Terminal as TermIcon, Brain, RefreshCw, Activity, Zap, Users, Share2, Circle, Sparkles, Smartphone, Monitor, Wifi } from 'lucide-react';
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
  const [isMobileSimulated, setIsMobileSimulated] = useState(false);
  
  // Persistent Chat State
  const [chatMessages, setChatMessages] = useState<Message[]>(() => memoryService.getChatHistory());
  const [chatPersona, setChatPersona] = useState<ChatPersona>('engineer');
  const [chatMode, setChatMode] = useState<'normal' | 'search' | 'fast'>('normal');
  const [chatIsThinking, setChatIsThinking] = useState(false);
  const [chatInput, setChatInput] = useState('');
  
  const [hasKey, setHasKey] = useState<boolean | null>(null);

  useEffect(() => {
    const checkKey = async () => {
      if ((window as any).aistudio && (window as any).aistudio.hasSelectedApiKey) {
        const selected = await (window as any).aistudio.hasSelectedApiKey();
        setHasKey(selected);
      } else {
        setHasKey(true);
      }
    };
    checkKey();
  }, []);

  // Save chat history whenever messages change
  useEffect(() => {
    memoryService.saveChatHistory(chatMessages);
  }, [chatMessages]);

  const handleSelectKey = async () => {
    if ((window as any).aistudio && (window as any).aistudio.openSelectKey) {
      await (window as any).aistudio.openSelectKey();
      setHasKey(true);
    }
  };

  const [isCollabActive, setIsCollabActive] = useState(false);
  const [remoteCursors, setRemoteCursors] = useState<RemoteCursor[]>([]);

  useEffect(() => {
    const unsub = collaborationService.onMessage((msg) => {
      if (!isCollabActive) return;

      if (msg.type === 'content_change') {
        setFileSystem(prev => prev.map(f => f.id === msg.fileId ? { ...f, content: msg.content } : f));
      } else if (msg.type === 'cursor_move') {
        setRemoteCursors(prev => {
          const others = prev.filter(c => c.id !== msg.cursor.id);
          return [...others, msg.cursor];
        });
      } else if (msg.type === 'heartbeat') {
        setRemoteCursors(prev => {
          const cursor: RemoteCursor = { id: msg.senderId, name: msg.name, color: msg.color, fileId: msg.fileId, line: msg.line, ch: msg.ch };
          const others = prev.filter(c => c.id !== cursor.id);
          return [...others, cursor];
        });
      }
    });
    return unsub;
  }, [isCollabActive]);

  useEffect(() => {
    if (!isCollabActive || !activeFileId) return;
    const interval = setInterval(() => {
      collaborationService.sendHeartbeat(activeFileId, 1, 0); 
    }, 5000);
    return () => clearInterval(interval);
  }, [isCollabActive, activeFileId]);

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

  const handleUploadAsset = (name: string, content: string, parentId: string | null) => {
    const newItem: FileSystemItem = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      type: 'file',
      parentId,
      content
    };
    setFileSystem(prev => [...prev, newItem]);
    setActiveFileId(newItem.id);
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
      if (e.message?.includes('Requested entity was not found.')) {
        await (window as any).aistudio.openSelectKey();
      }
      console.error(e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const isImageFile = currentFileItem && /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(currentFileItem.name);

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

  const MainApp = (
    <div className={`h-full w-full flex flex-col bg-[#1e1e1e] text-[#cccccc] overflow-hidden`}>
      {/* Neural Title Bar */}
      <div className="h-9 bg-[#252526] flex items-center justify-between px-4 text-[11px] font-medium border-b border-[#1a1a1a] z-40 select-none">
        <div className="flex items-center gap-3">
          <div className="bg-[#007acc] px-2 py-0.5 rounded-sm text-white font-black text-[10px] tracking-tighter shadow-[0_0_12px_rgba(0,122,204,0.4)]">GEMINI STUDIO</div>
          <span className="opacity-40 tracking-[0.3em] font-bold text-[9px] font-mono hidden sm:block">KERNEL v3.1</span>
          {isCollabActive && (
            <div className="ml-4 flex items-center gap-2 px-2.5 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-400 font-bold text-[9px]">
              <Wifi size={10} className="animate-pulse" /> LIVE SESSION ACTIVE
            </div>
          )}
        </div>
        <div className="flex items-center gap-5">
          <button onClick={handleAnalyze} disabled={isAnalyzing} className="group flex items-center gap-1.5 text-pink-400 hover:text-pink-300 disabled:opacity-50 transition-all">
            {isAnalyzing ? <RefreshCw size={13} className="animate-spin" /> : <Brain size={13} className="group-hover:scale-110 transition-transform" />}
            <span className="font-bold tracking-tight text-[10px]">NEURAL SCAN</span>
          </button>
          <div className="h-4 w-px bg-[#333]" />
          <div className="flex items-center gap-1.5 text-blue-400/80">
            <Activity size={12} className="animate-pulse" />
            <span className="font-mono text-[10px] font-bold">STABLE</span>
          </div>
        </div>
      </div>

      <div className="flex-grow flex overflow-hidden">
        <ActivityBar activeTab={activeTab} setActiveTab={setActiveTab} />

        <div className="w-[280px] h-full bg-[#252526] flex flex-col border-r border-[#1a1a1a] overflow-hidden panel-transition select-none">
          {activeTab === 'explorer' && (
            <FileExplorer 
              items={fileSystem}
              activeFileId={activeFileId}
              onSelectFile={setActiveFileId}
              onCreateItem={handleCreateItem}
              onDeleteItem={handleDeleteItem}
              onRenameItem={handleRenameItem}
              onUploadAsset={handleUploadAsset}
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
          {activeTab === 'distribution' && <DistributionPanel />}
        </div>

        <div className="flex-grow flex flex-col overflow-hidden bg-[#1e1e1e]">
          <div className="flex-grow relative overflow-hidden flex flex-col">
            {currentFileItem ? (
              isImageFile ? (
                <ImageViewer 
                  content={currentFileItem.content || ''} 
                  fileName={currentFileItem.name} 
                  onClose={() => setActiveFileId(null)}
                />
              ) : (
                <Editor 
                  content={currentFileItem.content || ''} 
                  onChange={updateFileContent}
                  fileName={currentFileItem.name}
                  fileId={currentFileItem.id}
                  remoteCursors={isCollabActive ? remoteCursors.filter(c => c.fileId === currentFileItem.id) : []}
                />
              )
            ) : (
              <div className="flex-grow flex flex-col items-center justify-center bg-[#1e1e1e] text-[#444] font-mono text-center select-none">
                <Sparkles size={48} className="mb-4 opacity-10" />
                <div className="uppercase tracking-[0.5em] text-xs">Awaiting Neural Link</div>
                <div className="text-[10px] mt-2 opacity-30 italic">Select a file from the explorer to begin synthesis.</div>
              </div>
            )}
          </div>

          {isTerminalOpen && !isMobileSimulated && (
            <div className="h-[30%] min-h-[150px] max-h-[60%] border-t border-[#2b2b2b]">
              <Terminal onClose={() => setIsTerminalOpen(false)} />
            </div>
          )}
        </div>

        {!isMobileSimulated && (activeTab === 'ai' || activeTab === 'image') && (
          <div className="flex h-full border-l border-[#1a1a1a] w-[400px] neural-glow z-20 panel-transition">
             {activeTab === 'ai' && (
               <ChatPanel 
                 projectFiles={projectFiles} 
                 onApplyCode={handleApplyCode} 
                 messages={chatMessages}
                 setMessages={setChatMessages}
                 persona={chatPersona}
                 setPersona={setChatPersona}
                 mode={chatMode}
                 setMode={setChatMode}
                 isThinking={chatIsThinking}
                 setIsThinking={setChatIsThinking}
                 input={chatInput}
                 setInput={setChatInput}
               />
             )}
             {activeTab === 'image' && <ImageEditorPanel />}
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="h-6 flex items-center justify-between px-3 text-[10px] status-bar-blur text-white/90 z-50 select-none">
        <div className="flex items-center gap-1">
          <button 
            onClick={() => setIsTerminalOpen(!isTerminalOpen)} 
            className="flex items-center gap-1.5 hover:bg-white/10 px-2 h-full transition-all font-bold"
          >
            <TermIcon size={11} /> 
            <span className="font-mono">TERMINAL</span>
          </button>
          <div className="w-px h-3 bg-white/20 mx-1" />
          <button 
            onClick={() => setIsCollabActive(!isCollabActive)} 
            className={`flex items-center gap-1.5 px-2 h-full transition-all font-bold ${isCollabActive ? 'bg-white/20 text-white' : 'hover:bg-white/10 opacity-70'}`}
          >
            <Share2 size={11} /> 
            <span className="font-mono uppercase">{isCollabActive ? 'Live Active' : 'Live Share'}</span>
          </button>
          <button 
            onClick={() => setIsMobileSimulated(!isMobileSimulated)} 
            className={`flex items-center gap-1.5 px-2 h-full transition-all font-bold ${isMobileSimulated ? 'bg-orange-500 text-white shadow-inner' : 'hover:bg-white/10 opacity-70'}`}
          >
            {isMobileSimulated ? <Monitor size={11} /> : <Smartphone size={11} />}
            <span className="font-mono uppercase">{isMobileSimulated ? 'Exit Preview' : 'Android Mode'}</span>
          </button>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-3 opacity-80">
            <span className="font-mono tracking-tight">UTF-8</span>
            <span className="font-mono tracking-tight">{isImageFile ? 'Image Binary' : 'TypeScript JSX'}</span>
          </div>
          <div className="flex items-center gap-2 font-black font-mono">
            <div className="w-2 h-2 rounded-full bg-white shadow-[0_0_8px_white] animate-pulse" />
            <span className="tracking-[0.1em] text-[9px] uppercase">Neural Engine Sync: OK</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-screen w-screen bg-[#0d0d0d] flex items-center justify-center overflow-hidden">
      {isMobileSimulated ? (
        <div className="relative w-[375px] h-[812px] bg-[#1e1e1e] border-[12px] border-[#222] rounded-[50px] shadow-[0_40px_100px_rgba(0,0,0,0.8)] overflow-hidden scale-[0.85] origin-center">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-7 bg-[#222] rounded-b-3xl z-50 flex items-center justify-center">
            <div className="w-12 h-1 bg-[#111] rounded-full" />
          </div>
          <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-32 h-1.5 bg-white/20 rounded-full z-50" />
          {MainApp}
        </div>
      ) : (
        MainApp
      )}
    </div>
  );
};

export default App;
