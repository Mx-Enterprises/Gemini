import React from 'react';
import { Megaphone, TrendingUp, Users, Globe, Target, Calendar } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function MarketingPanel() {
  return (
    <div className="h-full flex flex-col bg-[#18181b] text-zinc-300 font-sans overflow-hidden">
      <div className="p-6 border-b border-zinc-800 bg-[#27272a]">
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <Megaphone className="text-pink-500" /> Marketing Command Center
        </h1>
        <p className="text-zinc-400 mt-1">Campaign orchestration and audience analytics</p>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
        {/* Stats Row */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: 'Total Reach', val: '2.4M', change: '+12%', icon: Globe, color: 'text-blue-400' },
            { label: 'Conversion Rate', val: '3.8%', change: '+0.5%', icon: TrendingUp, color: 'text-emerald-400' },
            { label: 'Active Users', val: '45K', change: '+8%', icon: Users, color: 'text-violet-400' },
            { label: 'Ad Spend', val: '$12.5K', change: '-2%', icon: Target, color: 'text-pink-400' },
          ].map((stat, i) => (
            <div key={i} className="bg-[#27272a] p-4 rounded-xl border border-zinc-800">
              <div className="flex justify-between items-start mb-2">
                <div className={cn("p-2 rounded-lg bg-zinc-800", stat.color)}>
                  <stat.icon size={20} />
                </div>
                <span className={cn("text-xs font-bold px-2 py-1 rounded bg-zinc-800", stat.change.startsWith('+') ? "text-emerald-400" : "text-red-400")}>
                  {stat.change}
                </span>
              </div>
              <div className="text-2xl font-bold text-white">{stat.val}</div>
              <div className="text-xs text-zinc-500">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Campaigns */}
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 bg-[#27272a] rounded-xl border border-zinc-800 overflow-hidden">
            <div className="p-4 border-b border-zinc-800 flex justify-between items-center">
              <h3 className="font-bold text-white">Active Campaigns</h3>
              <button className="text-xs bg-pink-600 hover:bg-pink-500 text-white px-3 py-1.5 rounded-lg transition-colors">
                + New Campaign
              </button>
            </div>
            <div className="divide-y divide-zinc-800">
              {[
                { name: 'Summer Launch', status: 'Active', reach: '1.2M', budget: '$5k', end: '2 days' },
                { name: 'Retargeting Alpha', status: 'Paused', reach: '450k', budget: '$2k', end: 'Indefinite' },
                { name: 'Influencer Push', status: 'Scheduled', reach: '-', budget: '$10k', end: 'Starts Nov 1' },
              ].map((camp, i) => (
                <div key={i} className="p-4 flex items-center justify-between hover:bg-zinc-800/50 transition-colors">
                  <div>
                    <div className="font-medium text-white">{camp.name}</div>
                    <div className="text-xs text-zinc-500 flex items-center gap-2 mt-1">
                      <Calendar size={12} /> Ends: {camp.end}
                    </div>
                  </div>
                  <div className="flex items-center gap-6 text-sm">
                    <div className="text-center">
                      <div className="text-zinc-500 text-xs">Reach</div>
                      <div className="font-mono">{camp.reach}</div>
                    </div>
                    <div className="text-center">
                      <div className="text-zinc-500 text-xs">Budget</div>
                      <div className="font-mono">{camp.budget}</div>
                    </div>
                    <span className={cn("px-2 py-1 rounded text-xs font-bold uppercase", 
                      camp.status === 'Active' ? "bg-emerald-900/30 text-emerald-400" :
                      camp.status === 'Paused' ? "bg-amber-900/30 text-amber-400" :
                      "bg-blue-900/30 text-blue-400"
                    )}>{camp.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Content Calendar Preview */}
          <div className="bg-[#27272a] rounded-xl border border-zinc-800 p-4">
            <h3 className="font-bold text-white mb-4 flex items-center gap-2">
              <Calendar size={16} /> Upcoming Content
            </h3>
            <div className="space-y-3">
              {[
                { day: 'Today', title: 'Product Hunt Launch', type: 'Launch' },
                { day: 'Tomorrow', title: 'Twitter Thread: AI Future', type: 'Social' },
                { day: 'Nov 3', title: 'Weekly Newsletter', type: 'Email' },
                { day: 'Nov 5', title: 'YouTube Demo', type: 'Video' },
              ].map((item, i) => (
                <div key={i} className="flex gap-3 items-start">
                  <div className="w-16 text-xs text-zinc-500 pt-1">{item.day}</div>
                  <div className="flex-1 bg-zinc-800/50 p-2 rounded border border-zinc-800">
                    <div className="text-sm text-zinc-200">{item.title}</div>
                    <div className="text-[10px] text-pink-400 mt-1 uppercase font-bold">{item.type}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
