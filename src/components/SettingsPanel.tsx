import React, { useState, useEffect } from 'react';
import { Settings, Check, X, Keyboard, Download, Folder, Server, Palette } from 'lucide-react';
import { EditorKeymap } from '../types';
import { memoryService, WorkspaceSettings } from '../services/memoryService';

interface SettingsPanelProps {
  enabledTabs: Record<string, boolean>;
  setEnabledTabs: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  editorKeymap: EditorKeymap;
  setEditorKeymap: (keymap: EditorKeymap) => void;
  onExportProject: (target: 'vscode' | 'intellij') => void;
}

const AGENTS_AND_COMPONENTS = [
  { id: 'explorer', label: 'File Explorer', category: 'Core' },
  { id: 'search', label: 'Search', category: 'Core' },
  { id: 'git', label: 'Source Control', category: 'Core' },
  { id: 'problems', label: 'Problems', category: 'Core' },
  { id: 'dashboard', label: 'Dashboard', category: 'Core' },
  { id: 'ai', label: 'AI Chat', category: 'Agents' },
  { id: 'web', label: 'Web Search', category: 'Agents' },
  { id: 'image', label: 'Image Editor', category: 'Agents' },
  { id: 'transcription', label: 'Transcription', category: 'Agents' },
  { id: 'army', label: 'One Man Army', category: 'Agents' },
  { id: 'business', label: 'Business Suite', category: 'Agents' },
  { id: 'blueprint', label: 'Blueprint', category: 'Agents' },
  { id: 'marketing', label: 'Marketing', category: 'Agents' },
  { id: 'war_room', label: 'War Room', category: 'Agents' },
  { id: 'orchestrator', label: 'Orchestrator', category: 'Agents' },
  { id: 'auditor', label: 'Auditor', category: 'Agents' },
];

