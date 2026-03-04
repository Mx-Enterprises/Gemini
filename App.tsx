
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
import RootArmyPanel from './components/RootArmyPanel';
import BusinessSuite from './components/BusinessSuite';
import BoardroomPanel from './components/BoardroomPanel';
import BlueprintPanel from './components/BlueprintPanel';
import MarketingPanel from './components/MarketingPanel';
import WarRoomPanel from './components/WarRoomPanel';
import OrchestrationPanel from './components/OrchestrationPanel';
import ProjectDashboard from './components/ProjectDashboard';
import NeuralSandbox from './components/NeuralSandbox';
import KernelAuditor from './components/KernelAuditor';
import WebSearchPanel from './components/WebSearchPanel'; // NEW
import CommandPalette from './components/CommandPalette';
import ProblemsPanel from './components/ProblemsPanel';
import LspInspectorPanel from './components/LspInspectorPanel';
import { SidebarTab, FileSystemItem, File, Message, ChatPersona, Notification, RemoteCursor } from './types';
import { Terminal as TermIcon, Sparkles, Smartphone, Monitor, Radio, X, Bell, Info, CheckCircle2, AlertTriangle, AlertOctagon, BrainCircuit, Sun, Moon, Files } from 'lucide-react';
import { memoryService } from './services/memoryService';
import { loggerService } from './services/loggerService';
import { notificationService } from './services/notificationService';
import { collaborationService } from './services/collaborationService';
import { orchestrationService } from './services/orchestrationService';
import { geminiService } from './services/geminiService';

