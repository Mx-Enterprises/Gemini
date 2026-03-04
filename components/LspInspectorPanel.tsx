import React, { useState, useEffect, useRef } from 'react';
import { Activity, ArrowDown, ArrowUp, Trash2, Search, Filter, XCircle } from 'lucide-react';
import { lspService, LspMessageLog } from '../services/lspService';

const LspInspectorPanel: React.FC = () => {
  const [logs, setLogs] = useState<LspMessageLog[]>([]);
  const [filter, setFilter] = useState('');
  const [showIn, setShowIn] = useState(true);
  const [showOut, setShowOut] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = lspService.onLogUpdate((newLogs) => {
      setLogs([...newLogs]);
    });
    return () => { unsub(); };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const filteredLogs = logs.filter(log => {
    if (!showIn && log.direction === 'in') return false;
    if (!showOut && log.direction === 'out') return false;
    if (filter) {
      const searchStr = JSON.stringify(log.message).toLowerCase();
      return searchStr.includes(filter.toLowerCase());
    }
    return true;
  });

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#1a1a1a] overflow-hidden font-mono select-none">
      <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-white/10">
        <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-500 flex items-center gap-3">
          <Activity size={16} /> LSP Inspector
        </h2>
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-white dark:bg-[#252526] rounded border border-gray-200 dark:border-white/10 px-2 py-1">
            <Search size={12} className="text-gray-400 mr-2" />
            <input 
              type="text" 
              placeholder="Filter messages..." 
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="bg-transparent border-none outline-none text-[10px] text-gray-800 dark:text-gray-200 w-32"
            />
          </div>
          <div className="flex items-center gap-1 bg-white dark:bg-[#252526] rounded border border-gray-200 dark:border-white/10 p-0.5">
            <button 
              onClick={() => setShowIn(!showIn)}
              className={`p-1 rounded ${showIn ? 'bg-blue-500/20 text-blue-400' : 'text-gray-500 hover:text-gray-300'}`}
              title="Toggle Incoming"
            >
              <ArrowDown size={12} />
            </button>
            <button 
              onClick={() => setShowOut(!showOut)}
              className={`p-1 rounded ${showOut ? 'bg-emerald-500/20 text-emerald-400' : 'text-gray-500 hover:text-gray-300'}`}
              title="Toggle Outgoing"
            >
              <ArrowUp size={12} />
            </button>
          </div>
          <button 
            onClick={() => lspService.clearLogs()}
            className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-all"
            title="Clear Logs"
          >
            <XCircle size={14} />
          </button>
        </div>
      </div>

      <div className="flex-grow overflow-y-auto p-4 custom-scrollbar" ref={scrollRef}>
        {filteredLogs.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500 text-[10px] uppercase tracking-widest">
            No LSP messages recorded
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLogs.map((log) => (
              <div key={log.id} className={`p-3 rounded-lg border ${log.direction === 'in' ? 'bg-blue-500/5 border-blue-500/20' : 'bg-emerald-500/5 border-emerald-500/20'}`}>
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    {log.direction === 'in' ? (
                      <span className="flex items-center gap-1 text-[9px] font-bold text-blue-400 uppercase tracking-wider">
                        <ArrowDown size={10} /> IN (Server → Client)
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-400 uppercase tracking-wider">
                        <ArrowUp size={10} /> OUT (Client → Server)
                      </span>
                    )}
                    <span className="text-[9px] text-gray-500">
                      {new Date(log.timestamp).toISOString().split('T')[1].slice(0, -1)}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-gray-300">
                    {log.message.method || (log.message.result ? 'response' : 'unknown')}
                  </span>
                </div>
                <pre className="text-[10px] text-gray-400 overflow-x-auto custom-scrollbar p-2 bg-black/20 rounded">
                  {JSON.stringify(log.message, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default LspInspectorPanel;
