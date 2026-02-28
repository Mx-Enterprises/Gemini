
import React from 'react';
import { Files, Search, Sparkles, Image as ImageIcon, Settings, User, Brain, GitBranch, Package, Mic, Radio, Swords, Briefcase, MessageSquareShare, LayoutGrid, Megaphone, Target, ShieldAlert, Skull, Globe, AlertCircle, Layers, Activity } from 'lucide-react';
import { SidebarTab } from '../types';

interface ActivityBarProps {
  activeTab: SidebarTab;
  setActiveTab: (tab: SidebarTab) => void;
}

const ActivityBar: React.FC<ActivityBarProps> = ({ activeTab, setActiveTab }) => {
  const items: { id: SidebarTab; icon: React.ReactNode; label: string }[] = [
    { id: 'explorer', icon: <Files size={22} />, label: 'Explorer' },
    { id: 'search', icon: <Search size={22} />, label: 'Search' },
    { id: 'web', icon: <Globe size={22} />, label: 'Web Intelligence' },
    { id: 'git', icon: <GitBranch size={22} />, label: 'Source Control' },
    { id: 'problems', icon: <AlertCircle size={22} />, label: 'Problems' },
    { id: 'lsp_inspector', icon: <Activity size={22} />, label: 'LSP Inspector' },
    { id: 'ai', icon: <Sparkles size={22} />, label: 'AI Chat' },
    { id: 'auditor', icon: <ShieldAlert size={22} />, label: 'Kernel Auditor' },
    { id: 'orchestrator', icon: <Layers size={22} />, label: 'Task Orchestrator' },
    { id: 'war_room', icon: <Target size={22} />, label: 'War Room' },
    { id: 'boardroom', icon: <MessageSquareShare size={22} />, label: 'Neural Boardroom' },
    { id: 'blueprint', icon: <LayoutGrid size={22} />, label: 'Synapse Blueprint' },
    { id: 'army', icon: <Swords size={22} />, label: '1-Man Army' },
    { id: 'root_army', icon: <Skull size={22} />, label: 'Omega Protocol' },
    { id: 'business', icon: <Briefcase size={22} />, label: 'Enterprise Suite' },
    { id: 'marketing', icon: <Megaphone size={22} />, label: 'Marketing Engine' },
    { id: 'voice', icon: <Radio size={22} />, label: 'Voice Kernel' },
    { id: 'transcription', icon: <Mic size={22} />, label: 'Transcription' },
    { id: 'memory', icon: <Brain size={22} />, label: 'Memory' },
    { id: 'image', icon: <ImageIcon size={22} />, label: 'Vision' },
    { id: 'distribution', icon: <Package size={22} />, label: 'Package' },
  ];

  return (
    <div className="w-[50px] h-full bg-gray-200 dark:bg-[#333333] flex flex-col items-center py-2 border-r border-gray-300 dark:border-[#2b2b2b] z-30">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => setActiveTab(item.id)}
          className={`relative w-full aspect-square flex items-center justify-center transition-all group ${
            activeTab === item.id 
              ? 'text-gray-900 dark:text-white' 
              : 'text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-[#d7d7d7]'
          }`}
          title={item.label}
        >
          {activeTab === item.id && (
            <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-gray-800 dark:bg-white shadow-[0_0_10px] shadow-gray-800/50 dark:shadow-white/50" />
          )}
          <div className={`transition-transform duration-200 ${activeTab === item.id ? 'scale-110' : 'group-hover:scale-110'}`}>
            {item.icon}
          </div>
        </button>
      ))}
      <div className="flex-grow" />
      <button 
        onClick={() => setActiveTab('settings')} 
        className="w-full aspect-square flex items-center justify-center text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white transition-colors"
      >
        <Settings size={22} />
      </button>
      <button 
        className="w-full aspect-square flex items-center justify-center text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white pb-2 transition-colors"
      >
        <User size={22} />
      </button>
    </div>
  );
};

export default ActivityBar;
