
import React, { useState, useEffect, useRef, useCallback } from 'react';
import ActivityBar from './components/ActivityBar';
import Editor from './components/Editor';
import ChatPanel from './components/ChatPanel';
import VoiceKernel from './components/VoiceKernel';
import ImageEditorPanel from './components/ImageEditorPanel';
import MemoryPanel from './components/MemoryPanel';
import GitPanel from './components/GitPanel';
import FileExplorer from './components/FileExplorer';
import SearchPanel from './components/SearchPanel';
import Terminal from './components/Terminal';
import DistributionPanel from './components/DistributionPanel';
import ImageViewer from './components/ImageViewer';
import TranscriptionPanel from './components/TranscriptionPanel';
import { SidebarTab, FileSystemItem, File, RemoteCursor, Message, ChatPersona } from './types';
import { Terminal as TermIcon, Brain, RefreshCw, Activity, Zap, Users, Share2, Circle, Sparkles, Smartphone, Monitor, Wifi, UserCheck, Radio } from 'lucide-react';
import { geminiService } from './services/geminiService';
import { memoryService } from './services/memoryService';
import { loggerService } from './services/loggerService';

const INITIAL_FS: FileSystemItem[] = [
  { id: '1', name: 'tax_calculator.ts', type: 'file', parentId: null, language: 'typescript', content: `// ATO Income Tax Brackets\nfunction calculateTax(income: number): number {\n  return 0;\n}` },
  { id: 'f1', name: 'components', type: 'folder', parentId: null }
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SidebarTab>('explorer');
  const [fileSystem, setFileSystem] = useState<FileSystemItem[]>(INITIAL_FS);
  const [activeFileId, setActiveFileId] = useState<string | null>('1');
  const [isTerminalOpen, setIsTerminalOpen] = useState(true);
  const [isMobileSimulated, setIsMobileSimulated] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(260);
  const [terminalHeight, setTerminalHeight] = useState(200);
  const [rightPanelWidth, setRightPanelWidth] = useState(450);
  const isResizing = useRef<'sidebar' | 'terminal' | 'right' | null>(null);

  const [chatMessages, setChatMessages] = useState<Message[]>(() => memoryService.getChatHistory());
  const [chatPersona, setChatPersona] = useState<ChatPersona>('engineer');
  const [chatMode, setChatMode] = useState<'normal' | 'search' | 'fast'>('normal');
  const [chatIsThinking, setChatIsThinking] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [hasKey, setHasKey] = useState<boolean | null>(null);

  useEffect(() => {
    const checkKey = async () => {
      if ((window as any).aistudio?.hasSelectedApiKey) {
        setHasKey(await (window as any).aistudio.hasSelectedApiKey());
      } else setHasKey(true);
    };
    checkKey();
  }, []);

  useEffect(() => {
    memoryService.saveChatHistory(chatMessages);
  }, [chatMessages]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing.current) return;
    if (isResizing.current === 'sidebar') setSidebarWidth(Math.max(150, Math.min(600, e.clientX - 50)));
    else if (isResizing.current === 'terminal') setTerminalHeight(Math.max(80, Math.min(window.innerHeight * 0.7, window.innerHeight - e.clientY - 24)));
    else if (isResizing.current === 'right') setRightPanelWidth(Math.max(200, Math.min(1000, window.innerWidth - e.clientX)));
  }, []);

  const handleMouseUp = useCallback(() => { isResizing.current = null; document.body.style.cursor = 'default'; }, []);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => { window.removeEventListener('mousemove', handleMouseMove); window.removeEventListener('mouseup', handleMouseUp); };
  }, [handleMouseMove, handleMouseUp]);

  const updateFileContent = (newContent: string) => {
    if (!activeFileId) return;
    setFileSystem(prev => prev.map(f => f.id === activeFileId ? { ...f, content: newContent } : f));
  };

  const handleApplyCode = (code: string) => {
    updateFileContent(code);
    setActiveTab('explorer');
    loggerService.info('Editor', 'Applied Neural Patch.');
  };

  const handleMoveItem = (itemId: string, newParentId: string | null) => {
    setFileSystem(prev => prev.map(item => item.id === itemId ? { ...item, parentId: newParentId } : item));
  };

  // --- File System Handlers ---

  const handleCreateItem = (type: 'file' | 'folder', parentId: string | null) => {
    const id = Math.random().toString(36).substr(2, 9);
    const name = type === 'folder' ? 'New Folder' : 'untitled.ts';
    const newItem: FileSystemItem = {
      id,
      name,
      type,
      parentId,
      content: type === 'file' ? '' : undefined,
      language: 'typescript'
    };
    setFileSystem(prev => [...prev, newItem]);
    if (type === 'file') setActiveFileId(id);
  };

  const handleDeleteItem = (id: string) => {
    const getIdsRecursive = (itemId: string, items: FileSystemItem[]): string[] => {
      const children = items.filter(x => x.parentId === itemId);
      let ids = [itemId];
      children.forEach(c => {
        ids = [...ids, ...getIdsRecursive(c.id, items)];
      });
      return ids;
    };

    setFileSystem(prev => {
      const idsToDelete = getIdsRecursive(id, prev);
      if (idsToDelete.includes(activeFileId || '')) setActiveFileId(null);
      return prev.filter(x => !idsToDelete.includes(x.id));
    });
  };

  const handleRenameItem = (id: string, newName: string) => {
    setFileSystem(prev => prev.map(item => item.id === id ? { ...item, name: newName } : item));
  };

  const handleUploadAsset = (name: string, content: string, parentId: string | null) => {
    const id = Math.random().toString(36).substr(2, 9);
    const newItem: FileSystemItem = {
      id,
      name,
      type: 'file',
      parentId,
      content,
      language: 'plaintext'
    };
    setFileSystem(prev => [...prev, newItem]);
  };

  const handleImportFiles = (importedItems: FileSystemItem[]) => {
    setFileSystem(prev => [...prev, ...importedItems]);
    loggerService.info('FileSystem', `Imported ${importedItems.length} items from external source.`);
  };

  const handleAnalyzeRepo = () => {
    setActiveTab('ai');
    setChatPersona('architect');
    setChatInput("Analyze the loaded repository. Identify the project structure, language distribution, key components, and potential architectural improvements.");
    // We do not auto-send to give the user a moment to review or append to the prompt.
    loggerService.info('NeuralLink', 'Repository analysis mode engaged.');
  };

  // Helper to generate full paths for agent context
  const getFullPath = (itemId: string, items: FileSystemItem[]): string => {
    const item = items.find(i => i.id === itemId);
    if (!item) return '';
    const parentPath = item.parentId ? getFullPath(item.parentId, items) : '';
    return parentPath ? `${parentPath}/${item.name}` : item.name;
  };

  // Derived state
  const currentFileItem = fileSystem.find(f => f.id === activeFileId && f.type === 'file');
  const projectFiles: File[] = fileSystem
    .filter(item => item.type === 'file')
    .map(item => ({ 
      id: item.id, 
      name: getFullPath(item.id, fileSystem), 
      content: item.content || '', 
      language: item.language || 'typescript' 
    }));
  const isImageFile = currentFileItem && /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(currentFileItem.name);

  if (hasKey === false) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#1e1e1e] text-white p-8 text-center font-mono">
        <Sparkles size={48} className="text-blue-500 animate-pulse mb-8" />
        <h1 className="text-2xl font-bold mb-4 tracking-[0.4em] uppercase">Kernel Key Required</h1>
        <button onClick={async () => { await (window as any).aistudio.openSelectKey(); setHasKey(true); }} className="bg-[#007acc] hover:bg-blue-600 px-10 py-3 rounded-lg font-bold shadow-[0_0_20px_rgba(0,122,204,0.4)]">INITIALIZE LINK</button>
      </div>
    );
  }

  const isRightPanelOpen = !isMobileSimulated && (activeTab === 'ai' || activeTab === 'image' || activeTab === 'transcription' || activeTab === 'voice');

  const MainApp = (
    <div className="h-full w-full flex flex-col bg-[#1e1e1e] text-[#cccccc] overflow-hidden relative">
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] select-none" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      <div className="h-9 bg-[#252526]/80 backdrop-blur-md flex items-center justify-between px-4 text-[11px] font-medium border-b border-[#1a1a1a] z-40 select-none">
        <div className="flex items-center gap-3">
          <div className="bg-[#007acc] px-2 py-0.5 rounded-sm text-white font-black text-[10px] tracking-tighter">GEMINI STUDIO</div>
          <span className="opacity-40 tracking-[0.3em] font-bold text-[9px] font-mono">NEURAL KERNEL v3.5</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-rose-400 font-mono text-[9px] animate-pulse">
            <Radio size={10} /> LINK: ACTIVE
          </div>
        </div>
      </div>

      <div className="flex-grow flex overflow-hidden">
        <ActivityBar activeTab={activeTab} setActiveTab={setActiveTab} />
        <div style={{ width: isMobileSimulated ? '0' : sidebarWidth }} className={`h-full bg-[#252526]/50 backdrop-blur-sm flex flex-col border-r border-[#1a1a1a] overflow-hidden relative ${isMobileSimulated ? 'hidden' : ''}`}>
          {activeTab === 'explorer' && <FileExplorer items={fileSystem} activeFileId={activeFileId} onSelectFile={setActiveFileId} onCreateItem={handleCreateItem} onDeleteItem={handleDeleteItem} onRenameItem={handleRenameItem} onUploadAsset={handleUploadAsset} onMoveItem={handleMoveItem} onImportFiles={handleImportFiles} onAnalyzeRepo={handleAnalyzeRepo} />}
          {activeTab === 'search' && <SearchPanel files={fileSystem} onSelectMatch={setActiveFileId} onReplace={(fid, content) => setFileSystem(prev => prev.map(f => f.id === fid ? {...f, content} : f))} />}
          {activeTab === 'memory' && <MemoryPanel />}
          {activeTab === 'git' && <GitPanel currentCode={currentFileItem?.content || ''} />}
          {activeTab === 'transcription' && <TranscriptionPanel />}
          <div onMouseDown={() => { isResizing.current = 'sidebar'; document.body.style.cursor = 'col-resize'; }} className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-500/50 transition-colors z-50 group" />
        </div>

        <div className="flex-grow flex flex-col overflow-hidden bg-[#1e1e1e]/90 relative">
          <div className="flex-grow relative overflow-hidden flex flex-col">
            {currentFileItem && !isMobileSimulated ? (
              isImageFile ? <ImageViewer content={currentFileItem.content || ''} fileName={currentFileItem.name} onClose={() => setActiveFileId(null)} />
              : <Editor content={currentFileItem.content || ''} onChange={updateFileContent} fileName={currentFileItem.name} fileId={currentFileItem.id} remoteCursors={[]} />
            ) : isMobileSimulated ? (
               <ChatPanel projectFiles={projectFiles} onApplyCode={handleApplyCode} messages={chatMessages} setMessages={setChatMessages} persona={chatPersona} setPersona={setChatPersona} mode={chatMode} setMode={setChatMode} isThinking={chatIsThinking} setIsThinking={setChatIsThinking} input={chatInput} setInput={setChatInput} />
            ) : (
              <div className="flex-grow flex flex-col items-center justify-center text-[#444] font-mono select-none">
                <Sparkles size={48} className="mb-4 opacity-5 animate-pulse" />
                <div className="uppercase tracking-[0.6em] text-[10px] opacity-20">Awaiting Cognitive Pulse</div>
              </div>
            )}
          </div>
          {isTerminalOpen && !isMobileSimulated && (
            <div style={{ height: terminalHeight }} className="border-t border-[#2b2b2b] relative bg-[#1e1e1e]">
              <div onMouseDown={() => { isResizing.current = 'terminal'; document.body.style.cursor = 'row-resize'; }} className="absolute top-0 left-0 right-0 h-1.5 cursor-row-resize hover:bg-blue-500/50 transition-colors z-50" />
              <Terminal onClose={() => setIsTerminalOpen(false)} />
            </div>
          )}
        </div>

        {isRightPanelOpen && !isMobileSimulated && (
          <div style={{ width: rightPanelWidth }} className="h-full border-l border-[#1a1a1a] neural-glow z-20 relative bg-[#252526]">
             <div onMouseDown={() => { isResizing.current = 'right'; document.body.style.cursor = 'col-resize'; }} className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-500/50 transition-colors z-50" />
             {activeTab === 'ai' && <ChatPanel projectFiles={projectFiles} onApplyCode={handleApplyCode} messages={chatMessages} setMessages={setChatMessages} persona={chatPersona} setPersona={setChatPersona} mode={chatMode} setMode={setChatMode} isThinking={chatIsThinking} setIsThinking={setChatIsThinking} input={chatInput} setInput={setChatInput} />}
             {activeTab === 'voice' && <VoiceKernel persona={chatPersona} />}
             {activeTab === 'image' && <ImageEditorPanel />}
          </div>
        )}
      </div>

      <div className="h-6 flex items-center justify-between px-3 status-bar-blur text-white/90 z-50 select-none font-bold text-[9px] uppercase tracking-widest">
        <div className="flex items-center gap-4">
          <button onClick={() => setIsTerminalOpen(!isTerminalOpen)} className="flex items-center gap-1.5 hover:text-white transition-colors"><TermIcon size={12} /> TERMINAL</button>
          <button onClick={() => setIsMobileSimulated(!isMobileSimulated)} className="flex items-center gap-1.5 hover:text-white transition-colors">{isMobileSimulated ? <Monitor size={12} /> : <Smartphone size={12} />} PREVIEW</button>
        </div>
        <div className="flex items-center gap-4 font-mono">
            <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> KERNEL_ENGAGED</div>
            <div className="opacity-40">GEMINI_LENS_ENABLED</div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-screen w-screen bg-[#0d0d0d] flex items-center justify-center overflow-hidden">
      {isMobileSimulated ? (
        <div className="relative w-[375px] h-[812px] bg-[#1e1e1e] border-[12px] border-[#222] rounded-[50px] shadow-2xl overflow-hidden scale-[0.85] origin-center">
          {MainApp}
        </div>
      ) : MainApp}
    </div>
  );
};

export default App;
