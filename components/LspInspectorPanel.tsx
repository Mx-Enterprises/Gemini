
import React, { useState, useEffect, useRef } from 'react';
import { 
  Terminal, 
  ArrowRight, 
  ArrowLeft, 
  Trash2, 
  Search, 
  Filter, 
  ChevronDown, 
  ChevronUp, 
  Cpu, 
  Zap, 
  Activity, 
  ShieldCheck, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  ArrowUpRight, 
  MessageSquare, 
  Calendar, 
  MoreHorizontal, 
  Sparkles, 
  Loader2, 
  Workflow, 
  Brain, 
  Target, 
  Users, 
  TrendingUp, 
  ShieldAlert, 
  Skull, 
  Palette, 
  Beaker, 
  Container, 
  BookOpen, 
  X, 
  Mic, 
  MicOff, 
  Paperclip, 
  FileImage, 
  FileVideo, 
  BrainCircuit, 
  History, 
  Download, 
  Copy, 
  Check, 
  ChevronRight, 
  ZapOff, 
  Calculator, 
  FileText, 
  User, 
  Mail, 
  Phone, 
  Smartphone, 
  Radio, 
  Waves, 
  VolumeX, 
  Briefcase, 
  Scale, 
  UserCheck, 
  HardHat 
} from 'lucide-react';
import { lspService, LspMessageLog } from '../services/lspService';

const LspInspectorPanel: React.FC = () => {
  const [logs, setLogs] = useState<LspMessageLog[]>([]);
  const [filter, setFilter] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribe = lspService.onLogUpdate((newLogs) => {
      setLogs(newLogs);
    });
    return () => { unsubscribe(); };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const filteredLogs = logs.filter(log => 
    JSON.stringify(log.message).toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#1e1e1e] border-l border-gray-200 dark:border-[#333] w-full max-w-md p-4 overflow-hidden">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-gray-500 dark:text-[#969696] flex items-center gap-2">
          <Activity size={14} className="text-emerald-400" /> LSP Inspector
        </h2>
        <button 
          onClick={() => lspService.clearLogs()}
          className="p-1.5 hover:bg-gray-200 dark:hover:bg-white/5 rounded text-gray-500 hover:text-rose-400 transition-colors"
        >
          <Trash2 size={14} />
        </button>
      </div>

      <div className="mb-4 relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input 
          type="text" 
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter JSON-RPC messages..."
          className="w-full bg-gray-100 dark:bg-[#252526] border border-gray-200 dark:border-[#333] rounded-lg pl-9 pr-4 py-2 text-xs outline-none focus:border-emerald-500 transition-colors"
        />
      </div>

      <div ref={scrollRef} className="flex-grow overflow-y-auto custom-scrollbar space-y-2 pr-1">
        {filteredLogs.map((log) => (
          <div key={log.id} className="border border-gray-200 dark:border-[#333] rounded-lg overflow-hidden bg-gray-50 dark:bg-[#252526] transition-all hover:border-emerald-500/30">
            <button 
              onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
              className="w-full flex items-center gap-3 p-2 text-left hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
            >
              <div className={`p-1 rounded ${log.direction === 'out' ? 'bg-blue-500/10 text-blue-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                {log.direction === 'out' ? <ArrowRight size={12} /> : <ArrowLeft size={12} />}
              </div>
              <div className="flex-grow min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest truncate">
                    {log.message.method || (log.message.id ? 'Response' : 'Notification')}
                  </span>
                  <span className="text-[8px] text-gray-400 font-mono">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                {log.message.id && (
                  <div className="text-[8px] text-gray-500 font-mono mt-0.5">ID: {log.message.id}</div>
                )}
              </div>
              {expandedId === log.id ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
            
            {expandedId === log.id && (
              <div className="p-3 bg-gray-100 dark:bg-black/20 border-t border-gray-200 dark:border-[#333] overflow-x-auto custom-scrollbar">
                <pre className="text-[10px] font-mono text-gray-700 dark:text-[#cccccc] leading-relaxed">
                  {JSON.stringify(log.message, null, 2)}
                </pre>
              </div>
            )}
          </div>
        ))}

        {filteredLogs.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center opacity-30">
            <Activity size={32} className="text-gray-400 mb-2" />
            <p className="text-[10px] font-bold uppercase tracking-widest">No messages captured</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LspInspectorPanel;
