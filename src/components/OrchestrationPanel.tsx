import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { 
  Activity, 
  Cpu, 
  Globe, 
  Lock, 
  Zap, 
  Terminal, 
  Layers, 
  Maximize2, 
  Minimize2, 
  Play, 
  Pause, 
  RefreshCw,
  Plus,
  AlertTriangle,
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---

type NodeType = 'compute' | 'logic' | 'io' | 'security' | 'neural';

interface AgentNode extends d3.SimulationNodeDatum {
  id: string;
  type: NodeType;
  cpu: number; // 0-100
  memory: number; // 0-100
  status: 'idle' | 'active' | 'warning' | 'error';
  task?: string;
  connections: string[];
}

interface Link extends d3.SimulationLinkDatum<AgentNode> {
  source: string | AgentNode;
  target: string | AgentNode;
  value: number;
}

interface Task {
  id: string;
  title: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'assigned' | 'processing' | 'completed';
  assignedTo?: string;
  dependencies?: string[];
}

interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
  source: string;
}

// --- Constants ---

const NODE_COLORS: Record<NodeType, string> = {
  compute: '#3b82f6', // Blue
  logic: '#8b5cf6',   // Violet
  io: '#10b981',      // Emerald
  security: '#ef4444',// Red
  neural: '#f59e0b'   // Amber
};

const NODE_ICONS: Record<NodeType, React.ElementType> = {
  compute: Cpu,
  logic: Zap,
  io: Globe,
  security: Lock,
  neural: Activity
};

// --- Mock Data Generators ---

const generateNodes = (count: number): AgentNode[] => {
  const types: NodeType[] = ['compute', 'logic', 'io', 'security', 'neural'];
  return Array.from({ length: count }, (_, i) => ({
    id: `node-${i}`,
    type: types[Math.floor(Math.random() * types.length)],
    cpu: Math.random() * 30, // Initial low load
    memory: Math.random() * 40,
    status: 'idle',
    connections: [],
    x: Math.random() * 800,
    y: Math.random() * 600
  }));
};

