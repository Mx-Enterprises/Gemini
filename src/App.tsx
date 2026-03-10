import React, { useState, useEffect, useRef, useCallback } from 'react';
import JSZip from 'jszip';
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
import ImageViewer from './components/ImageViewer';
import TranscriptionPanel from './components/TranscriptionPanel';
import OneManArmyPanel from './components/OneManArmyPanel';
import RootArmyPanel from './components/RootArmyPanel';
import BusinessSuite from './components/BusinessSuite';
import BoardroomPanel from './components/BoardroomPanel';
import OrchestrationPanel from './components/OrchestrationPanel';
import WarRoomPanel from './components/WarRoomPanel';
import MarketingPanel from './components/MarketingPanel';
import BlueprintPanel from './components/BlueprintPanel';
import ProjectDashboard from './components/ProjectDashboard';
import NeuralSandbox from './components/NeuralSandbox';
import KernelAuditor from './components/KernelAuditor';
import WebSearchPanel from './components/WebSearchPanel';
import CommandPalette from './components/CommandPalette';
import ProblemsPanel from './components/ProblemsPanel';
import LspInspectorPanel from './components/LspInspectorPanel';
import SettingsPanel from './components/SettingsPanel';
import { useVoice } from './context/VoiceContext';
import KnowledgeNexus from './components/KnowledgeNexus';
import { DashboardView, GeneratorView } from './components/DashboardComponents';
import { TermsOfService } from './components/TermsOfService';
import { SidebarTab, FileSystemItem, File, Message, ChatPersona, Notification, RemoteCursor, EditorKeymap, VoiceCommand, EditorCommand } from './types';
import { lspService, Diagnostic } from './services/lspService';
import { HelpOverlay } from './components/HelpOverlay';
import { Terminal as TermIcon, Monitor, Radio, X, HelpCircle, Sun, Moon, AlertTriangle, AlertOctagon } from 'lucide-react';
import { memoryService } from './services/memoryService';
import { loggerService } from './services/loggerService';
import { notificationService } from './services/notificationService';
import { collaborationService } from './services/collaborationService';
import { geminiService } from './services/geminiService';
import { SNIPPETS, SnippetKey } from './snippets';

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
  const { setLastCommand } = useVoice();
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState<boolean>(false);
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
  
  const [enabledTabs, setEnabledTabs] = useState<Record<string, boolean>>({});
  
  // Command Palette State
  const [isCmdPaletteOpen, setIsCmdPaletteOpen] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [editorCommand, setEditorCommand] = useState<EditorCommand>(null);

  const [chatMessages, setChatMessages] = useState<Message[]>(() => {
    const saved = memoryService.getChatHistory();
    return saved.map(m => ({ ...m, timestamp: m.timestamp || Date.now() }));
  });
  const [chatPersona, setChatPersona] = useState<ChatPersona>('engineer');
  const [chatMode, setChatMode] = useState<'normal' | 'search' | 'fast'>('normal');
  const [chatIsThinking, setChatIsThinking] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>(
    () => (localStorage.getItem('themeMode') as 'dark' | 'light') || 'dark'
  );
  
  // Notifications State
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // LSP Diagnostics State
  const [diagnostics, setDiagnostics] = useState<Record<string, number>>({});

  // Collaboration State
  const [remoteCursors, setRemoteCursors] = useState<Record<string, RemoteCursor>>({});

  // Editor State
  const [editorKeymap, setEditorKeymap] = useState<EditorKeymap>('vscode');

  useEffect(() => {
    lspService.initialize();
    const handleDiagnostics = (diags: Record<string, Diagnostic[]>) => {
      const counts: Record<string, number> = {};
      Object.keys(diags).forEach(fileId => {
        counts[fileId] = diags[fileId].length;
      });
      setDiagnostics(counts);
    };
    lspService.on('diagnostics', handleDiagnostics);
    return () => {
      lspService.off('diagnostics', handleDiagnostics);
    };
  }, []);

  const handleExportProject = async (target: 'vscode' | 'intellij') => {
    try {
      const zip = new JSZip();
      
      // Helper to reconstruct path
      const getFilePath = (item: FileSystemItem, allItems: FileSystemItem[]): string => {
        if (!item.parentId) return item.name;
        const parent = allItems.find(i => i.id === item.parentId);
        return parent ? `${getFilePath(parent, allItems)}/${item.name}` : item.name;
      };

      // Add all files
      fileSystem.forEach(file => {
        if (file.type === 'file' && file.content) {
          const path = getFilePath(file, fileSystem);
          zip.file(path, file.content);
        }
      });

      if (target === 'vscode') {
        const vscodeSettings = {
          "editor.fontSize": 14,
          "editor.fontFamily": "'JetBrains Mono', 'Fira Code', monospace",
          "editor.formatOnSave": true,
          "editor.tabSize": 2,
          "workbench.colorTheme": "Default Dark Modern",
          "files.exclude": {
            "**/.git": true,
            "**/.DS_Store": true,
            "**/node_modules": true
          }
        };
        zip.folder(".vscode")?.file("settings.json", JSON.stringify(vscodeSettings, null, 2));
      } else if (target === 'intellij') {
        const ideaXml = `<?xml version="1.0" encoding="UTF-8"?>
<project version="4">
  <component name="ProjectRootManager" version="2" languageLevel="JDK_1_8" default="true" />
  <component name="VcsDirectoryMappings">
    <mapping directory="$PROJECT_DIR$" vcs="Git" />
  </component>
</project>`;
        zip.folder(".idea")?.file("misc.xml", ideaXml);
        zip.folder(".idea")?.file("modules.xml", `<?xml version="1.0" encoding="UTF-8"?>
<project version="4">
  <component name="ProjectModuleManager">
    <modules>
      <module fileurl="file://$PROJECT_DIR$/.idea/project.iml" filepath="$PROJECT_DIR$/.idea/project.iml" />
    </modules>
  </component>
</project>`);
        zip.folder(".idea")?.file("project.iml", `<?xml version="1.0" encoding="UTF-8"?>
<module type="WEB_MODULE" version="4">
  <component name="NewModuleRootManager">
    <content url="file://$MODULE_DIR$">
      <excludeFolder url="file://$MODULE_DIR$/.tmp" />
      <excludeFolder url="file://$MODULE_DIR$/temp" />
      <excludeFolder url="file://$MODULE_DIR$/tmp" />
    </content>
    <orderEntry type="inheritedJdk" />
    <orderEntry type="sourceFolder" forTests="false" />
  </component>
</module>`);
      }

      const content = await zip.generateAsync({ type: "blob" });
      const url = window.URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `gemini-studio-${target}-export.zip`;
      a.click();
      window.URL.revokeObjectURL(url);
      notificationService.add('Export Complete', `Project exported for ${target === 'vscode' ? 'VS Code' : 'IntelliJ IDEA'}.`, 'success');
    } catch (error) {
      console.error('Export failed:', error);
      notificationService.add('Export Failed', 'Could not generate export package.', 'error');
    }
  };

  // Theming Variables based on Persona
  const getThemeColors = () => {
    switch(chatPersona) {
      case 'root': return { accent: '#ef4444', border: '#7f1d1d', glow: 'rgba(239,68,68,0.2)' }; // Red
      case 'engineer': return { accent: '#3b82f6', border: '#1e3a8a', glow: 'rgba(59,130,246,0.2)' }; // Blue
      case 'sales': return { accent: '#22c55e', border: '#14532d', glow: 'rgba(34,197,94,0.2)' }; // Green
      case 'hacker': return { accent: '#a855f7', border: '#581c87', glow: 'rgba(168,85,247,0.2)' }; // Purple
      case 'hr': return { accent: '#ec4899', border: '#831843', glow: 'rgba(236,72,153,0.2)' }; // Pink
      case 'secretary': return { accent: '#14b8a6', border: '#0f766e', glow: 'rgba(20,184,166,0.2)' }; // Teal
      case 'legal': return { accent: '#64748b', border: '#334155', glow: 'rgba(100,116,139,0.2)' }; // Slate
      case 'tax': return { accent: '#f59e0b', border: '#b45309', glow: 'rgba(245,158,11,0.2)' }; // Amber
      default: return { accent: '#007acc', border: '#2b2b2b', glow: 'rgba(0,122,204,0.15)' }; // Default
    }
  };
  const theme = getThemeColors();

  useEffect(() => {
    const accepted = localStorage.getItem('terms_accepted');
    if (accepted === 'true') {
      setHasAcceptedTerms(true);
    }
    
    if (chatMessages.length === 0) {
      setChatMessages([{
        id: 'welcome',
        role: 'assistant',
        content: "Welcome to your 1-Man Empire OS. I am ready to assist you.\n\n**New Personas Available:**\n- **HR Manager**: Payroll & Team Management\n- **Secretary**: Task Scheduling & Operations\n- **Legal Counsel**: Global Law & Compliance\n- **Tax Agent**: Tax Codes & Offsets\n\nSelect a persona to begin.",
        timestamp: Date.now()
      }]);
    }
  }, []);

  const handleAcceptTerms = () => {
    localStorage.setItem('terms_accepted', 'true');
    setHasAcceptedTerms(true);
  };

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
            if (window.aistudio?.hasSelectedApiKey) {
                const has = await window.aistudio.hasSelectedApiKey();
                if (!has) {
                    notificationService.add('API Key Required', 'Please select a Google AI Studio key to enable neural features.', 'warning', 'Select Key', () => window.aistudio?.openSelectKey());
                }
            }
        } catch (e: unknown) {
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
    lspService.validateCode(activeFileId, newContent);
  };

  const handleApplyCode = (code: string) => {
    if (!activeFileId) {
      notificationService.add('Apply Failed', 'No active file open in editor.', 'error');
      return;
    }
    setEditorCommand({ type: 'insert_snippet', snippet: code });
    setTimeout(() => setEditorCommand(null), 100);
    loggerService.info('Editor', 'Applied Neural Patch.');
    notificationService.add('Patch Applied', 'Code inserted into current file.', 'success');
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
    // Simple default name logic
    let name = type === 'folder' ? 'New Folder' : 'new_file.ts';
    let counter = 1;
    while (fileSystem.some(f => f.parentId === parentId && f.name === name)) {
        name = type === 'folder' ? `New Folder ${counter}` : `new_file_${counter}.ts`;
        counter++;
    }
    
    const newItem: FileSystemItem = { 
        id, 
        name, 
        type, 
        parentId, 
        content: type === 'file' ? '' : undefined, 
        language: 'typescript',
        gitStatus: 'untracked' 
    };
    setFileSystem(prev => [...prev, newItem]);
    if (type === 'file') {
      handleSelectFile(id);
    }
    // Ideally we would trigger rename here, but state is local to FileTreeItem
    notificationService.add('File System', `Created ${name}`, 'success');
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

  const handleArmyCreateFile = (filePath: string, content: string) => {
    const fileName = filePath.split(/[/\\]/).pop() || 'file.ts';
    const extension = fileName.split('.').pop()?.toLowerCase();
    let language = 'typescript';
    if (extension === 'md') language = 'markdown';
    else if (extension === 'json') language = 'json';
    else if (extension === 'css') language = 'css';
    else if (extension === 'html') language = 'html';
    else if (extension === 'js' || extension === 'jsx') language = 'javascript';

    const id = Math.random().toString(36).substr(2, 9);
    setFileSystem(prev => [...prev, { id, name: fileName, type: 'file', parentId: null, content, language }]);
    handleSelectFile(id);
  };

  // Voice Command Handler
  const handleVoiceCommand = (command: VoiceCommand) => {
    loggerService.info('VoiceKernel', `Received command: ${command.type} -> ${command.action}`);
    setLastCommand(command);
    
    if (command.action === 'insert_snippet' && command.target) {
        const snippetName = command.target as SnippetKey;
        if (SNIPPETS[snippetName]) {
            setEditorCommand({ type: 'insert_snippet', snippet: SNIPPETS[snippetName] });
            setTimeout(() => setEditorCommand(null), 100);
            notificationService.add('Voice Command', `Inserted ${snippetName} snippet.`, 'success');
        } else {
             notificationService.add('Voice Command', `Unknown snippet: ${snippetName}`, 'warning');
        }
    } else if (command.action === 'open_command_palette') {
      setIsCmdPaletteOpen(true);
      notificationService.add('Voice Command', 'Opening Command Palette', 'ai');
    } else if (command.type === 'NAVIGATE' && command.target) {
      const targetTab = command.target.toLowerCase() as SidebarTab;
      if (['explorer', 'dashboard', 'business', 'boardroom', 'blueprint', 'marketing', 'war_room', 'orchestrator', 'auditor', 'voice', 'army', 'ai', 'web', 'image', 'git', 'problems', 'transcription', 'settings'].includes(targetTab)) {
        setActiveTab(targetTab);
        notificationService.add('Voice Navigation', `Switched to ${command.target}`, 'ai');
      }
    } else if (command.type === 'FILE') {
      if (command.action === 'search') {
        setIsCmdPaletteOpen(true);
        notificationService.add('Voice Command', 'Searching files...', 'ai');
      } else if (command.action === 'create_folder' && command.target) {
        const folderName = command.target;
        const id = Math.random().toString(36).substr(2, 9);
        const newFolder: FileSystemItem = { 
          id, 
          name: folderName, 
          type: 'folder', 
          parentId: null,
          gitStatus: 'untracked'
        };
        setFileSystem(prev => [...prev, newFolder]);
        setActiveTab('explorer');
        notificationService.add('Voice Command', `Created folder: ${folderName}`, 'success');
      } else if (command.action === 'create_file' && command.target) {
        const fileName = command.target;
        const id = Math.random().toString(36).substr(2, 9);
        const newFile: FileSystemItem = { 
          id, 
          name: fileName, 
          type: 'file', 
          parentId: null,
          content: '',
          language: 'typescript',
          gitStatus: 'untracked'
        };
        setFileSystem(prev => [...prev, newFile]);
        setActiveTab('explorer');
        handleSelectFile(id);
        notificationService.add('Voice Command', `Created file: ${fileName}`, 'success');
      } else if (command.action === 'open' && command.target) {
        const fileName = command.target.toLowerCase();
        const file = fileSystem.find(f => f.type === 'file' && f.name.toLowerCase().includes(fileName));
        
        if (file) {
          handleSelectFile(file.id);
          setActiveTab('explorer');
          notificationService.add('Voice Command', `Opened ${file.name}`, 'success');
        } else {
          notificationService.add('Voice Command', `File not found: ${command.target}`, 'error');
        }
      } else if (command.action === 'rename' && command.target && command.payload) {
          // payload should contain newName
          const targetName = command.target.toLowerCase();
          const item = fileSystem.find(f => f.name.toLowerCase().includes(targetName));
          if (item) {
              handleRenameItem(item.id, command.payload as string);
              notificationService.add('Voice Command', `Renamed ${item.name} to ${command.payload}`, 'success');
          }
      } else if (command.action === 'delete' && command.target) {
          const targetName = command.target.toLowerCase();
          const item = fileSystem.find(f => f.name.toLowerCase().includes(targetName));
          if (item) {
              handleDeleteItem(item.id);
              notificationService.add('Voice Command', `Deleted ${item.name}`, 'success');
          }
      }
    }
  };

  const handleCmdAction = (action: string) => {
      switch(action) {
          case 'toggle_terminal': setIsTerminalOpen(prev => !prev); break;
          case 'toggle_sandbox': setIsPreviewOpen(prev => !prev); break;
          case 'clear_memory': memoryService.clearSessionContext(); notificationService.add('System', 'Memory Purged', 'info'); break;
          case 'audit': setActiveTab('auditor'); break;
          case 'lsp': setActiveTab('lsp_inspector'); break;
      }
  };

  const currentFileItem = fileSystem.find(f => f.id === activeFileId && f.type === 'file');
  const projectFiles: File[] = fileSystem.filter(item => item.type === 'file').map(item => ({ id: item.id, name: item.name, content: item.content || '', language: item.language || 'typescript' }));
  const isImageFile = currentFileItem && /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(currentFileItem.name);

  const isRightPanelOpen = (activeTab === 'ai' || activeTab === 'web' || activeTab === 'image' || activeTab === 'transcription' || activeTab === 'voice' || activeTab === 'army' || activeTab === 'root_army' || activeTab === 'business' || activeTab === 'boardroom' || activeTab === 'blueprint' || activeTab === 'marketing' || activeTab === 'war_room' || activeTab === 'auditor' || activeTab === 'orchestrator' || activeTab === 'dashboard' || activeTab === 'generator' || activeTab === 'knowledge_nexus');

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

  if (!hasAcceptedTerms) {
    return <TermsOfService onAccept={handleAcceptTerms} />;
  }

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
        onSwitchKeymap={(keymap) => {
          setEditorKeymap(keymap);
          notificationService.add('Keymap Switched', `Editor keymap set to ${keymap === 'vscode' ? 'VS Code' : 'IntelliJ IDEA'}.`, 'success');
        }}
        onExportProject={handleExportProject}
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
             <button 
               onClick={() => setShowHelp(true)}
               className="p-1 hover:bg-[#3e3e42] rounded text-gray-400 hover:text-white transition-colors"
               title="Show Help for Current Panel"
             >
               <HelpCircle size={14} />
             </button>
        </div>
      </div>

      {showHelp && (
        <HelpOverlay 
          panelId={activeTab} 
          onClose={() => setShowHelp(false)} 
        />
      )}

      <div className="flex-grow flex overflow-hidden relative">
        <ActivityBar activeTab={activeTab} setActiveTab={setActiveTab} enabledTabs={enabledTabs} />
        
        {isSidebarOpen && (
          <div 
            style={{ width: sidebarWidth }} 
            className="h-full glass-panel sidebar-responsive flex flex-col border-r border-[#1a1a1a] overflow-hidden relative"
          >
            {activeTab === 'explorer' && (
              <FileExplorer 
                items={fileSystem} 
                activeFileId={activeFileId} 
                diagnostics={diagnostics}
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
                  } catch {
                    notificationService.add('Analysis Failed', 'Could not analyze repository.', 'error');
                  }
                }} 
              />
            )}
            {activeTab === 'search' && <SearchPanel files={fileSystem} onSelectMatch={handleSelectFile} />}
            {activeTab === 'memory' && <MemoryPanel />}
            {activeTab === 'git' && <GitPanel currentCode={currentFileItem?.content || ''} />}
            {activeTab === 'problems' && <ProblemsPanel />}
            {activeTab === 'transcription' && <TranscriptionPanel />}
            {activeTab === 'dashboard' && <div className="p-4 text-gray-400">Dashboard active in main view.</div>}
            {activeTab === 'generator' && <div className="p-4 text-gray-400">Generator active in main view.</div>}
            {activeTab === 'settings' && (
              <SettingsPanel 
                enabledTabs={enabledTabs} 
                setEnabledTabs={setEnabledTabs} 
                editorKeymap={editorKeymap}
                setEditorKeymap={setEditorKeymap}
                onExportProject={handleExportProject}
              />
            )}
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
                <div className="w-4 h-4 bg-blue-400 rounded-sm" />
              </button>
            )}
            {isRightPanelOpen && !isRightPanelVisible && (
              <button onClick={() => setIsRightPanelVisible(true)} className="p-2 bg-[#252526] rounded-md border border-white/10 shadow-xl text-purple-400">
                <div className="w-4 h-4 bg-purple-400 rounded-full" />
              </button>
            )}
          </div>

          <div className="flex-grow relative overflow-hidden flex flex-col">
            {activeTab === 'dashboard' ? (
              <DashboardView onNavigate={setActiveTab} />
            ) : activeTab === 'generator' ? (
              <GeneratorView />
            ) : isPreviewOpen ? (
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
                  keymap={editorKeymap}
                  command={editorCommand}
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

        {isRightPanelOpen && isRightPanelVisible && activeTab !== 'dashboard' && activeTab !== 'generator' && (
          <div 
            style={{ width: rightPanelWidth, boxShadow: `0 0 30px ${theme.glow}` }} 
            className="h-full border-l border-[#1a1a1a] z-20 relative glass-panel right-panel-responsive transition-shadow duration-500"
          >
             <div onMouseDown={() => { isResizing.current = 'right'; document.body.style.cursor = 'col-resize'; }} className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-500/50 transition-colors z-50 mobile-hide" />
             
             {/* Mobile Close Button */}
             <button onClick={() => setIsRightPanelVisible(false)} className="lg:hidden absolute top-2 left-2 p-1 bg-black/20 rounded-full text-white/50 hover:text-white z-50">
               <X size={16} />
             </button>

             {activeTab === 'ai' && <ChatPanel projectFiles={projectFiles} onApplyCode={handleApplyCode} messages={chatMessages} setMessages={setChatMessages} persona={chatPersona} setPersona={setChatPersona} mode={chatMode} setMode={setChatMode} isThinking={chatIsThinking} setIsThinking={setChatIsThinking} input={chatInput} setInput={setChatInput} />}
             {activeTab === 'web' && <WebSearchPanel />}
             {activeTab === 'voice' && <VoiceKernel persona={chatPersona} onCommand={handleVoiceCommand} />}
             {activeTab === 'image' && <ImageEditorPanel />}
             {activeTab === 'army' && <OneManArmyPanel files={fileSystem} onCreateFile={handleArmyCreateFile} onRefreshExplorer={() => {}} />}
             {activeTab === 'root_army' && <RootArmyPanel files={fileSystem} onCreateFile={handleArmyCreateFile} onRefreshExplorer={() => {}} currentPersona={chatPersona} />}
             {activeTab === 'business' && <BusinessSuite />}
             {activeTab === 'knowledge_nexus' && <KnowledgeNexus files={fileSystem} onSelectFile={handleSelectFile} onCreateFile={handleArmyCreateFile} />}
             {activeTab === 'orchestration' && <OrchestrationPanel />}
             {activeTab === 'war_room' && <WarRoomPanel />}
             {activeTab === 'marketing' && <MarketingPanel />}
             {activeTab === 'blueprint' && <BlueprintPanel />}
             {activeTab === 'boardroom' && <BoardroomPanel />}
             {activeTab === 'auditor' && <KernelAuditor persona={chatPersona} />}
             { activeTab === 'lsp_inspector' && <LspInspectorPanel /> }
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
