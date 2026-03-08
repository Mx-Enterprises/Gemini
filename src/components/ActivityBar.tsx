import React from 'react';
import { SidebarTab } from '../types';
import { Files, Search, GitBranch, Bug, Mic, Bot, Globe, Image, Users, Briefcase, LayoutTemplate, Megaphone, ShieldAlert, Cpu, Activity, LayoutDashboard, Settings, BookOpen } from 'lucide-react';

interface ActivityBarProps {
  activeTab: SidebarTab;
  setActiveTab: (tab: SidebarTab) => void;
  enabledTabs: Record<string, boolean>;
}

export default function ActivityBar({ activeTab, setActiveTab, enabledTabs }: ActivityBarProps) {
  const items = [
    { id: 'explorer', icon: Files, label: 'Explorer' },
    { id: 'search', icon: Search, label: 'Search' },
    { id: 'git', icon: GitBranch, label: 'Source Control' },
    { id: 'problems', icon: Bug, label: 'Problems' },
    { id: 'transcription', icon: Mic, label: 'Transcription' },
    { spacer: true },
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'ai', icon: Bot, label: 'AI Chat' },
    { id: 'web', icon: Globe, label: 'Web Search' },
    { id: 'image', icon: Image, label: 'Image Editor' },
    { id: 'army', icon: Users, label: 'One Man Army' },
    { id: 'business', icon: Briefcase, label: 'Business Suite' },
    { id: 'knowledge_nexus', icon: BookOpen, label: 'Knowledge Nexus' },
    { id: 'blueprint', icon: LayoutTemplate, label: 'Blueprint' },
    { id: 'marketing', icon: Megaphone, label: 'Marketing' },
    { id: 'war_room', icon: ShieldAlert, label: 'War Room' },
    { id: 'orchestrator', icon: Cpu, label: 'Orchestrator' },
    { id: 'auditor', icon: Activity, label: 'Auditor' },
    { spacer: true },
    { id: 'settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <div className="w-12 bg-[#1e1e1e] border-r border-[#2b2b2b] flex flex-col items-center py-2 gap-2 z-50 overflow-y-auto custom-scrollbar hide-scrollbar">
      {items.map((item, i) => {
        if (item.spacer) return <div key={i} className="flex-1 min-h-[1rem]" />;
        
        // Check if tab is enabled (default to true if not explicitly false)
        if (enabledTabs[item.id] === false) return null;

        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id as SidebarTab)}
            className={`p-2 rounded-md transition-all relative group ${isActive ? 'text-white bg-[#37373d]' : 'text-gray-500 hover:text-gray-300'}`}
            title={item.label}
          >
            <Icon size={20} strokeWidth={1.5} />
            {isActive && (
              <div className="absolute left-0 top-2 bottom-2 w-0.5 bg-blue-500 rounded-r" />
            )}
          </button>
        );
      })}
    </div>
  );
}
