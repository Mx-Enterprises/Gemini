
import React, { useState, useRef, useEffect } from 'react';
import { MessageSquareShare, Play, Users, Loader2, Volume2, ShieldCheck, Calculator, Cpu, TrendingUp, Sparkles, UserPlus, X, Zap } from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { ChatPersona } from '../types';
import { notificationService } from '../services/notificationService';

const PERSONA_CONFIG: Record<ChatPersona, { icon: any; color: string; label: string }> = {
  architect: { icon: <ShieldCheck size={14} />, color: 'text-indigo-400', label: 'Architect' },
  cfo: { icon: <Calculator size={14} />, color: 'text-emerald-400', label: 'CFO' },
  engineer: { icon: <Cpu size={14} />, color: 'text-blue-400', label: 'Engineer' },
  sales: { icon: <TrendingUp size={14} />, color: 'text-green-500', label: 'Sales' },
  product: { icon: <Sparkles size={14} />, color: 'text-pink-400', label: 'Product' },
  root: { icon: <Zap size={14} />, color: 'text-white', label: 'Root' },
  // ... add others as needed
} as any;

const BoardroomPanel: React.FC = () => {
  const [topic, setTopic] = useState('');
  const [selectedPersonas, setSelectedPersonas] = useState<ChatPersona[]>(['architect', 'engineer', 'cfo']);
  const [isDebating, setIsDebating] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [debateContent, setDebateContent] = useState<{ persona: ChatPersona; text: string }[]>([]);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [debateContent]);

  const togglePersona = (p: ChatPersona) => {
    if (selectedPersonas.includes(p)) setSelectedPersonas(selectedPersonas.filter(x => x !== p));
    else setSelectedPersonas([...selectedPersonas, p]);
  };

  const runDebate = async () => {
    if (!topic.trim() || isDebating) return;
    setIsDebating(true);
    setDebateContent([]);
    
    try {
      const fullDebate = await geminiService.boardDebate(topic, selectedPersonas);
      const lines = fullDebate.split('\n').filter(l => l.includes(':'));
      
      const parsed = lines.map(line => {
        const [name, ...rest] = line.split(':');
        const personaMatch = selectedPersonas.find(p => p.toLowerCase() === name.toLowerCase().trim()) || 'root' as ChatPersona;
        return { persona: personaMatch, text: rest.join(':').trim() };
      });
      
      setDebateContent(parsed);
    } catch (e) {
      console.error(e);
    } finally {
      setIsDebating(false);
    }
  };

  const playAudio = async () => {
    if (debateContent.length === 0 || isSpeaking) return;
    setIsSpeaking(true);
    try {
      const textForTTS = debateContent.map(d => `${d.persona}: ${d.text}`).join('\n');
      const speakers = selectedPersonas.map(p => ({ name: p, persona: p }));
      await geminiService.multiSpeakerSpeech(textForTTS, speakers);
    } finally {
      setIsSpeaking(false);
    }
  };

  const [activeView, setActiveView] = useState<'debate' | 'team'>('debate');

  const teamMembers = [
    { name: 'Alex Chen', role: 'Lead Engineer', persona: 'engineer', status: 'online' },
    { name: 'Sarah Miller', role: 'Product Designer', persona: 'designer', status: 'busy' },
    { name: 'David Kim', role: 'Backend Dev', persona: 'engineer', status: 'offline' },
    { name: 'Elena Rossi', role: 'QA Engineer', persona: 'tester', status: 'online' },
  ];

  const handleDeploy = () => {
    notificationService.add('Boardroom', 'Strategy deployed to tactical units.', 'success');
  };

  return (
    <div className="flex flex-col h-full bg-[#252526] border-l border-[#333] w-full max-w-lg p-4 overflow-hidden">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#969696] flex items-center gap-2 select-none">
          <MessageSquareShare size={14} className="text-indigo-400" /> NEURAL BOARDROOM
        </h2>
        <div className="flex bg-[#1e1e1e] rounded-lg p-1 border border-[#333]">
          <button 
            onClick={() => setActiveView('debate')}
            className={`px-3 py-1 text-[10px] font-bold rounded transition-all ${activeView === 'debate' ? 'bg-indigo-600 text-white' : 'text-[#858585] hover:text-white'}`}
          >
            DEBATE
          </button>
          <button 
            onClick={() => setActiveView('team')}
            className={`px-3 py-1 text-[10px] font-bold rounded transition-all ${activeView === 'team' ? 'bg-indigo-600 text-white' : 'text-[#858585] hover:text-white'}`}
          >
            TEAM
          </button>
        </div>
      </div>

      {activeView === 'debate' ? (
        <>
          <div className="bg-[#1e1e1e] p-4 rounded-xl border border-[#333] mb-4 space-y-4">
            {/* ... existing debate controls ... */}
            <div>
              <label className="text-[10px] font-bold text-[#858585] uppercase mb-2 block">Board of Directors</label>
              <div className="flex flex-wrap gap-2">
                {Object.entries(PERSONA_CONFIG).map(([id, config]: any) => (
                  <button
                    key={id}
                    onClick={() => togglePersona(id as ChatPersona)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold border transition-all ${selectedPersonas.includes(id as ChatPersona) ? 'bg-indigo-500/20 border-indigo-500 text-white' : 'bg-[#2d2d30] border-transparent text-[#858585] hover:text-white'}`}
                  >
                    <span className={config.color}>{config.icon}</span>
                    {config.label.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Topic: 'Should we pivot to a subscription model and use Rust for the backend?'"
              className="w-full bg-[#3c3c3c] text-white text-xs p-3 rounded-lg h-24 outline-none border border-[#444] resize-none focus:border-indigo-500"
            />
            
            <div className="flex gap-2">
              <button
                onClick={runDebate}
                disabled={isDebating || !topic.trim()}
                className="flex-grow py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-900/20 disabled:opacity-50"
              >
                {isDebating ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                CONVENE BOARD
              </button>
              {debateContent.length > 0 && (
                <>
                  <button
                    onClick={playAudio}
                    disabled={isSpeaking}
                    className="px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold transition-all flex items-center justify-center"
                    title="Listen to Debate"
                  >
                    {isSpeaking ? <Loader2 size={16} className="animate-spin" /> : <Volume2 size={16} />}
                  </button>
                  <button
                    onClick={handleDeploy}
                    className="px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold transition-all flex items-center justify-center gap-2 text-[10px] uppercase tracking-widest"
                  >
                    <Zap size={14} /> DEPLOY
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex-grow overflow-hidden flex flex-col bg-[#1e1e1e] rounded-xl border border-[#333]">
            <div className="p-2 bg-[#252526] border-b border-[#333] text-[10px] font-bold text-[#858585] uppercase tracking-widest text-center">Neural Discussion Log</div>
            <div ref={scrollRef} className="flex-grow overflow-y-auto p-4 space-y-4 custom-scrollbar">
              {debateContent.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-[#444] opacity-40 italic">
                   <Users size={32} className="mb-2" />
                   <p className="text-[10px] uppercase tracking-widest">Awaiting Board Consensus</p>
                </div>
              )}
              {debateContent.map((msg, i) => (
                <div key={i} className="animate-in slide-in-from-left-2 duration-300">
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="p-1 rounded bg-[#2d2d2d] border border-[#333]">
                      {PERSONA_CONFIG[msg.persona]?.icon || <Users size={12} />}
                    </div>
                    <span className={`text-[10px] font-black uppercase tracking-widest ${PERSONA_CONFIG[msg.persona]?.color || 'text-white'}`}>
                      {PERSONA_CONFIG[msg.persona]?.label || msg.persona}
                    </span>
                  </div>
                  <div className="ml-7 bg-[#252526] p-3 rounded-lg border border-[#333] text-[12px] leading-relaxed text-[#cccccc] shadow-sm">
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="flex-grow bg-[#1e1e1e] rounded-xl border border-[#333] p-4 space-y-4 overflow-y-auto custom-scrollbar">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-[10px] font-bold text-white uppercase tracking-widest">Active Personnel</h3>
            <button className="p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg">
              <UserPlus size={14} />
            </button>
          </div>
          {teamMembers.map((member, i) => (
            <div key={i} className="flex items-center justify-between p-3 bg-[#252526] rounded-xl border border-[#333] hover:border-[#444] transition-all">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white">
                    {member.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#252526] ${
                    member.status === 'online' ? 'bg-emerald-500' : 
                    member.status === 'busy' ? 'bg-rose-500' : 'bg-gray-500'
                  }`} />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{member.name}</div>
                  <div className="text-[10px] text-[#858585] font-bold uppercase tracking-tighter">{member.role}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-[#1e1e1e] rounded-lg text-[#858585]">
                  {PERSONA_CONFIG[member.persona as ChatPersona]?.icon}
                </div>
                <button className="p-1.5 hover:bg-rose-500/10 text-[#444] hover:text-rose-500 rounded-lg transition-colors">
                  <X size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default BoardroomPanel;
