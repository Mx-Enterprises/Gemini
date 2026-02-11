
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
import OneManArmyPanel from './components/OneManArmyPanel';
import BusinessSuite from './components/BusinessSuite';
import BoardroomPanel from './components/BoardroomPanel';
import BlueprintPanel from './components/BlueprintPanel';
import MarketingPanel from './components/MarketingPanel';
import WarRoomPanel from './components/WarRoomPanel';
import PulseDashboard from './components/PulseDashboard';
import NeuralSandbox from './components/NeuralSandbox';
import KernelAuditor from './components/KernelAuditor';
import { SidebarTab, FileSystemItem, File, Message, ChatPersona } from './types';
import { Terminal as TermIcon, Sparkles, Smartphone, Monitor, Radio } from 'lucide-react';
import { memoryService } from './services/memoryService';
import { loggerService } from './services/loggerService';

const INITIAL_FS: FileSystemItem[] = [
  { id: 'root_src', name: 'src', type: 'folder', parentId: null },
  { id: 'root_biz', name: 'business', type: 'folder', parentId: null },
  { id: 'root_mkt', name: 'marketing', type: 'folder', parentId: null },
  { id: 'root_docs', name: 'docs', type: 'folder', parentId: null },
  { 
    id: 'f_app', 
    name: 'App.tsx', 
    type: 'file', 
    parentId: 'root_src', 
    language: 'typescript', 
    content: `import React from 'react';\n\nexport default function App() {\n  return (\n    <div className="p-8">\n      <h1 className="text-4xl font-black text-blue-400 mb-4 uppercase tracking-tighter">Neural Dashboard</h1>\n      <p className="text-[#858585] tracking-widest uppercase text-xs">System Online. All C-Suite agents synced.</p>\n    </div>\n  );\n}` 
  },
  {
    id: 'f_readme',
    name: 'README.md',
    type: 'file',
    parentId: null,
    language: 'markdown',
    content: `# 1-Man Empire OS\n\n1. **Build**: Use the Army Console.\n2. **Manage**: Assign tasks in the War Room.\n3. **Scale**: Simulate launches in Marketing.\n`
  }
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SidebarTab>('explorer');
  const [fileSystem, setFileSystem] = useState<FileSystemItem[]>(INITIAL_FS);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [isTerminalOpen, setIsTerminalOpen] = useState(true);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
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

  const handleCreateItem = (type: 'file' | 'folder', parentId: string | null) => {
    const id = Math.random().toString(36).substr(2, 9);
    const newItem: FileSystemItem = { id, name: type === 'folder' ? 'New Folder' : 'module.ts', type, parentId, content: type === 'file' ? '' : undefined, language: 'typescript' };
    setFileSystem(prev => [...prev, newItem]);
    if (type === 'file') setActiveFileId(id);
  };

  const handleDeleteItem = (id: string) => {
    setFileSystem(prev => prev.filter(x => x.id !== id && x.parentId !== id));
  };

  const handleRenameItem = (id: string, newName: string) => {
    setFileSystem(prev => prev.map(item => item.id === id ? { ...item, name: newName } : item));
  };

  const handleArmyCreateFile = (filePath: string, content: string) => {
    const fileName = filePath.split(/[/\\]/).pop() || 'file.ts';
    const id = Math.random().toString(36).substr(2, 9);
    setFileSystem(prev => [...prev, { id, name: fileName, type: 'file', parentId: null, content, language: 'typescript' }]);
  };

  const currentFileItem = fileSystem.find(f => f.id === activeFileId && f.type === 'file');
  const projectFiles: File[] = fileSystem.filter(item => item.type === 'file').map(item => ({ id: item.id, name: item.name, content: item.content || '', language: item.language || 'typescript' }));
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

  const isRightPanelOpen = (activeTab === 'ai' || activeTab === 'image' || activeTab === 'transcription' || activeTab === 'voice' || activeTab === 'army' || activeTab === 'business' || activeTab === 'boardroom' || activeTab === 'blueprint' || activeTab === 'marketing' || activeTab === 'war_room' || activeTab === 'auditor');

  return (
    <div className="h-full w-full flex flex-col bg-[#1e1e1e] text-[#cccccc] overflow-hidden relative">
      <div className="h-9 bg-[#252526]/80 backdrop-blur-md flex items-center justify-between px-4 text-[11px] font-medium border-b border-[#1a1a1a] z-40 select-none">
        <div className="flex items-center gap-3">
          <div className="bg-[#007acc] px-2 py-0.5 rounded-sm text-white font-black text-[10px] tracking-tighter uppercase">IDE v3.5</div>
          <span className="opacity-40 tracking-[0.3em] font-bold text-[9px] font-mono uppercase">Neural_Kernel_Armed</span>
        </div>
        <div className="flex items-center gap-1.5 text-rose-400 font-mono text-[9px] animate-pulse uppercase tracking-widest">
            <Radio size={10} /> Link Operational
        </div>
      </div>

      <div className="flex-grow flex overflow-hidden">
        <ActivityBar activeTab={activeTab} setActiveTab={setActiveTab} />
        
        <div style={{ width: sidebarWidth }} className="h-full bg-[#252526]/50 backdrop-blur-sm flex flex-col border-r border-[#1a1a1a] overflow-hidden relative">
          {activeTab === 'explorer' && <FileExplorer items={fileSystem} activeFileId={activeFileId} onSelectFile={setActiveFileId} onCreateItem={handleCreateItem} onDeleteItem={handleDeleteItem} onRenameItem={handleRenameItem} onUploadAsset={()=>{}} onMoveItem={()=>{}} onImportFiles={()=>{}} onAnalyzeRepo={()=>{}} />}
          {activeTab === 'search' && <SearchPanel files={fileSystem} onSelectMatch={setActiveFileId} />}
          {activeTab === 'memory' && <MemoryPanel />}
          {activeTab === 'git' && <GitPanel currentCode={currentFileItem?.content || ''} />}
          {activeTab === 'transcription' && <TranscriptionPanel />}
          <div onMouseDown={() => { isResizing.current = 'sidebar'; document.body.style.cursor = 'col-resize'; }} className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-500/50 transition-colors z-50 group" />
        </div>

        <div className="flex-grow flex flex-col overflow-hidden bg-[#1e1e1e]/90 relative">
          <div className="flex-grow relative overflow-hidden flex flex-col">
            {isPreviewOpen ? (
                <NeuralSandbox files={fileSystem} onClose={() => setIsPreviewOpen(false)} />
            ) : currentFileItem ? (
              isImageFile ? <ImageViewer content={currentFileItem.content || ''} fileName={currentFileItem.name} onClose={() => setActiveFileId(null)} />
              : <Editor content={currentFileItem.content || ''} onChange={updateFileContent} fileName={currentFileItem.name} fileId={currentFileItem.id} remoteCursors={[]} />
            ) : (
              <PulseDashboard files={fileSystem} />
            )}
          </div>
          {isTerminalOpen && (
            <div style={{ height: terminalHeight }} className="border-t border-[#2b2b2b] relative bg-[#1e1e1e]">
              <div onMouseDown={() => { isResizing.current = 'terminal'; document.body.style.cursor = 'row-resize'; }} className="absolute top-0 left-0 right-0 h-1.5 cursor-row-resize hover:bg-blue-500/50 transition-colors z-50" />
              <Terminal onClose={() => setIsTerminalOpen(false)} />
            </div>
          )}
        </div>

        {isRightPanelOpen && (
          <div style={{ width: rightPanelWidth }} className="h-full border-l border-[#1a1a1a] neural-glow z-20 relative bg-[#252526]">
             <div onMouseDown={() => { isResizing.current = 'right'; document.body.style.cursor = 'col-resize'; }} className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-500/50 transition-colors z-50" />
             {activeTab === 'ai' && <ChatPanel projectFiles={projectFiles} onApplyCode={handleApplyCode} messages={chatMessages} setMessages={setChatMessages} persona={chatPersona} setPersona={setChatPersona} mode={chatMode} setMode={setChatMode} isThinking={chatIsThinking} setIsThinking={setChatIsThinking} input={chatInput} setInput={setChatInput} />}
             {activeTab === 'voice' && <VoiceKernel persona={chatPersona} />}
             {activeTab === 'image' && <ImageEditorPanel />}
             {activeTab === 'army' && <OneManArmyPanel files={fileSystem} onCreateFile={handleArmyCreateFile} onRefreshExplorer={() => {}} />}
             {activeTab === 'business' && <BusinessSuite />}
             {activeTab === 'boardroom' && <BoardroomPanel />}
             {activeTab === 'blueprint' && <BlueprintPanel files={fileSystem} onSelectFile={setActiveFileId} />}
             {activeTab === 'marketing' && <MarketingPanel />}
             {activeTab === 'war_room' && <WarRoomPanel />}
             {activeTab === 'auditor' && <KernelAuditor persona={chatPersona} />}
          </div>
        )}
      </div>

      <div className="h-6 flex items-center justify-between px-3 status-bar-blur text-white/90 z-50 select-none font-bold text-[9px] uppercase tracking-widest">
        <div className="flex items-center gap-4">
          <button onClick={() => setIsTerminalOpen(!isTerminalOpen)} className="flex items-center gap-1.5 hover:text-white transition-colors"><TermIcon size={12} /> TERMINAL</button>
          <button onClick={() => setIsPreviewOpen(!isPreviewOpen)} className="flex items-center gap-1.5 hover:text-white transition-colors"><Monitor size={12} /> {isPreviewOpen ? 'EDITOR' : 'SANDBOX'}</button>
        </div>
        <div className="flex items-center gap-4 font-mono">
            <div className="flex items-center gap-2 text-white"><div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> KERNEL_ENGAGED</div>
            <div className="opacity-40">GEMINI_LENS_ENABLED</div>
        </div>
      </div>
    </div>
  );
};

export default App;
