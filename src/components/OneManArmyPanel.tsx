import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { 
  Search, 
  Filter, 
  // User, 
  Cpu, 
  Zap, 
  Globe, 
  Shield, 
  Activity, 
  // MoreHorizontal, 
  X,
  // AlertTriangle,
  CheckCircle2,
  // Clock,
  Users,
  HardDrive,
  Power,
  RefreshCw
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---

type AgentType = 'frontend' | 'backend' | 'devops' | 'security' | 'qa' | 'ai';
type AgentStatus = 'idle' | 'busy' | 'offline' | 'error';
// type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

interface AgentNode extends d3.SimulationNodeDatum {
  id: string;
  name: string;
  type: AgentType;
  status: AgentStatus;
  capabilities: string[];
  currentTask?: string;
  performance: number; // 0-100
  cpuUsage: number; // 0-100
  memoryUsage: number; // MB
  collaborators?: string[]; // IDs of other users viewing/editing
}

interface Link extends d3.SimulationLinkDatum<AgentNode> {
  source: string | AgentNode;
  target: string | AgentNode;
  value: number;
}

// --- Constants ---

const AGENT_COLORS: Record<AgentType, string> = {
  frontend: '#3b82f6', // Blue
  backend: '#10b981',  // Emerald
  devops: '#f59e0b',   // Amber
  security: '#ef4444', // Red
  qa: '#8b5cf6',       // Violet
  ai: '#ec4899'        // Pink
};

const AGENT_ICONS: Record<AgentType, React.ElementType> = {
  frontend: Globe,
  backend: DatabaseIcon,
  devops: Cpu,
  security: Shield,
  qa: CheckCircle2,
  ai: Zap
};

// Mock Icons for now since some might not be imported
function DatabaseIcon(props: React.SVGProps<SVGSVGElement>) {
  return <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>;
}

// --- Mock Data ---

const generateAgents = (count: number): AgentNode[] => {
  const types: AgentType[] = ['frontend', 'backend', 'devops', 'security', 'qa', 'ai'];
  return Array.from({ length: count }, (_, i) => ({
    id: `agent-${i}`,
    name: `Agent ${i}`,
    type: types[Math.floor(Math.random() * types.length)],
    status: Math.random() > 0.8 ? 'busy' : 'idle',
    capabilities: ['React', 'Node.js', 'Docker', 'Python'].sort(() => 0.5 - Math.random()).slice(0, 2),
    performance: Math.floor(Math.random() * 100),
    cpuUsage: Math.floor(Math.random() * 100),
    memoryUsage: Math.floor(Math.random() * 4096) + 512,
    collaborators: Math.random() > 0.9 ? ['User A'] : [],
    x: Math.random() * 800,
    y: Math.random() * 600
  }));
};

const generateLinks = (nodes: AgentNode[]): Link[] => {
  const links: Link[] = [];
  nodes.forEach((node, i) => {
    const numConnections = Math.floor(Math.random() * 2) + 1;
    for (let j = 0; j < numConnections; j++) {
      const targetIndex = Math.floor(Math.random() * nodes.length);
      if (targetIndex !== i) {
        links.push({
          source: node.id,
          target: nodes[targetIndex].id,
          value: Math.random()
        });
      }
    }
  });
  return links;
};

import { FileSystemItem } from '../types';

interface OneManArmyPanelProps {
  files: FileSystemItem[];
  onCreateFile: (path: string, content: string) => void;
  onRefreshExplorer: () => void;
}

export default function OneManArmyPanel({ files, onCreateFile, onRefreshExplorer }: OneManArmyPanelProps) {
  useEffect(() => {
    // Silence unused vars warning by logging
    console.log(`OneManArmyPanel: ${files.length} files, creator ready: ${!!onCreateFile}, refresh ready: ${!!onRefreshExplorer}`);
  }, [files, onCreateFile, onRefreshExplorer]);
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [agents, setAgents] = useState<AgentNode[]>([]);
  const [links, setLinks] = useState<Link[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<AgentType | 'all'>('all');
  const [selectedAgent, setSelectedAgent] = useState<AgentNode | null>(null);
  const [isClustered, setIsClustered] = useState(false);

  // Initialize Data
  useEffect(() => {
    const initialAgents = generateAgents(50);
    const initialLinks = generateLinks(initialAgents);
    setAgents(initialAgents);
    setLinks(initialLinks);
  }, []);

  // Filtered Data
  const filteredAgents = useMemo(() => {
    return agents.filter(agent => {
      const matchesSearch = agent.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            agent.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = selectedType === 'all' || agent.type === selectedType;
      return matchesSearch && matchesType;
    });
  }, [agents, searchQuery, selectedType]);

  // D3 Simulation
  useEffect(() => {
    if (!svgRef.current || !containerRef.current || agents.length === 0) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    const svg = d3.select(svgRef.current)
      .attr('viewBox', [0, 0, width, height]);

    svg.selectAll('*').remove();

    const g = svg.append('g');

    // Zoom
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => g.attr('transform', event.transform));
    svg.call(zoom);

    // Forces
    const simulation = d3.forceSimulation(filteredAgents)
      .force('link', d3.forceLink<AgentNode, Link>(links).id((d: d3.SimulationNodeDatum) => (d as AgentNode).id).distance(60))
      .force('charge', d3.forceManyBody().strength(-50))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide().radius(15));

    // Clustering Force
    if (isClustered) {
      const typeCenters: Record<AgentType, {x: number, y: number}> = {
        frontend: { x: width * 0.2, y: height * 0.3 },
        backend: { x: width * 0.8, y: height * 0.3 },
        devops: { x: width * 0.5, y: height * 0.2 },
        security: { x: width * 0.5, y: height * 0.8 },
        qa: { x: width * 0.2, y: height * 0.7 },
        ai: { x: width * 0.8, y: height * 0.7 }
      };

      simulation.force('x', d3.forceX((d: d3.SimulationNodeDatum) => typeCenters[(d as AgentNode).type].x).strength(0.1));
      simulation.force('y', d3.forceY((d: d3.SimulationNodeDatum) => typeCenters[(d as AgentNode).type].y).strength(0.1));
    }

    // Render Links
    const link = g.append('g')
      .selectAll('line')
      .data(links.filter(l => filteredAgents.find(n => n.id === (typeof l.source === 'object' ? l.source.id : l.source)) && filteredAgents.find(n => n.id === (typeof l.target === 'object' ? l.target.id : l.target))))
      .join('line')
      .attr('stroke', '#333')
      .attr('stroke-width', 1);

    // Render Nodes
    const node = g.append('g')
      .selectAll('g')
      .data(filteredAgents)
      .join('g')
      .call(d3.drag<SVGGElement, AgentNode>()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended));

    // Node Circle
    node.append('circle')
      .attr('r', 10)
      .attr('fill', d => AGENT_COLORS[d.type])
      .attr('stroke', d => d.status === 'busy' ? '#fff' : '#000')
      .attr('stroke-width', 2);

    // Collaborator Indicator
    node.filter(d => (d.collaborators?.length || 0) > 0)
      .append('circle')
      .attr('r', 4)
      .attr('cx', 8)
      .attr('cy', -8)
      .attr('fill', '#ef4444')
      .attr('stroke', '#000');

    // Interaction
    node.on('click', (event, d) => {
      setSelectedAgent(d);
      event.stopPropagation();
    });

    // Tick
    simulation.on('tick', () => {
      link
        .attr('x1', d => (d.source as AgentNode).x!)
        .attr('y1', d => (d.source as AgentNode).y!)
        .attr('x2', d => (d.target as AgentNode).x!)
        .attr('y2', d => (d.target as AgentNode).y!);

      node.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    function dragstarted(event: d3.D3DragEvent<SVGGElement, AgentNode, AgentNode>) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      event.subject.fx = event.subject.x;
      event.subject.fy = event.subject.y;
    }

    function dragged(event: d3.D3DragEvent<SVGGElement, AgentNode, AgentNode>) {
      event.subject.fx = event.x;
      event.subject.fy = event.y;
    }

    function dragended(event: d3.D3DragEvent<SVGGElement, AgentNode, AgentNode>) {
      if (!event.active) simulation.alphaTarget(0);
      event.subject.fx = null;
      event.subject.fy = null;
    }

    return () => {
      simulation.stop();
    };
  }, [filteredAgents, links, isClustered]);

  const handleTerminate = () => {
    if (!selectedAgent) return;
    setAgents(prev => prev.filter(a => a.id !== selectedAgent.id));
    setSelectedAgent(null);
  };

  const handleReassign = () => {
    if (!selectedAgent) return;
    setAgents(prev => prev.map(a => a.id === selectedAgent.id ? { ...a, status: 'busy', currentTask: 'New Assigned Task' } : a));
    setSelectedAgent(prev => prev ? { ...prev, status: 'busy', currentTask: 'New Assigned Task' } : null);
  };

  return (
    <div className="h-full flex bg-[#09090b] text-white overflow-hidden">
      {/* Details Sidebar (Left Side) */}
      {selectedAgent && (
        <div className="w-80 border-r border-[#333] bg-[#0c0c0e] flex flex-col animate-in slide-in-from-left duration-200 z-20 shadow-xl">
          <div className="p-4 border-b border-[#333] flex justify-between items-center bg-[#18181b]">
            <h2 className="text-sm font-bold uppercase tracking-widest text-gray-400">Agent Profile</h2>
            <button onClick={() => setSelectedAgent(null)} className="text-gray-500 hover:text-white">
              <X size={16} />
            </button>
          </div>
          
          <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar flex-1">
            {/* Header */}
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full flex items-center justify-center border-2 border-[#333]" style={{ borderColor: AGENT_COLORS[selectedAgent.type] }}>
                {React.createElement(AGENT_ICONS[selectedAgent.type], { size: 24, color: AGENT_COLORS[selectedAgent.type] })}
              </div>
              <div>
                <h3 className="text-lg font-bold">{selectedAgent.name}</h3>
                <div className="flex items-center gap-2">
                  <span className="text-xs uppercase font-bold text-gray-500">{selectedAgent.type} UNIT</span>
                  <span className={cn("w-2 h-2 rounded-full", selectedAgent.status === 'busy' ? "bg-amber-500 animate-pulse" : selectedAgent.status === 'idle' ? "bg-emerald-500" : "bg-gray-500")} />
                </div>
              </div>
            </div>

            {/* System Resources */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#18181b] p-3 rounded border border-[#333]">
                <div className="text-[10px] text-gray-500 uppercase mb-1 flex items-center gap-1"><Cpu size={10} /> CPU Load</div>
                <div className="text-xl font-mono font-bold text-blue-400">{selectedAgent.cpuUsage}%</div>
              </div>
              <div className="bg-[#18181b] p-3 rounded border border-[#333]">
                <div className="text-[10px] text-gray-500 uppercase mb-1 flex items-center gap-1"><HardDrive size={10} /> Memory</div>
                <div className="text-xl font-mono font-bold text-emerald-400">{selectedAgent.memoryUsage} MB</div>
              </div>
            </div>

            {/* Capabilities */}
            <div>
              <h4 className="text-xs font-bold uppercase text-gray-500 mb-2 flex items-center gap-2">
                <Zap size={12} /> Capabilities
              </h4>
              <div className="flex flex-wrap gap-2">
                {selectedAgent.capabilities.map(cap => (
                  <span key={cap} className="px-2 py-1 bg-[#252526] border border-[#333] rounded text-xs text-gray-300">
                    {cap}
                  </span>
                ))}
              </div>
            </div>

            {/* Current Task */}
            <div>
              <h4 className="text-xs font-bold uppercase text-gray-500 mb-2 flex items-center gap-2">
                <Activity size={12} /> Current Assignment
              </h4>
              <div className="bg-[#18181b] p-3 rounded border border-[#333]">
                {selectedAgent.status === 'busy' ? (
                  <div className="flex items-start gap-3">
                    <div className="mt-1 w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    <div>
                      <div className="text-sm font-medium text-white">{selectedAgent.currentTask || 'Optimizing Neural Weights'}</div>
                      <div className="text-xs text-gray-500 mt-1">Priority: <span className="text-red-400 font-bold">CRITICAL</span></div>
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-gray-500 italic">Agent is currently idle.</div>
                )}
              </div>
            </div>

            {/* Collaboration */}
            {(selectedAgent.collaborators?.length || 0) > 0 && (
              <div className="bg-blue-900/20 border border-blue-500/30 p-3 rounded">
                <div className="flex items-center gap-2 text-blue-400 mb-1">
                  <Users size={14} />
                  <span className="text-xs font-bold uppercase">Active Collaborators</span>
                </div>
                <div className="flex -space-x-2">
                  {selectedAgent.collaborators?.map((col, i) => (
                    <div key={i} className="w-6 h-6 rounded-full bg-blue-600 border-2 border-[#0c0c0e] flex items-center justify-center text-[8px] font-bold text-white" title={col}>
                      {col.charAt(0)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="p-4 border-t border-[#333] bg-[#18181b] flex gap-2">
            <button 
              onClick={handleReassign}
              className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 px-4 rounded transition-colors"
            >
              <RefreshCw size={14} /> Reassign
            </button>
            <button 
              onClick={handleTerminate}
              className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-2 px-4 rounded transition-colors"
            >
              <Power size={14} /> Terminate
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative" ref={containerRef}>
        {/* Toolbar */}
        <div className="absolute top-4 left-4 z-10 flex gap-2 bg-[#18181b]/90 p-2 rounded-lg border border-[#333] backdrop-blur">
          <div className="relative">
            <Search className="absolute left-2 top-1.5 text-gray-400" size={14} />
            <input 
              type="text" 
              placeholder="Search agents..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-[#252526] border border-[#333] rounded pl-8 pr-2 py-1 text-xs text-white focus:outline-none focus:border-blue-500 w-48"
            />
          </div>
          <div className="h-6 w-px bg-[#333] mx-1" />
          <button 
            onClick={() => setIsClustered(!isClustered)}
            className={cn("p-1 rounded hover:bg-[#333] transition-colors", isClustered ? "text-blue-400" : "text-gray-400")}
            title="Toggle Clustering"
          >
            <Filter size={16} />
          </button>
          <select 
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as AgentType | 'all')}
            className="bg-[#252526] border border-[#333] rounded px-2 py-1 text-xs text-white focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value="frontend">Frontend</option>
            <option value="backend">Backend</option>
            <option value="devops">DevOps</option>
            <option value="security">Security</option>
            <option value="qa">QA</option>
            <option value="ai">AI</option>
          </select>
        </div>

        {/* Graph */}
        <svg ref={svgRef} className="w-full h-full cursor-crosshair" />
      </div>
    </div>
  );
}