const generateLinks = (nodes: AgentNode[]): Link[] => {
  const links: Link[] = [];
  nodes.forEach((node, i) => {
    // Connect to 1-3 random other nodes to form a mesh
    const numConnections = Math.floor(Math.random() * 3) + 1;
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

// --- Components ---

export default function OrchestrationPanel() {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // State
  const [nodes, setNodes] = useState<AgentNode[]>([]);
  const [links, setLinks] = useState<Link[]>([]);
  const [tasks, setTasks] = useState<Task[]>([
    { id: 't-1', title: 'Initialize Neural Core', priority: 'critical', status: 'pending' },
    { id: 't-2', title: 'Scan Network Ports', priority: 'high', status: 'pending' },
    { id: 't-3', title: 'Optimize Database Shards', priority: 'medium', status: 'pending' },
    { id: 't-4', title: 'Train Language Model', priority: 'medium', status: 'pending', dependencies: ['t-1'] },
    { id: 't-5', title: 'Deploy Security Patches', priority: 'high', status: 'pending' }
  ]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [selectedNode, setSelectedNode] = useState<AgentNode | null>(null);
  const [isSimulating, setIsSimulating] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(1);

  // Stats
  const stats = {
    throughput: nodes.reduce((acc, n) => acc + (n.status === 'active' ? 1 : 0), 0) * 12.5,
    activeNodes: nodes.filter(n => n.status === 'active').length,
    latency: 24 + Math.random() * 5
  };

  // Initialization
  useEffect(() => {
    const initialNodes = generateNodes(150); // Start with 150 for performance, can scale up
    const initialLinks = generateLinks(initialNodes);
    setNodes(initialNodes);
    setLinks(initialLinks);
    addLog('info', 'Swarm initialized with 150 nodes', 'SYSTEM');
  }, []);

  // Helper to add logs
  const addLog = (level: LogEntry['level'], message: string, source: string) => {
    setLogs(prev => [{
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      level,
      message,
      source
    }, ...prev].slice(0, 100)); // Keep last 100 logs
  };

  // D3 Simulation Effect
  useEffect(() => {
    if (!svgRef.current || nodes.length === 0) return;

    const width = containerRef.current?.clientWidth || 800;
    const height = containerRef.current?.clientHeight || 600;

    const svg = d3.select(svgRef.current)
      .attr('viewBox', [0, 0, width, height]);

    svg.selectAll('*').remove(); // Clear previous

    const g = svg.append('g').attr('class', 'main-group');

    // Zoom behavior
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
        setZoomLevel(event.transform.k);
      });

    svg.call(zoom);

    // Simulation
    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links).id((d: d3.SimulationNodeDatum) => (d as AgentNode).id).distance(50))
      .force('charge', d3.forceManyBody().strength(-100))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide().radius(10));

    // Groups
    const linkGroup = g.append('g').attr('class', 'links')
      .attr('stroke', '#333')
      .attr('stroke-opacity', 0.6);
      
    const depLinkGroup = g.append('g').attr('class', 'dep-links')
      .attr('stroke', '#f59e0b')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '5,5');

    const nodeGroup = g.append('g').attr('class', 'nodes');

    // Render Links
    linkGroup.selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke-width', d => Math.sqrt(d.value) * 2);

    // Render Nodes
    const node = nodeGroup.selectAll('circle')
      .data(nodes)
      .join('circle')
      .attr('r', 5)
      .attr('fill', d => NODE_COLORS[d.type])
      .attr('stroke', '#000')
      .attr('stroke-width', 1.5)
      .call(d3.drag<SVGCircleElement, AgentNode>()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended));

    // Node Interaction
    node.on('click', (event, d) => {
      setSelectedNode(d);
      event.stopPropagation();
    });

    node.append('title').text(d => `ID: ${d.id}\nType: ${d.type}\nStatus: ${d.status}\nTask: ${d.task || 'None'}`);

    // Simulation Tick
    simulation.on('tick', () => {
      linkGroup.selectAll('line')
        .attr('x1', (d: unknown) => ((d as Link).source as AgentNode).x!)
        .attr('y1', (d: unknown) => ((d as Link).source as AgentNode).y!)
        .attr('x2', (d: unknown) => ((d as Link).target as AgentNode).x!)
        .attr('y2', (d: unknown) => ((d as Link).target as AgentNode).y!);

      depLinkGroup.selectAll('line')
        .attr('x1', (d: unknown) => ((d as {source: AgentNode, target: AgentNode}).source).x!)
        .attr('y1', (d: unknown) => ((d as {source: AgentNode, target: AgentNode}).source).y!)
        .attr('x2', (d: unknown) => ((d as {source: AgentNode, target: AgentNode}).target).x!)
        .attr('y2', (d: unknown) => ((d as {source: AgentNode, target: AgentNode}).target).y!);

      nodeGroup.selectAll('circle')
        .attr('cx', (d: unknown) => (d as AgentNode).x!)
        .attr('cy', (d: unknown) => (d as AgentNode).y!);
    });

    // Drag functions
    function dragstarted(event: d3.D3DragEvent<SVGCircleElement, AgentNode, AgentNode>) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      event.subject.fx = event.subject.x;
      event.subject.fy = event.subject.y;
    }

    function dragged(event: d3.D3DragEvent<SVGCircleElement, AgentNode, AgentNode>) {
      event.subject.fx = event.x;
      event.subject.fy = event.y;
    }

    function dragended(event: d3.D3DragEvent<SVGCircleElement, AgentNode, AgentNode>) {
      if (!event.active) simulation.alphaTarget(0);
      event.subject.fx = null;
      event.subject.fy = null;
    }

    return () => {
      simulation.stop();
    };
  }, [nodes.length, links.length]); // Re-run if graph structure changes

  // Update tooltips and dependency links dynamically
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    
    // Update tooltips
    svg.selectAll('.nodes circle').select('title')
      .text((d: unknown) => {
        const node = d as AgentNode;
        return `ID: ${node.id}\nType: ${node.type}\nStatus: ${node.status}\nTask: ${node.task || 'None'}`;
      });

    // Update dependency links
    const depLinksData = tasks.flatMap(task => {
      if (task.assignedTo && task.dependencies) {
        return task.dependencies.map(depId => {
          const depTask = tasks.find(t => t.id === depId);
          if (depTask && depTask.assignedTo) {
            const sourceNode = nodes.find(n => n.id === task.assignedTo);
            const targetNode = nodes.find(n => n.id === depTask.assignedTo);
            if (sourceNode && targetNode) {
              return { source: sourceNode, target: targetNode };
            }
          }
          return null;
        }).filter(Boolean);
      }
      return [];
    }) as { source: AgentNode, target: AgentNode }[];

    const depLinkGroup = svg.select('.dep-links');
    if (!depLinkGroup.empty()) {
      depLinkGroup.selectAll('line')
        .data(depLinksData)
        .join('line')
        .attr('x1', d => d.source.x!)
        .attr('y1', d => d.source.y!)
        .attr('x2', d => d.target.x!)
        .attr('y2', d => d.target.y!);
    }
  }, [tasks, nodes]);

  // Telemetry Simulation Loop
  useEffect(() => {
    if (!isSimulating) return;

    const interval = setInterval(() => {
      setNodes(prev => prev.map(n => {
        // Randomly fluctuate CPU/Memory
        const baseCpu = n.task ? 60 : 10;
        const newCpu = Math.max(0, Math.min(100, (n.cpu * 0.7) + (baseCpu * 0.3) + (Math.random() - 0.5) * 20));
        const newMem = Math.max(0, Math.min(100, n.memory + (Math.random() - 0.5) * 5));
        
        // Randomly change status based on load
        let status: AgentNode['status'] = n.task ? 'active' : 'idle';
        if (newCpu > 90) status = 'error';
        else if (newCpu > 75) status = 'warning';
        else if (newCpu > 20 && !n.task) status = 'active';

        return { ...n, cpu: newCpu, memory: newMem, status, task: n.task };
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, [isSimulating]);

  // Task Assignment Logic (Drag and Drop)
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('taskId', taskId);
  };

  const handleDropOnCanvas = (e: React.DragEvent) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    if (!taskId) return;

    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    // Check dependencies
    if (task.dependencies) {
      const unmet = task.dependencies.filter(depId => {
        const dep = tasks.find(t => t.id === depId);
        return dep && dep.status !== 'completed';
      });
      if (unmet.length > 0) {
        addLog('error', `Task ${taskId} has unmet dependencies: ${unmet.join(', ')}`, 'SCHEDULER');
        return;
      }
    }

    // Get drop coordinates relative to SVG
    const svgRect = svgRef.current?.getBoundingClientRect();
    if (!svgRect) return;

    // Account for zoom transform
    const transform = d3.zoomTransform(svgRef.current!);
    const x = transform.invertX(e.clientX - svgRect.left);
    const y = transform.invertY(e.clientY - svgRect.top);

    // Find nearest node
    let nearestNode: AgentNode | null = null;
    let minDistance = Infinity;
    nodes.forEach(n => {
      const dx = n.x! - x;
      const dy = n.y! - y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < minDistance && dist < 30) { // 30px radius threshold
        nearestNode = n;
        minDistance = dist;
      }
    });

    if (nearestNode) {
      if (nearestNode.task) {
        addLog('warn', `Node ${nearestNode.id} is already busy`, 'SCHEDULER');
        return;
      }
      assignTaskToNode(taskId, nearestNode.id);
    } else {
      // Fallback to random idle node if dropped on empty space
      const idleNodes = nodes.filter(n => !n.task);
      if (idleNodes.length > 0) {
        const targetNode = idleNodes[Math.floor(Math.random() * idleNodes.length)];
        assignTaskToNode(taskId, targetNode.id);
      } else {
        addLog('warn', 'No idle nodes available for assignment', 'SCHEDULER');
      }
    }
  };

  const assignTaskToNode = (taskId: string, nodeId: string) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'assigned', assignedTo: nodeId } : t));
    setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, status: 'active', task: taskId } : n));
    addLog('success', `Task ${taskId} assigned to Node ${nodeId}`, 'ORCHESTRATOR');
    
    // Simulate task completion
    setTimeout(() => {
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'completed' } : t));
      setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, status: 'idle', task: undefined } : n));
      addLog('info', `Task ${taskId} completed by Node ${nodeId}`, 'ORCHESTRATOR');
    }, 5000);
  };

  return (
    <div className="h-full flex bg-[#09090b] text-zinc-300 font-mono overflow-hidden">
      {/* Left Sidebar: Task Queue */}
      <div className="w-80 border-r border-zinc-800 flex flex-col bg-[#0c0c0e]">
        <div className="p-4 border-b border-zinc-800 flex justify-between items-center">
          <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
            <Layers size={14} /> Task Queue
          </h2>
          <button className="p-1 hover:bg-zinc-800 rounded text-zinc-500 hover:text-zinc-300">
            <Plus size={14} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
          {tasks.filter(t => t.status !== 'completed').map(task => (
            <div 
              key={task.id}
              draggable
              onDragStart={(e) => handleDragStart(e, task.id)}
              className={cn(
                "p-3 rounded border bg-[#18181b] cursor-grab active:cursor-grabbing transition-all hover:border-zinc-600 group",
                task.status === 'assigned' ? "border-blue-500/30 opacity-50" : "border-zinc-800",
                task.priority === 'critical' ? "border-l-red-500 border-l-2" : 
                task.priority === 'high' ? "border-l-orange-500 border-l-2" : ""
              )}
            >
              <div className="flex justify-between items-start mb-1">
                <span className="text-xs font-bold text-zinc-200">{task.title}</span>
                <span className={cn("text-[10px] px-1.5 py-0.5 rounded uppercase", 
                  task.status === 'pending' ? "bg-zinc-800 text-zinc-500" : 
                  task.status === 'assigned' ? "bg-blue-900/30 text-blue-400" : 
                  "bg-emerald-900/30 text-emerald-400"
                )}>{task.status}</span>
              </div>
              <div className="flex justify-between items-center text-[10px] text-zinc-500">
                <span>ID: {task.id}</span>
                {task.dependencies && (
                  <span className="flex items-center gap-1 text-amber-500">
                    <AlertTriangle size={10} /> Dep: {task.dependencies.length}
                  </span>
                )}
              </div>
            </div>
          ))}
          {tasks.filter(t => t.status !== 'completed').length === 0 && (
            <div className="text-center py-8 text-zinc-600 text-xs">
              All systems nominal. Queue empty.
            </div>
          )}
        </div>
        
        {/* Swarm Telemetry */}
        <div className="p-4 border-t border-zinc-800 bg-[#0c0c0e]">
          <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-3">Swarm Telemetry</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-[10px] text-zinc-500">Throughput</div>
              <div className="text-lg font-bold text-emerald-400">{stats.throughput.toFixed(1)} <span className="text-[10px] text-zinc-600">ops/s</span></div>
            </div>
            <div>
              <div className="text-[10px] text-zinc-500">Active Nodes</div>
              <div className="text-lg font-bold text-blue-400">{stats.activeNodes} <span className="text-[10px] text-zinc-600">/ {nodes.length}</span></div>
            </div>
            <div>
              <div className="text-[10px] text-zinc-500">Latency</div>
              <div className="text-lg font-bold text-amber-400">{stats.latency.toFixed(2)} <span className="text-[10px] text-zinc-600">ms</span></div>
            </div>
            <div>
              <div className="text-[10px] text-zinc-500">Load Avg</div>
              <div className="text-lg font-bold text-zinc-300">42%</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Canvas: Neural Mesh */}
      <div className="flex-1 flex flex-col relative" ref={containerRef}>
        {/* Toolbar */}
        <div className="absolute top-4 left-4 z-10 flex gap-2">
          <button 
            onClick={() => setIsSimulating(!isSimulating)}
            className="p-2 bg-zinc-900/80 backdrop-blur border border-zinc-700 rounded hover:bg-zinc-800 text-zinc-300"
          >
            {isSimulating ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button 
            onClick={() => {
              setNodes(generateNodes(150));
              setLinks(generateLinks(nodes));
            }}
            className="p-2 bg-zinc-900/80 backdrop-blur border border-zinc-700 rounded hover:bg-zinc-800 text-zinc-300"
          >
            <RefreshCw size={16} />
          </button>
        </div>

        {/* Legend */}
        <div className="absolute top-4 right-4 z-10 bg-zinc-900/80 backdrop-blur border border-zinc-700 rounded p-3 space-y-2">
          {Object.entries(NODE_COLORS).map(([type, color]) => (
            <div key={type} className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
              <span className="text-[10px] uppercase font-bold text-zinc-400">{type}</span>
            </div>
          ))}
        </div>

        {/* D3 Canvas */}
        <div 
          className="flex-1 bg-[#09090b] relative overflow-hidden cursor-crosshair"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDropOnCanvas}
        >
          <svg ref={svgRef} className="w-full h-full" />
          
          {/* Zoom Level Indicator */}
          <div className="absolute bottom-4 left-4 text-[10px] text-zinc-600 font-mono">
            ZOOM: {(zoomLevel * 100).toFixed(0)}%
          </div>
        </div>

        {/* System Logs Terminal */}
        <div className="h-48 border-t border-zinc-800 bg-[#0c0c0e] flex flex-col">
          <div className="px-4 py-2 border-b border-zinc-800 flex justify-between items-center bg-[#18181b]">
            <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
              <Terminal size={12} /> System Logs
            </h2>
            <div className="flex gap-2">
              <button className="text-zinc-500 hover:text-zinc-300"><Maximize2 size={12} /></button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 font-mono text-[11px] space-y-1 custom-scrollbar">
            {logs.map(log => (
              <div key={log.id} className="flex gap-3 hover:bg-white/5 px-2 py-0.5 rounded">
                <span className="text-zinc-600 select-none">{log.timestamp}</span>
                <span className={cn("font-bold w-16 select-none", 
                  log.level === 'info' ? "text-blue-500" : 
                  log.level === 'warn' ? "text-amber-500" : 
                  log.level === 'error' ? "text-red-500" : "text-emerald-500"
                )}>{log.level.toUpperCase()}</span>
                <span className="text-zinc-500 w-24 select-none">[{log.source}]</span>
                <span className="text-zinc-300">{log.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Sidebar: Node Details */}
      {selectedNode && (
        <div className="w-64 border-l border-zinc-800 bg-[#0c0c0e] flex flex-col animate-in slide-in-from-right duration-200">
          <div className="p-4 border-b border-zinc-800 flex justify-between items-center">
            <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400">Node Details</h2>
            <button onClick={() => setSelectedNode(null)} className="text-zinc-500 hover:text-white">
              <Minimize2 size={14} />
            </button>
          </div>
          <div className="p-4 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded bg-zinc-800 flex items-center justify-center text-zinc-400">
                {React.createElement(NODE_ICONS[selectedNode.type], { size: 20 })}
              </div>
              <div>
                <div className="text-sm font-bold text-white">{selectedNode.id}</div>
                <div className="text-[10px] text-zinc-500 uppercase">{selectedNode.type} UNIT</div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-[10px] text-zinc-500 mb-1">
                  <span>CPU LOAD</span>
                  <span>{selectedNode.cpu.toFixed(1)}%</span>
                </div>
                <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div 
                    className={cn("h-full transition-all duration-500", 
                      selectedNode.cpu > 90 ? "bg-red-500" : 
                      selectedNode.cpu > 70 ? "bg-amber-500" : "bg-blue-500"
                    )} 
                    style={{ width: `${selectedNode.cpu}%` }} 
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[10px] text-zinc-500 mb-1">
                  <span>MEMORY USAGE</span>
                  <span>{selectedNode.memory.toFixed(1)}%</span>
                </div>
                <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-purple-500 transition-all duration-500" 
                    style={{ width: `${selectedNode.memory}%` }} 
                  />
                </div>
              </div>
            </div>

            <div className="p-3 bg-zinc-900 rounded border border-zinc-800">
              <div className="text-[10px] text-zinc-500 uppercase mb-2">Current Task</div>
              {selectedNode.task ? (
                <div className="space-y-2">
                  <div className="text-xs text-white font-medium flex items-center gap-2">
                    <Activity size={12} className="text-emerald-500 animate-pulse" />
                    {tasks.find(t => t.id === selectedNode.task)?.title || 'Processing...'}
                  </div>
                  <div className="text-[10px] text-zinc-400">
                    Task ID: {selectedNode.task}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-zinc-600 italic">Idle - Awaiting Assignment</div>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-[10px] text-zinc-500 uppercase flex justify-between items-center">
                <span>Recent Logs</span>
                <span className="text-[8px] bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-400">{logs.filter(l => l.message.includes(selectedNode.id)).length}</span>
              </div>
              <div className="bg-zinc-900 rounded border border-zinc-800 p-2 h-32 overflow-y-auto custom-scrollbar space-y-1">
                {logs.filter(l => l.message.includes(selectedNode.id)).length > 0 ? (
                  logs.filter(l => l.message.includes(selectedNode.id)).map(log => (
                    <div key={log.id} className="text-[9px] flex gap-2">
                      <span className="text-zinc-600 shrink-0">{log.timestamp}</span>
                      <span className={cn("shrink-0",
                        log.level === 'info' ? "text-blue-500" : 
                        log.level === 'warn' ? "text-amber-500" : 
                        log.level === 'error' ? "text-red-500" : "text-emerald-500"
                      )}>[{log.level.toUpperCase()}]</span>
                      <span className="text-zinc-400 break-words">{log.message}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-[9px] text-zinc-600 italic">No recent activity</div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[10px] text-zinc-500 uppercase">Capabilities</div>
              <div className="flex flex-wrap gap-1">
                {['AVX-512', 'CUDA', 'TEE', 'Neural-Engine'].map(cap => (
                  <span key={cap} className="text-[9px] px-1.5 py-0.5 bg-zinc-800 text-zinc-400 rounded border border-zinc-700">
                    {cap}
                  </span>
                ))}
              </div>
            </div>

            <button className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-xs rounded transition-colors border border-zinc-700 mt-4">
              View Agent Profile
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
