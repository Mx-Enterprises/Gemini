
import React from 'react';
import { Files, Search, Sparkles, Image as ImageIcon, Settings, User, Brain, GitBranch } from 'lucide-react';
import { SidebarTab } from '../types';

interface ActivityBarProps {
  activeTab: SidebarTab;
  setActiveTab: (tab: SidebarTab) => void;
}

const ActivityBar: React.FC<ActivityBarProps> = ({ activeTab, setActiveTab }) => {
  const items: { id: SidebarTab; icon: React.ReactNode; label: string }[] = [
    { id: 'explorer', icon: <Files size={24} />, label: 'Explorer' },
    { id: 'search', icon: <Search size={24} />, label: 'Search' },
    { id: 'git', icon: <GitBranch size={24} />, label: 'Source Control' },
    { id: 'ai', icon: <Sparkles size={24} />, label: 'AI Chat' },
    { id: 'memory', icon: <Brain size={24} />, label: 'Neural Memory' },
    { id: 'image', icon: <ImageIcon size={24} />, label: 'Image Editor' },
  ];

  return (
    <div className="w-12 h-full bg-[#333333] flex flex-col items-center py-4 space-y-4 border-r border-[#252526]">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => setActiveTab(item.id)}
          className={`p-2 transition-colors ${
            activeTab === item.id 
              ? 'text-white border-l-2 border-white' 
              : 'text-[#858585] hover:text-white'
          }`}
          title={item.label}
        >
          {item.icon}
        </button>
      ))}
      <div className="flex-grow" />
      <button onClick={() => setActiveTab('settings')} className="p-2 text-[#858585] hover:text-white">
        <Settings size={24} />
      </button>
      <button className="p-2 text-[#858585] hover:text-white pb-4">
        <User size={24} />
      </button>
    </div>
  );
};

export default ActivityBar;