const INITIAL_FS: FileSystemItem[] = [
  { id: 'root_src', name: 'src', type: 'folder', parentId: null, gitStatus: 'modified' },
  { id: 'root_biz', name: 'business', type: 'folder', parentId: null },
  { id: 'root_mkt', name: 'marketing', type: 'folder', parentId: null, gitStatus: 'untracked' },
  { id: 'root_docs', name: 'docs', type: 'folder', parentId: null },
  { 
    id: 'f_app', 
    name: 'App.tsx', 
    type: 'file', 
    parentId: 'root_src', 
    language: 'typescript', 
    gitStatus: 'modified',
    content: `import React from 'react';\n\nexport default function App() {\n  return (\n    <div className="p-8">\n      <h1 className="text-4xl font-black text-blue-400 mb-4 uppercase tracking-tighter">Neural Dashboard</h1>\n      <p className="text-[#858585] tracking-widest uppercase text-xs">System Online. All C-Suite agents synced.</p>\n    </div>\n  );\n}` 
  },
  {
    id: 'f_readme',
    name: 'README.md',
    type: 'file',
    parentId: null,
    language: 'markdown',
    gitStatus: 'added',
    content: `# 1-Man Empire OS\n\n1. **Build**: Use the Army Console.\n2. **Manage**: Assign tasks in the War Room.\n3. **Scale**: Simulate launches in Marketing.\n`
  },
  {
    id: 'f_protocol',
    name: 'AgentProtocol.md',
    type: 'file',
    parentId: 'root_docs',
    language: 'markdown',
    content: `# Neural Swarm Protocol (NSP)\n\n## 1. Architecture Overview\n- **Hierarchical & Mesh Hybrid**: Agents are organized into specialized clusters (e.g., Engineering, Marketing, Legal) managed by a "Cluster Lead." Clusters communicate via a centralized "Root Kernel" (the Super AI orchestrator), but individual agents can establish peer-to-peer (P2P) mesh connections for high-bandwidth, low-latency collaboration on specific tasks.\n\n## 2. Information Sharing\n- **Global Blackboard**: A shared, distributed memory space where high-level state, global variables, and critical alerts are posted. All agents have read access, but write access is restricted to Cluster Leads and the Root Kernel.\n- **Pub/Sub Channels**: Agents subscribe to specific topic channels (e.g., \`#frontend-updates\`, \`#security-alerts\`). When an agent completes a task or finds relevant data, it publishes a payload to the relevant channel.\n- **Direct Neural Links (DNL)**: For 1:1 communication, agents use DNLs to pass context-heavy payloads (like code ASTs or large datasets) without cluttering the global network.\n\n## 3. Task Delegation\n- **Root Orchestrator**: The user or the Root Kernel defines the high-level objective.\n- **Task Decomposition**: The Root Kernel breaks the objective into sub-tasks and broadcasts them to the Cluster Leads.\n- **Bidding System (Contract Net Protocol)**: For ambiguous tasks, agents "bid" on tasks based on their current bandwidth, specialization, and confidence score. The Cluster Lead awards the task to the optimal agent.\n- **Dependency Graphs**: Tasks are tracked using a dynamic Directed Acyclic Graph (DAG). Agents automatically trigger downstream agents when their prerequisite tasks are marked as \`RESOLVED\`.\n\n## 4. Conflict Resolution\n- **Confidence Weighting**: When agents disagree (e.g., two engineering agents propose different architectures), they submit their solutions with a calculated "Confidence Score" based on historical success and data backing.\n- **Peer Review (Consensus)**: If the confidence scores are within a 5% margin, a temporary "Jury Cluster" of 3-5 idle, cross-functional agents is spun up to evaluate and vote on the optimal path.\n- **Root Override**: If consensus cannot be reached within a specified compute cycle limit, the conflict is escalated to the Root Kernel (or the human user) for a final, overriding decision.`
  }
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SidebarTab>('explorer');
  const [fileSystem, setFileSystem] = useState<FileSystemItem[]>(INITIAL_FS);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [openFileIds, setOpenFileIds] = useState<string[]>([]);
  const [isTerminalOpen, setIsTerminalOpen] = useState(true);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(260);
  const [terminalHeight, setTerminalHeight] = useState(200);
  const [rightPanelWidth, setRightPanelWidth] = useState(450);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isRightPanelVisible, setIsRightPanelVisible] = useState(true);
  const isResizing = useRef<'sidebar' | 'terminal' | 'right' | null>(null);
  
  // Command Palette State
  const [isCmdPaletteOpen, setIsCmdPaletteOpen] = useState(false);
  const [cursorPosition, setCursorPosition] = useState<{ line: number; ch: number }>({ line: 1, ch: 1 });

  const [chatMessages, setChatMessages] = useState<Message[]>(() => {
    const saved = memoryService.getChatHistory();
    return saved.map(m => ({ ...m, timestamp: m.timestamp || Date.now() }));
  });

  useEffect(() => {
    memoryService.saveChatHistory(chatMessages);
  }, [chatMessages]);
  const [chatPersona, setChatPersona] = useState<ChatPersona>('engineer');
  const [chatMode, setChatMode] = useState<'normal' | 'search' | 'fast'>('normal');
  const [chatIsThinking, setChatIsThinking] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>(
    () => (localStorage.getItem('themeMode') as 'dark' | 'light') || 'dark'
  );
  
  // Notifications State
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Collaboration State
  const [remoteCursors, setRemoteCursors] = useState<Record<string, RemoteCursor>>({});

  // Theming Variables based on Persona
  const getThemeColors = () => {
    switch(chatPersona) {
      case 'root': return { accent: '#ef4444', border: '#7f1d1d', glow: 'rgba(239,68,68,0.2)' }; // Red
      case 'engineer': return { accent: '#3b82f6', border: '#1e3a8a', glow: 'rgba(59,130,246,0.2)' }; // Blue
      case 'sales': return { accent: '#22c55e', border: '#14532d', glow: 'rgba(34,197,94,0.2)' }; // Green
      case 'hacker': return { accent: '#a855f7', border: '#581c87', glow: 'rgba(168,85,247,0.2)' }; // Purple
      default: return { accent: '#007acc', border: '#2b2b2b', glow: 'rgba(0,122,204,0.15)' }; // Default
    }
  };
  const theme = getThemeColors();

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(themeMode);
    localStorage.setItem('themeMode', themeMode);
  }, [themeMode]);

  useEffect(() => {
    // Attempt to prompt for key if needed, but don't block UI
    const initKey = async () => {
        try {
            if ((window as any).aistudio?.hasSelectedApiKey) {
                const has = await (window as any).aistudio.hasSelectedApiKey();
                if (!has) {
                    notificationService.add('API Key Required', 'Please select a Google AI Studio key to enable neural features.', 'warning', 'Select Key', () => (window as any).aistudio.openSelectKey());
                }
            }
        } catch (e) {
            console.warn("API Key check skipped", e);
        }
    };
    initKey();
    
    const unsubNotify = notificationService.subscribe(setNotifications);
    
    // Collaboration listener
    const unsubCollab = collaborationService.onMessage((msg) => {
      if (msg.type === 'content_change') {
        if (msg.senderId !== collaborationService.myId) {
          setFileSystem(prev => prev.map(f => f.id === msg.fileId ? { ...f, content: msg.content } : f));
        }
      } else if (msg.type === 'cursor_move' || msg.type === 'heartbeat') {
        const senderId = msg.type === 'cursor_move' ? msg.cursor.id : msg.senderId;
        if (senderId !== collaborationService.myId) {
          const cursor = msg.type === 'cursor_move' ? msg.cursor : {
            id: msg.senderId,
            name: msg.name,
            color: msg.color,
            fileId: msg.fileId,
            line: msg.line,
            ch: msg.ch
          };
          setRemoteCursors(prev => ({
            ...prev,
            [cursor.id]: cursor
          }));
        }
      }
    });

    // Heartbeat interval
    const heartbeatInterval = setInterval(() => {
      if (activeFileId) {
        // Send a heartbeat to keep cursor alive
        collaborationService.sendHeartbeat(activeFileId, 1, 1);
      }
    }, 5000);

    // Keybind for Palette
    const handleKeyDown = (e: KeyboardEvent) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
            e.preventDefault();
            setIsCmdPaletteOpen(prev => !prev);
        }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
        unsubNotify();
        unsubCollab();
        clearInterval(heartbeatInterval);
        window.removeEventListener('keydown', handleKeyDown);
    };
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
    collaborationService.broadcastContent(activeFileId, newContent);
  };

  const handleApplyCode = (code: string) => {
    updateFileContent(code);
    setActiveTab('explorer');
    loggerService.info('Editor', 'Applied Neural Patch.');
    notificationService.add('Patch Applied', 'Code applied to current file.', 'success');
  };

  const handleSelectFile = (id: string) => {
    setActiveFileId(id);
    if (!openFileIds.includes(id)) {
      setOpenFileIds(prev => [...prev, id]);
    }
  };

  const handleCloseFile = (id: string) => {
    const newOpenFiles = openFileIds.filter(fid => fid !== id);
    setOpenFileIds(newOpenFiles);
    if (activeFileId === id) {
      setActiveFileId(newOpenFiles.length > 0 ? newOpenFiles[newOpenFiles.length - 1] : null);
    }
  };

  const handleCreateItem = (type: 'file' | 'folder', parentId: string | null) => {
    const id = Math.random().toString(36).substr(2, 9);
    const newItem: FileSystemItem = { id, name: type === 'folder' ? 'New Folder' : 'module.ts', type, parentId, content: type === 'file' ? '' : undefined, language: 'typescript' };
    setFileSystem(prev => [...prev, newItem]);
    if (type === 'file') {
      handleSelectFile(id);
    }
  };
  
  // Specific handler for Terminal
  const handleTerminalCreateFile = (name: string, content: string) => {
      const id = Math.random().toString(36).substr(2, 9);
      setFileSystem(prev => [...prev, { id, name, type: 'file', parentId: null, content, language: 'typescript' }]);
      handleSelectFile(id);
  };
  
  const handleTerminalCreateFolder = (name: string) => {
      const id = Math.random().toString(36).substr(2, 9);
      setFileSystem(prev => [...prev, { id, name, type: 'folder', parentId: null }]);
  };

  const handleDeleteItem = (id: string) => {
    setFileSystem(prev => prev.filter(x => x.id !== id && x.parentId !== id));
    handleCloseFile(id);
  };

  const handleRenameItem = (id: string, newName: string) => {
    setFileSystem(prev => prev.map(item => item.id === id ? { ...item, name: newName } : item));
  };

  const handleStageFile = (id: string) => {
    setFileSystem(prev => prev.map(item => item.id === id ? { ...item, isStaged: true } : item));
  };

  const handleUnstageFile = (id: string) => {
    setFileSystem(prev => prev.map(item => item.id === id ? { ...item, isStaged: false } : item));
  };

  const handleCommit = (message: string) => {
    setFileSystem(prev => prev.map(item => item.isStaged ? { ...item, isStaged: false, gitStatus: undefined } : item));
    notificationService.add('Git', `Committed changes: ${message}`, 'success');
  };

  const handlePush = () => {
    notificationService.add('Git', 'Pushing changes to origin/main...', 'ai');
    setTimeout(() => notificationService.add('Git', 'Push successful.', 'success'), 2000);
  };

  const handlePull = () => {
    notificationService.add('Git', 'Pulling latest changes from origin/main...', 'ai');
    setTimeout(() => notificationService.add('Git', 'Workspace synchronized.', 'success'), 2000);
  };

  const handleArmyCreateFile = (filePath: string, content: string) => {
    const fileName = filePath.split(/[/\\]/).pop() || 'file.ts';
    const id = Math.random().toString(36).substr(2, 9);
    setFileSystem(prev => [...prev, { id, name: fileName, type: 'file', parentId: null, content, language: 'typescript' }]);
    handleSelectFile(id);
  };
  
  const handleCmdAction = (action: string) => {
      switch(action) {
          case 'toggle_terminal': setIsTerminalOpen(prev => !prev); break;
          case 'toggle_sandbox': setIsPreviewOpen(prev => !prev); break;
          case 'clear_memory': memoryService.clearSessionContext(); notificationService.add('System', 'Memory Purged', 'info'); break;
          case 'audit': setActiveTab('auditor'); break;
      }
  };

  const currentFileItem = fileSystem.find(f => f.id === activeFileId && f.type === 'file');
  const projectFiles: File[] = fileSystem.filter(item => item.type === 'file').map(item => ({ id: item.id, name: item.name, content: item.content || '', language: item.language || 'typescript' }));
  const isImageFile = currentFileItem && /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(currentFileItem.name);

  const isRightPanelOpen = (activeTab === 'ai' || activeTab === 'web' || activeTab === 'image' || activeTab === 'transcription' || activeTab === 'voice' || activeTab === 'army' || activeTab === 'root_army' || activeTab === 'business' || activeTab === 'boardroom' || activeTab === 'blueprint' || activeTab === 'marketing' || activeTab === 'war_room' || activeTab === 'auditor' || activeTab === 'orchestrator' || activeTab === 'lsp_inspector');

  // Notification Icon Helper
  const getNotifyIcon = (type: Notification['type']) => {
     switch(type) {
         case 'success': return <CheckCircle2 size={16} className="text-emerald-400" />;
         case 'warning': return <AlertTriangle size={16} className="text-orange-400" />;
         case 'error': return <AlertOctagon size={16} className="text-red-400" />;
         case 'ai': return <BrainCircuit size={16} className="text-purple-400" />;
         default: return <Info size={16} className="text-blue-400" />;
     }
  };

  const toggleTheme = () => {
    setThemeMode(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div 
        className={`h-screen w-screen flex flex-col overflow-hidden relative transition-colors duration-200 ${
          themeMode === 'dark'
            ? 'bg-[#1e1e1e] text-[#cccccc]'
            : 'bg-white text-gray-800'
        }`}
        style={{
            '--vscode-accent': theme.accent,
            '--vscode-border': theme.border,
        } as React.CSSProperties}
    >
      <div className="neural-bg" />
      <CommandPalette 
        isOpen={isCmdPaletteOpen} 
        onClose={() => setIsCmdPaletteOpen(false)}
        files={fileSystem}
        onSelectFile={handleSelectFile}
        onSwitchPersona={(p) => setChatPersona(p)}
        onAction={handleCmdAction}
      />
    
      <div className="h-9 bg-[#252526]/80 backdrop-blur-md flex items-center justify-between px-4 text-[11px] font-medium border-b border-[var(--vscode-border)] z-40 select-none">
        <div className="flex items-center gap-3">
          <div className="px-2 py-0.5 rounded-sm text-white font-black text-[10px] tracking-tighter uppercase transition-colors duration-500" style={{ backgroundColor: theme.accent }}>IDE v3.5</div>
          <span className="opacity-40 tracking-[0.3em] font-bold text-[9px] font-mono uppercase">Neural_Kernel_Armed</span>
        </div>
        <div className="flex items-center gap-4">
             <div className="flex items-center gap-1 text-[#888] text-[9px] bg-[#333] px-2 py-0.5 rounded border border-[#444]">
                <span className="font-bold">Cmd+K</span> to Search
             </div>
             <div className="flex items-center gap-1.5 font-mono text-[9px] animate-pulse uppercase tracking-widest" style={{ color: theme.accent }}>
                <Radio size={10} /> Link Operational
             </div>
        </div>
      </div>

      <div className="flex-grow flex overflow-hidden relative">
        <ActivityBar activeTab={activeTab} setActiveTab={setActiveTab} />
        
        {isSidebarOpen && (
          <div 
            style={{ width: sidebarWidth }} 
            className="h-full glass-panel sidebar-responsive flex flex-col border-r border-[#1a1a1a] overflow-hidden relative"
          >
            {activeTab === 'explorer' && (
              <FileExplorer 
                items={fileSystem} 
                activeFileId={activeFileId} 
                onSelectFile={handleSelectFile} 
                onCreateItem={handleCreateItem} 
                onDeleteItem={handleDeleteItem} 
                onRenameItem={handleRenameItem} 
                onUploadAsset={(name, content, parentId) => {
                  const id = Math.random().toString(36).substr(2, 9);
                  setFileSystem(prev => [...prev, { id, name, type: 'file', parentId, content, language: 'image' }]);
                  notificationService.add('Asset Uploaded', `${name} added to workspace.`, 'success');
                }} 
                onMoveItem={(itemId, newParentId) => {
                  setFileSystem(prev => prev.map(item => item.id === itemId ? { ...item, parentId: newParentId } : item));
                }} 
                onImportFiles={(importedItems) => {
                  setFileSystem(prev => [...prev, ...importedItems]);
                  notificationService.add('Import Success', `${importedItems.length} items imported.`, 'success');
                }} 
                onAnalyzeRepo={async () => {
                  notificationService.add('AI Analysis', 'Scanning repository architecture...', 'ai');
                  try {
                    const analysis = await geminiService.generateContent("Analyze this project structure and provide a high-level architecture overview.", 'architect', projectFiles);
                    notificationService.add('Analysis Complete', 'Architecture overview generated in Memory.', 'success');
                    memoryService.saveMemory({ category: 'architecture', content: analysis, weight: 'high' });
                    setActiveTab('memory');
                  } catch (e) {
                    notificationService.add('Analysis Failed', 'Could not analyze repository.', 'error');
                  }
                }} 
              />
            )}
            {activeTab === 'search' && <SearchPanel files={fileSystem} onSelectMatch={handleSelectFile} />}
            {activeTab === 'memory' && <MemoryPanel />}
            {activeTab === 'git' && (
              <GitPanel 
                files={fileSystem} 
                onStage={handleStageFile} 
                onUnstage={handleUnstageFile} 
                onCommit={handleCommit}
                onPush={handlePush}
                onPull={handlePull}
              />
            )}
            {activeTab === 'problems' && <ProblemsPanel />}
            {activeTab === 'transcription' && <TranscriptionPanel />}
            <div onMouseDown={() => { isResizing.current = 'sidebar'; document.body.style.cursor = 'col-resize'; }} className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-500/50 transition-colors z-50 group mobile-hide" />
            
            {/* Mobile Close Button */}
            <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden absolute top-2 right-2 p-1 bg-black/20 rounded-full text-white/50 hover:text-white">
              <X size={16} />
            </button>
          </div>
        )}

        <div className="flex-grow flex flex-col overflow-hidden bg-[#1e1e1e]/90 relative">
          {/* Mobile Toggles */}
          <div className="lg:hidden absolute top-12 left-4 z-50 flex gap-2">
            {!isSidebarOpen && (
              <button onClick={() => setIsSidebarOpen(true)} className="p-2 bg-[#252526] rounded-md border border-white/10 shadow-xl text-blue-400">
                <Files size={18} />
              </button>
            )}
            {isRightPanelOpen && !isRightPanelVisible && (
              <button onClick={() => setIsRightPanelVisible(true)} className="p-2 bg-[#252526] rounded-md border border-white/10 shadow-xl text-purple-400">
                <Sparkles size={18} />
              </button>
            )}
          </div>

          <div className="flex-grow relative overflow-hidden flex flex-col">
            {isPreviewOpen ? (
                <NeuralSandbox files={fileSystem} onClose={() => setIsPreviewOpen(false)} />
            ) : currentFileItem ? (
              isImageFile ? <ImageViewer 
                  content={currentFileItem.content || ''} 
                  fileName={currentFileItem.name} 
                  fileId={currentFileItem.id}
                  openFiles={fileSystem.filter(f => openFileIds.includes(f.id))}
                  activeFileId={activeFileId || ''}
                  onSelectFile={handleSelectFile}
                  onCloseFile={handleCloseFile}
                />
              : <Editor 
                  content={currentFileItem.content || ''} 
                  onChange={updateFileContent} 
                  fileName={currentFileItem.name} 
                  fileId={currentFileItem.id} 
                  remoteCursors={Object.values(remoteCursors).filter(c => c.fileId === currentFileItem.id)} 
                  openFiles={fileSystem.filter(f => openFileIds.includes(f.id))}
                  activeFileId={activeFileId || ''}
                  onSelectFile={handleSelectFile}
                  onCloseFile={handleCloseFile}
                  onCursorChange={(line, ch) => setCursorPosition({ line, ch })}
                />
            ) : (
              <ProjectDashboard />
            )}
          </div>
          {isTerminalOpen && (
            <div style={{ height: terminalHeight }} className="border-t border-[#2b2b2b] relative bg-[#1e1e1e]">
              <div onMouseDown={() => { isResizing.current = 'terminal'; document.body.style.cursor = 'row-resize'; }} className="absolute top-0 left-0 right-0 h-1.5 cursor-row-resize hover:bg-blue-500/50 transition-colors z-50 mobile-hide" />
              <Terminal onClose={() => setIsTerminalOpen(false)} files={fileSystem} onCreateFile={handleTerminalCreateFile} onDeleteItem={handleDeleteItem} onCreateFolder={handleTerminalCreateFolder} />
            </div>
          )}
        </div>

        {isRightPanelOpen && isRightPanelVisible && (
          <div 
            style={{ width: rightPanelWidth, boxShadow: `0 0 30px ${theme.glow}` }} 
            className="h-full border-l border-[#1a1a1a] z-20 relative glass-panel right-panel-responsive transition-shadow duration-500"
          >
             <div onMouseDown={() => { isResizing.current = 'right'; document.body.style.cursor = 'col-resize'; }} className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-500/50 transition-colors z-50 mobile-hide" />
             
             {/* Mobile Close Button */}
             <button onClick={() => setIsRightPanelVisible(false)} className="lg:hidden absolute top-2 left-2 p-1 bg-black/20 rounded-full text-white/50 hover:text-white z-50">
               <X size={16} />
             </button>

             {activeTab === 'ai' && <ChatPanel projectFiles={projectFiles} onApplyCode={handleApplyCode} messages={chatMessages} setMessages={setChatMessages} persona={chatPersona} setPersona={setChatPersona} mode={chatMode} setMode={setChatMode} isThinking={chatIsThinking} setIsThinking={setChatIsThinking} input={chatInput} setInput={setChatInput} activeFileContent={currentFileItem?.content || ''} cursorPosition={cursorPosition} />}
             {activeTab === 'orchestrator' && <OrchestrationPanel projectFiles={projectFiles} />}
             {activeTab === 'lsp_inspector' && <LspInspectorPanel />}
             {activeTab === 'web' && <WebSearchPanel />}
             {activeTab === 'voice' && <VoiceKernel persona={chatPersona} />}
             {activeTab === 'image' && <ImageEditorPanel />}
             {activeTab === 'army' && <OneManArmyPanel files={fileSystem} onCreateFile={handleArmyCreateFile} onRefreshExplorer={() => {}} />}
             {activeTab === 'root_army' && <RootArmyPanel files={fileSystem} onCreateFile={handleArmyCreateFile} onRefreshExplorer={() => {}} currentPersona={chatPersona} />}
             {activeTab === 'business' && <BusinessSuite />}
             {activeTab === 'boardroom' && <BoardroomPanel />}
             {activeTab === 'blueprint' && <BlueprintPanel files={fileSystem} onSelectFile={handleSelectFile} />}
             {activeTab === 'marketing' && <MarketingPanel />}
             {activeTab === 'war_room' && <WarRoomPanel />}
             {activeTab === 'auditor' && <KernelAuditor persona={chatPersona} />}
          </div>
        )}
      </div>

      <div className="h-6 flex items-center justify-between px-3 status-bar-blur text-white/90 z-50 select-none font-bold text-[9px] uppercase tracking-widest transition-colors duration-500" style={{ borderTop: `1px solid ${theme.border}` }}>
        <div className="flex items-center gap-4">
          <button onClick={() => setIsTerminalOpen(!isTerminalOpen)} className="flex items-center gap-1.5 hover:text-white transition-colors"><TermIcon size={12} /> TERMINAL</button>
          <button onClick={() => setIsPreviewOpen(!isPreviewOpen)} className="flex items-center gap-1.5 hover:text-white transition-colors"><Monitor size={12} /> {isPreviewOpen ? 'EDITOR' : 'SANDBOX'}</button>
          <button onClick={toggleTheme} className="flex items-center gap-1.5 hover:text-white transition-colors">
            {themeMode === 'dark' ? <Sun size={12} /> : <Moon size={12} />}
            {themeMode === 'dark' ? 'LIGHT' : 'DARK'} MODE
          </button>
        </div>
        <div className="flex items-center gap-4 font-mono">
            <div className="flex items-center gap-2" style={{ color: theme.accent }}>
                <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> KERNEL_ENGAGED
            </div>
            <div className="opacity-40">{chatPersona.toUpperCase()}_MODE</div>
        </div>
      </div>

      {/* Real-time Notifications Container */}
      <div className="fixed bottom-10 right-10 z-[100] flex flex-col gap-3 max-w-sm pointer-events-none">
         {notifications.map(notif => (
             <div 
                key={notif.id} 
                className={`pointer-events-auto bg-[#252526] border-l-4 rounded shadow-2xl p-3 flex gap-3 items-start animate-in slide-in-from-right-10 fade-in duration-300 ${
                    notif.type === 'error' ? 'border-red-500' :
                    notif.type === 'warning' ? 'border-orange-500' :
                    notif.type === 'success' ? 'border-emerald-500' :
                    notif.type === 'ai' ? 'border-purple-500' : 'border-blue-500'
                }`}
             >
                <div className="mt-0.5">{getNotifyIcon(notif.type)}</div>
                <div className="flex-grow">
                    <div className="flex justify-between items-start">
                        <h4 className="text-[11px] font-bold text-white uppercase tracking-wider">{notif.title}</h4>
                        <button onClick={() => notificationService.remove(notif.id)} className="text-[#666] hover:text-white"><X size={12} /></button>
                    </div>
                    <p className="text-[11px] text-[#ccc] leading-snug mt-1">{notif.message}</p>
                    {notif.action && (
                        <button 
                            onClick={() => { notif.action?.(); notificationService.remove(notif.id); }}
                            className="mt-2 text-[10px] font-bold bg-[#333] hover:bg-[#444] px-2 py-1 rounded text-white transition-colors uppercase"
                        >
                            {notif.actionLabel || 'Execute'}
                        </button>
                    )}
                </div>
             </div>
         ))}
      </div>
    </div>
  );
};

export default App;