export default function SettingsPanel({ enabledTabs, setEnabledTabs, editorKeymap, setEditorKeymap, onExportProject }: SettingsPanelProps) {
  const [workspaceSettings, setWorkspaceSettings] = useState<WorkspaceSettings>({
    defaultProjectPath: '/workspace',
    languageServers: 'typescript-language-server',
    themePreference: 'dark'
  });

  useEffect(() => {
    setWorkspaceSettings(memoryService.getWorkspaceSettings());
  }, []);

  const handleWorkspaceSettingChange = (key: keyof WorkspaceSettings, value: string) => {
    const newSettings = { ...workspaceSettings, [key]: value };
    setWorkspaceSettings(newSettings);
    memoryService.saveWorkspaceSettings(newSettings);
  };

  const toggleTab = (id: string) => {
    setEnabledTabs(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const categories = Array.from(new Set(AGENTS_AND_COMPONENTS.map(item => item.category)));

  return (
    <div className="h-full flex flex-col bg-[#1e1e1e] text-[#cccccc] overflow-y-auto custom-scrollbar">
      <div className="p-4 border-b border-[#2b2b2b] flex items-center gap-2">
        <Settings size={18} className="text-gray-400" />
        <h2 className="text-sm font-semibold text-white uppercase tracking-wider">Component & Agent Manager</h2>
      </div>
      
      <div className="p-4 space-y-6">
        {/* API Configuration */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest border-b border-[#2b2b2b] pb-1 flex items-center gap-2">
            <Settings size={12} /> API Configuration
          </h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between p-2 bg-[#252526] rounded border border-[#2b2b2b]">
              <span className="text-sm text-gray-300">Gemini API Key</span>
              <button 
                onClick={() => {
                  // @ts-expect-error - window.aistudio is injected by the platform
                  if (window.aistudio && window.aistudio.openSelectKey) {
                    // @ts-expect-error - window.aistudio is injected by the platform
                    window.aistudio.openSelectKey();
                  } else {
                    alert("API key selection is managed by the platform.");
                  }
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1 rounded transition-colors"
              >
                Manage Key
              </button>
            </div>
          </div>
        </div>

        {/* Workspace Settings */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest border-b border-[#2b2b2b] pb-1 flex items-center gap-2">
            <Folder size={12} /> Workspace Settings
          </h3>
          <div className="space-y-2">
            <div className="flex flex-col gap-1 p-2 bg-[#252526] rounded border border-[#2b2b2b]">
              <span className="text-sm text-gray-300">Default Project Path</span>
              <input 
                type="text"
                value={workspaceSettings.defaultProjectPath}
                onChange={(e) => handleWorkspaceSettingChange('defaultProjectPath', e.target.value)}
                className="bg-[#1e1e1e] text-white text-xs border border-[#3e3e42] rounded px-2 py-1 outline-none focus:border-blue-500 w-full"
                placeholder="/workspace"
              />
            </div>
            <div className="flex flex-col gap-1 p-2 bg-[#252526] rounded border border-[#2b2b2b]">
              <span className="text-sm text-gray-300 flex items-center gap-2"><Server size={14} /> Language Servers</span>
              <input 
                type="text"
                value={workspaceSettings.languageServers}
                onChange={(e) => handleWorkspaceSettingChange('languageServers', e.target.value)}
                className="bg-[#1e1e1e] text-white text-xs border border-[#3e3e42] rounded px-2 py-1 outline-none focus:border-blue-500 w-full"
                placeholder="typescript-language-server, pyright"
              />
            </div>
            <div className="flex items-center justify-between p-2 bg-[#252526] rounded border border-[#2b2b2b]">
              <span className="text-sm text-gray-300 flex items-center gap-2"><Palette size={14} /> Theme Preference</span>
              <select 
                value={workspaceSettings.themePreference} 
                onChange={(e) => handleWorkspaceSettingChange('themePreference', e.target.value)}
                className="bg-[#1e1e1e] text-white text-xs border border-[#3e3e42] rounded px-2 py-1 outline-none focus:border-blue-500"
              >
                <option value="dark">Dark</option>
                <option value="light">Light</option>
                <option value="system">System</option>
              </select>
            </div>
          </div>
        </div>

        {/* Editor Settings */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest border-b border-[#2b2b2b] pb-1 flex items-center gap-2">
            <Keyboard size={12} /> Editor Configuration
          </h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between p-2 bg-[#252526] rounded border border-[#2b2b2b]">
              <span className="text-sm text-gray-300">Keymap Preference</span>
              <select 
                value={editorKeymap} 
                onChange={(e) => setEditorKeymap(e.target.value as EditorKeymap)}
                className="bg-[#1e1e1e] text-white text-xs border border-[#3e3e42] rounded px-2 py-1 outline-none focus:border-blue-500"
              >
                <option value="vscode">VS Code (Default)</option>
                <option value="intellij">IntelliJ IDEA</option>
              </select>
            </div>
          </div>
        </div>

        {/* Project Export */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest border-b border-[#2b2b2b] pb-1 flex items-center gap-2">
            <Download size={12} /> Project Export
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <button 
              onClick={() => onExportProject('vscode')}
              className="flex items-center justify-center gap-2 p-2 bg-[#252526] hover:bg-[#2a2d2e] rounded border border-[#2b2b2b] text-xs transition-colors"
            >
              <Download size={12} className="text-blue-400" />
              VS Code Config
            </button>
            <button 
              onClick={() => onExportProject('intellij')}
              className="flex items-center justify-center gap-2 p-2 bg-[#252526] hover:bg-[#2a2d2e] rounded border border-[#2b2b2b] text-xs transition-colors"
            >
              <Download size={12} className="text-purple-400" />
              IntelliJ Config
            </button>
          </div>
        </div>

        <p className="text-xs text-gray-400 mt-4">
          Toggle individual components and agents on or off to customize your workspace.
        </p>

        {categories.map(category => (
          <div key={category} className="space-y-3">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest border-b border-[#2b2b2b] pb-1">
              {category}
            </h3>
            <div className="space-y-2">
              {AGENTS_AND_COMPONENTS.filter(item => item.category === category).map(item => {
                const isEnabled = enabledTabs[item.id] !== false; // default true
                return (
                  <div key={item.id} className="flex items-center justify-between p-2 bg-[#252526] rounded border border-[#2b2b2b]">
                    <span className="text-sm text-gray-300">{item.label}</span>
                    <button
                      onClick={() => toggleTab(item.id)}
                      className={`w-10 h-5 rounded-full relative transition-colors ${isEnabled ? 'bg-blue-600' : 'bg-gray-600'}`}
                    >
                      <div className={`absolute top-0.5 bottom-0.5 w-4 bg-white rounded-full transition-transform flex items-center justify-center ${isEnabled ? 'translate-x-5' : 'translate-x-0.5'}`}>
                        {isEnabled ? <Check size={10} className="text-blue-600" /> : <X size={10} className="text-gray-600" />}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
