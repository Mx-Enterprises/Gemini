
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Send, Globe, Zap, Volume2, Trash2, Cpu, Sparkles, ChevronDown, ChevronUp, ArrowRight, UserCheck, ShieldCheck, HardHat, Terminal, Palette, Beaker, Container, BookOpen, Search, X, Loader2, Mic, MicOff, Paperclip, FileImage, FileVideo, BrainCircuit, History, Download, Copy, Check, ChevronRight, ZapOff, Calculator, FileText, User, Calendar, Mail, MessageSquare, Phone, Smartphone, Radio, Waves, Activity, VolumeX, Briefcase, Scale, Users, TrendingUp, ShieldAlert, Skull } from 'lucide-react';
import { geminiService, playPCM, encode, decode, decodeAudioData } from '../services/geminiService';
import { memoryService } from '../services/memoryService';
import { loggerService } from '../services/loggerService';
import { notificationService } from '../services/notificationService';
import { Message, File, ChatPersona, AIConfig } from '../types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface ChatPanelProps {
  projectFiles: File[];
  onApplyCode: (code: string) => void;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  persona: ChatPersona;
  setPersona: React.Dispatch<React.SetStateAction<ChatPersona>>;
  mode: 'normal' | 'search' | 'fast';
  setMode: React.Dispatch<React.SetStateAction<'normal' | 'search' | 'fast'>>;
  isThinking: boolean;
  setIsThinking: React.Dispatch<React.SetStateAction<boolean>>;
  input: string;
  setInput: React.Dispatch<React.SetStateAction<string>>;
  activeFileContent?: string;
  cursorPosition?: { line: number; ch: number };
}

const ChatPanel: React.FC<ChatPanelProps> = ({ 
  projectFiles, 
  onApplyCode, 
  messages, 
  setMessages,
  persona,
  setPersona,
  mode,
  setMode,
  isThinking,
  setIsThinking,
  input,
  setInput,
  activeFileContent,
  cursorPosition
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [isAutoTalkback, setIsAutoTalkback] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [aiConfig, setAiConfig] = useState<AIConfig>({
    temperature: 0.7,
    topK: 40,
    topP: 0.95
  });
  
  // Turn-based Voice (Transcription)
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  
  // Live Voice (Real-time Session)
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [isLiveConnecting, setIsLiveConnecting] = useState(false);
  const [liveTranscription, setLiveTranscription] = useState<{ text: string; isUser: boolean } | null>(null);

  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [attachedMedia, setAttachedMedia] = useState<{ data: string; mimeType: string; name: string } | null>(null);
  const [showPersonaMenu, setShowPersonaMenu] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const personaMenuRef = useRef<HTMLDivElement>(null);

  // Live API Refs
  const sessionRef = useRef<any>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  useEffect(() => {
    if (scrollRef.current && !searchQuery) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (personaMenuRef.current && !personaMenuRef.current.contains(event.target as Node)) {
        setShowPersonaMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (sessionRef.current) sessionRef.current.close();
      if (audioCtxRef.current) audioCtxRef.current.close();
    };
  }, []);

  const handleSpeak = async (msg: Message) => {
    if (speakingId) return;
    setSpeakingId(msg.id);
    try {
      await geminiService.textToSpeech(msg.content, msg.persona || persona);
    } catch (error) {
      console.error("Neural speech synthesis failed", error);
    } finally {
      setSpeakingId(null);
    }
  };

  const processInputAudio = useCallback(async (stream: MediaStream) => {
    if (!sessionRef.current) return;
    const inputCtx = new AudioContext({ sampleRate: 16000 });
    const source = inputCtx.createMediaStreamSource(stream);
    const processor = inputCtx.createScriptProcessor(4096, 1, 1);
    
    processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      const l = inputData.length;
      const int16 = new Int16Array(l);
      for (let i = 0; i < l; i++) {
        int16[i] = inputData[i] * 32768;
      }
      const pcmBlob = {
        data: encode(new Uint8Array(int16.buffer)),
        mimeType: 'audio/pcm;rate=16000',
      };
      if (sessionRef.current) sessionRef.current.sendRealtimeInput({ media: pcmBlob });
    };
    source.connect(processor);
    processor.connect(inputCtx.destination);
    return () => {
      processor.disconnect();
      source.disconnect();
      inputCtx.close();
    };
  }, []);

  const toggleLiveSession = async () => {
    if (isLiveActive) {
      if (sessionRef.current) sessionRef.current.close();
      setIsLiveActive(false);
      return;
    }
    setIsLiveConnecting(true);
    try {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const sessionPromise = geminiService.connectVoice({
        onAudio: async (base64) => {
          if (!audioCtxRef.current) return;
          nextStartTimeRef.current = Math.max(nextStartTimeRef.current, audioCtxRef.current.currentTime);
          const buffer = await decodeAudioData(decode(base64), audioCtxRef.current, 24000, 1);
          const source = audioCtxRef.current.createBufferSource();
          source.buffer = buffer;
          source.connect(audioCtxRef.current.destination);
          source.start(nextStartTimeRef.current);
          nextStartTimeRef.current += buffer.duration;
          sourcesRef.current.add(source);
          source.onended = () => sourcesRef.current.delete(source);
        },
        onInterrupted: () => {
          sourcesRef.current.forEach(s => { try { s.stop(); } catch(e){} });
          sourcesRef.current.clear();
          nextStartTimeRef.current = 0;
        },
        onTranscription: (text, isUser) => {
          setLiveTranscription({ text, isUser });
        },
        onTurnComplete: () => {
          setLiveTranscription(null);
        },
        onClose: () => {
          setIsLiveActive(false);
          setLiveTranscription(null);
        },
        onError: (e) => {
          loggerService.error('LiveMode', 'Session Error: ' + e.message);
          setIsLiveActive(false);
        }
      }, persona);
      sessionRef.current = await sessionPromise;
      await processInputAudio(stream);
      setIsLiveActive(true);
      loggerService.info('LiveMode', `Direct Neural Link with ${persona} operational.`);
    } catch (err) {
      loggerService.error('LiveMode', 'Critical Link Failure.');
    } finally {
      setIsLiveConnecting(false);
    }
  };

  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    if (isAutoTalkback && lastMsg?.role === 'assistant' && !lastMsg.isStreaming && !isLiveActive) {
      handleSpeak(lastMsg);
    }
  }, [messages.length, isAutoTalkback, isLiveActive]);

  const startVoiceInput = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await handleVoiceTranscription(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };
      mediaRecorder.start();
      setIsVoiceRecording(true);
      loggerService.info('VoiceInput', 'Neural Dictation Active.');
    } catch (err) {
      loggerService.error('VoiceInput', 'Microphone Hardware Error.');
    }
  };

  const stopVoiceInput = () => {
    if (mediaRecorderRef.current && isVoiceRecording) {
      mediaRecorderRef.current.stop();
      setIsVoiceRecording(false);
    }
  };

  const handleVoiceTranscription = async (blob: Blob) => {
    setIsTranscribing(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        const text = await geminiService.transcribeAudio(base64Audio, blob.type);
        if (text) {
          setInput(prev => prev ? `${prev} ${text}` : text);
          loggerService.info('VoiceInput', 'Transcription Integrated.');
        }
      };
    } catch (err) {
      loggerService.error('VoiceInput', 'Transcription engine fault.');
    } finally {
      setIsTranscribing(false);
    }
  };

  const filteredMessages = useMemo(() => {
    if (!searchQuery) return messages;
    const lowerQuery = searchQuery.toLowerCase();
    return messages.filter(msg => 
      msg.content.toLowerCase().includes(lowerQuery) || 
      (msg.thought && msg.thought.toLowerCase().includes(lowerQuery))
    );
  }, [messages, searchQuery]);

  const handleDownloadMessage = (content: string, id: string) => {
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `response-${id}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadCode = (code: string, language: string) => {
    const ext = language === 'typescript' ? 'tsx' : language === 'javascript' ? 'jsx' : language || 'txt';
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `code.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePurgeHistory = () => {
    setMessages([{ id: '1', role: 'assistant', content: 'NEURAL CACHE PURGED. SYSTEM RESET.', persona: 'root' }]);
    memoryService.clearSessionContext();
  };

  const handleSend = async () => {
    if ((!input.trim() && !attachedMedia) || loading) return;

    let contextualPrompt = input;
    if (activeFileContent && cursorPosition) {
        contextualPrompt = `[CONTEXT: ACTIVE_FILE_CONTENT]
${activeFileContent}

[CONTEXT: CURSOR_POSITION]
Line: ${cursorPosition.line}, Column: ${cursorPosition.ch}

[USER_REQUEST]
${input}`;
    }

    const userMsg: Message = { 
      id: Date.now().toString(), 
      role: 'user', 
      content: input, 
      imageUrl: attachedMedia?.mimeType.startsWith('image/') ? attachedMedia.data : undefined 
    };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setLoading(true);
    const assistantMsgId = (Date.now() + 1).toString();
    const assistantMsg: Message = { 
      id: assistantMsgId, 
      role: 'assistant', 
      content: '', 
      isStreaming: true,
      persona: persona,
      model: mode === 'search' ? 'Gemini 3 Flash' : mode === 'fast' ? 'Gemini 2.5 Flash Lite' : 'Gemini 3 Pro'
    };
    setMessages(prev => [...prev, assistantMsg]);
    try {
      if (attachedMedia) {
        const result = await geminiService.analyzeMedia(attachedMedia.data.split(',')[1], attachedMedia.mimeType, contextualPrompt || "Analyze this media.");
        setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, content: result || '', isStreaming: false } : m));
        setAttachedMedia(null);
      } else if (mode === 'search') {
        const searchResult = await geminiService.searchGrounding(contextualPrompt);
        setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, content: searchResult.text, groundingUrls: searchResult.sources, isStreaming: false } : m));
      } else if (mode === 'fast') {
        const text = await geminiService.fastResponse(contextualPrompt);
        setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, content: text || '', isStreaming: false } : m));
      } else {
        const stream = geminiService.chatStream(contextualPrompt, projectFiles, persona, isThinking, mode === 'normal' ? 'pro' : 'lite', aiConfig);
        let fullText = '';
        let thought = '';
        for await (const chunk of stream) {
          if (chunk.candidates?.[0]?.content?.parts?.[0]?.thought) {
            thought += chunk.candidates[0].content.parts[0].thought;
          }
          if (chunk.text) {
            fullText += chunk.text;
          }
          setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, content: fullText, thought: thought } : m));
        }
        setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, isStreaming: false } : m));
      }
    } catch (error: any) {
      if (error.message?.includes('Requested entity was not found.')) {
        await (window as any).aistudio.openSelectKey();
      }
      setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, content: 'Neural Link Fault. Retrying...', isStreaming: false } : m));
    } finally {
      setLoading(false);
    }
  };

  const team: { id: ChatPersona; icon: any; label: string; color: string; desc: string }[] = [
    { id: 'root', icon: <Skull size={14} />, label: 'MASTER CHIEF', color: 'text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]', desc: 'OMEGA KERNEL. Absolute Authority. No Restrictions.' },
    { id: 'cfo', icon: <Calculator size={14} />, label: 'CFO', color: 'text-emerald-400', desc: 'Money, Tax, & Strategy.' },
    { id: 'sales', icon: <TrendingUp size={14} />, label: 'Sales', color: 'text-green-500', desc: 'CRM, Leads & Closing.' },
    { id: 'legal', icon: <Scale size={14} />, label: 'Legal', color: 'text-slate-300', desc: 'Contracts & Compliance.' },
    { id: 'hr', icon: <Users size={14} />, label: 'HR', color: 'text-pink-300', desc: 'Talent & Ops Management.' },
    { id: 'secretary', icon: <Briefcase size={14} />, label: 'Secretary', color: 'text-rose-400', desc: 'Admin, Schedule & Comms.' },
    { id: 'app_dev', icon: <Smartphone size={14} />, label: 'Platform Dev', color: 'text-orange-400', desc: 'Android & Windows Specialist.' },
    { id: 'hacker', icon: <Terminal size={14} />, label: 'Hacker', color: 'text-purple-400', desc: 'System Exploitation & Raw Logic.' },
    { id: 'engineer', icon: <UserCheck size={14} />, label: 'Engineer', color: 'text-blue-400', desc: 'Architecture & Scalability.' },
    { id: 'architect', icon: <ShieldCheck size={14} />, label: 'Architect', color: 'text-indigo-400', desc: 'System Infrastructure.' },
    { id: 'designer', icon: <Palette size={14} />, label: 'Designer', color: 'text-cyan-400', desc: 'Aesthetic perfectionist.' },
    { id: 'tester', icon: <Beaker size={14} />, label: 'Chaos Lead', color: 'text-amber-400', desc: 'System Breaking & Recovery.' },
    { id: 'devops', icon: <Container size={14} />, label: 'DevOps', color: 'text-emerald-400', desc: 'Deployment & CI/CD.' },
    { id: 'product', icon: <BookOpen size={14} />, label: 'Product', color: 'text-pink-400', desc: 'Market Strategy.' },
  ];

  const getAgentColor = (p?: ChatPersona) => {
    return team.find(t => t.id === p)?.color || 'text-[#858585]';
  };

  const activePersonaData = team.find(t => t.id === persona) || team[0];
  const isRootActive = persona === 'root';

  return (
    <div className={`flex flex-col h-full bg-gray-100 dark:bg-[#252526] border-l border-gray-300 dark:border-[#333] w-full max-w-full shadow-2xl relative overflow-hidden transition-colors duration-200 ${isRootActive ? 'ring-2 ring-black/10 dark:ring-white/10 ring-inset' : ''}`}>
      <div className={`p-3 border-b border-gray-300 dark:border-[#333] bg-gray-200 dark:bg-[#1e1e1e] flex flex-col gap-3 select-none z-10 transition-all ${isRootActive ? 'border-b-black/20 dark:border-b-white/20' : ''}`}>
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
             <h2 className={`text-[10px] font-bold uppercase tracking-[0.2em] flex items-center gap-2 transition-all ${isRootActive ? 'text-gray-900 dark:text-white' : 'text-gray-600 dark:text-[#858585]'}`}>
              {isRootActive ? <Skull size={14} className="text-white animate-pulse" /> : <Zap size={14} className="text-yellow-400" />} 
              {isRootActive ? 'MASTER OVERRIDE' : 'NEURAL DOCK'}
            </h2>
            {isRootActive && (
               <div className="px-2 py-0.5 bg-gray-800/10 dark:bg-white/10 border border-gray-800/20 dark:border-white/20 rounded text-[8px] font-black text-gray-800 dark:text-white animate-pulse uppercase tracking-tighter">
                  Firewall: Bypassed
               </div>
            )}
            <div className="flex items-center gap-1 bg-black/5 dark:bg-black/30 rounded-full px-1 py-0.5 border border-black/10 dark:border-white/5">
              <button 
                onClick={toggleLiveSession}
                disabled={isLiveConnecting}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-bold transition-all ${
                  isLiveActive 
                    ? 'bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)]' 
                    : 'text-gray-600 dark:text-[#858585] hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {isLiveConnecting ? <Loader2 size={10} className="animate-spin" /> : isLiveActive ? <Activity size={10} className="animate-pulse" /> : <Radio size={10} />}
                {isLiveActive ? 'LIVE' : 'GO LIVE'}
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsThinking(!isThinking)}
              className={`p-1.5 rounded-md border transition-all flex items-center gap-1.5 text-[9px] font-bold ${isThinking ? 'bg-indigo-500/10 dark:bg-indigo-500/20 border-indigo-500 text-indigo-500 dark:text-indigo-400' : 'bg-gray-300 dark:bg-[#2d2d30] border-transparent text-gray-600 dark:text-[#858585] hover:text-gray-900 dark:hover:text-white'}`}
            >
              <BrainCircuit size={12} /> THINKING
            </button>
            <button 
              onClick={() => setMode(mode === 'search' ? 'normal' : 'search')}
              className={`p-1.5 rounded-md border transition-all flex items-center gap-1.5 text-[9px] font-bold ${mode === 'search' ? 'bg-blue-500/10 dark:bg-blue-500/20 border-blue-500 text-blue-500 dark:text-blue-400' : 'bg-gray-300 dark:bg-[#2d2d30] border-transparent text-gray-600 dark:text-[#858585] hover:text-gray-900 dark:hover:text-white'}`}
            >
              <Globe size={12} /> SEARCH
            </button>
            <button 
              onClick={() => setShowSettings(!showSettings)}
              className={`p-1.5 rounded-md border transition-all flex items-center gap-1.5 text-[9px] font-bold ${showSettings ? 'bg-orange-500/10 dark:bg-orange-500/20 border-orange-500 text-orange-500 dark:text-orange-400' : 'bg-gray-300 dark:bg-[#2d2d30] border-transparent text-gray-600 dark:text-[#858585] hover:text-gray-900 dark:hover:text-white'}`}
            >
              <Cpu size={12} /> CONFIG
            </button>
            <button onClick={handlePurgeHistory} className="text-gray-500 dark:text-[#858585] hover:text-gray-900 dark:hover:text-white transition-colors p-1">
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {showSettings && (
          <div className="px-3 pb-3 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label className="text-[8px] font-bold text-gray-500 uppercase tracking-tighter">Temp: {aiConfig.temperature}</label>
                <input 
                  type="range" min="0" max="2" step="0.1" 
                  value={aiConfig.temperature} 
                  onChange={(e) => setAiConfig(prev => ({ ...prev, temperature: parseFloat(e.target.value) }))}
                  className="w-full h-1 bg-gray-300 dark:bg-[#333] rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-bold text-gray-500 uppercase tracking-tighter">Top K: {aiConfig.topK}</label>
                <input 
                  type="range" min="1" max="100" step="1" 
                  value={aiConfig.topK} 
                  onChange={(e) => setAiConfig(prev => ({ ...prev, topK: parseInt(e.target.value) }))}
                  className="w-full h-1 bg-gray-300 dark:bg-[#333] rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-bold text-gray-500 uppercase tracking-tighter">Top P: {aiConfig.topP}</label>
                <input 
                  type="range" min="0" max="1" step="0.05" 
                  value={aiConfig.topP} 
                  onChange={(e) => setAiConfig(prev => ({ ...prev, topP: parseFloat(e.target.value) }))}
                  className="w-full h-1 bg-gray-300 dark:bg-[#333] rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>
            </div>
            {activeFileContent && (
              <div className="flex items-center gap-2 px-2 py-1 bg-blue-500/10 border border-blue-500/20 rounded text-[8px] font-bold text-blue-400 uppercase tracking-widest">
                <Terminal size={10} /> Context Active: {cursorPosition?.line}:{cursorPosition?.ch}
              </div>
            )}
          </div>
        )}
        
          <div className="flex overflow-x-auto gap-1 pb-1 custom-scrollbar no-scrollbar">
            {team.map(agent => (
              <button 
                key={agent.id}
                onClick={() => {
                  setPersona(agent.id);
                  notificationService.add('System', `Neural Link established with ${agent.label}`, 'ai');
                }}
                className={`flex-shrink-0 px-3 py-1.5 rounded-md transition-all flex items-center gap-2 text-[10px] font-bold border group/agent ${
                  persona === agent.id 
                    ? (agent.id === 'root' ? 'bg-gray-900 text-white dark:bg-white dark:text-black border-gray-900 dark:border-white shadow-[0_0_15px_rgba(255,255,255,0.3)]' : 'bg-black/10 dark:bg-white/10 border-black/20 dark:border-white/40 text-gray-900 dark:text-white shadow-lg')
                    : 'bg-gray-300 dark:bg-[#2d2d30] border-transparent text-gray-600 dark:text-[#858585] hover:text-gray-800 dark:hover:text-[#cccccc] hover:border-gray-400 dark:hover:border-[#444]'
                }`}
              >
                <span className={`transition-transform duration-300 group-hover/agent:scale-125 ${agent.id === 'root' && persona === 'root' ? 'text-black' : agent.color}`}>{agent.icon}</span>
                {agent.label.toUpperCase()}
              </button>
            ))}
          </div>
      </div>

      <div ref={scrollRef} className={`flex-grow min-h-0 overflow-y-auto p-4 space-y-6 scroll-smooth custom-scrollbar relative transition-all ${isRootActive ? 'bg-black/90 dark:bg-black/80' : 'bg-gray-200/50 dark:bg-[#1e1e1e]/50'}`}>
        {filteredMessages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} group/msgcontainer`}>
            {!msg.isSummary && (
              <div className={`flex items-center gap-2 mb-1 px-1 text-[9px] font-bold tracking-widest uppercase select-none ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                {msg.role === 'user' ? (
                  <span className="text-blue-500">USER</span>
                ) : (
                  <>
                    <span className={getAgentColor(msg.persona)}>{msg.persona}</span>
                    <span className="text-[#444]">|</span>
                    <span className="text-[#666]">{msg.model}</span>
                  </>
                )}
              </div>
            )}
            
            <div className={`relative max-w-[95%] p-4 rounded-xl text-[13px] ${
              msg.role === 'user' 
                ? 'bg-blue-600 text-white shadow-xl shadow-blue-500/10 rounded-tr-none' 
                : (msg.persona === 'root' ? 'bg-gray-900/5 dark:bg-white/5 text-gray-800 dark:text-white border border-gray-900/10 dark:border-white/20 shadow-[0_0_20px_rgba(0,0,0,0.05)] dark:shadow-[0_0_20px_rgba(255,255,255,0.05)] rounded-tl-none' : 'bg-white dark:bg-[#252526] text-gray-800 dark:text-[#d4d4d4] border border-gray-300 dark:border-[#333] shadow-lg rounded-tl-none')
            }`}>
              <div className="font-sans break-words prose prose-sm max-w-none text-[12px] leading-relaxed dark:prose-invert">
                <ReactMarkdown 
                  remarkPlugins={[remarkGfm]}
                  components={{
                    p: ({ children }) => <div className="mb-4 last:mb-0">{children}</div>,
                    code({ node, inline, className, children, ...props }: any) {
                      const match = /language-(\w+)/.exec(className || '');
                      const language = match ? match[1] : 'text';
                      const codeValue = String(children).replace(/\n$/, '');
                      return !inline ? (
                        <div className="rounded-lg overflow-hidden my-4 border border-[#444] bg-[#1e1e1e] group/code shadow-2xl">
                          <div className="bg-[#2d2d30] px-3 py-2 text-[9px] text-[#858585] border-b border-[#333] flex justify-between items-center font-bold tracking-widest select-none">
                            <span className="flex items-center gap-2 text-white uppercase font-mono">
                              {language}
                            </span>
                            <div className="flex items-center gap-2">
                               <button onClick={() => onApplyCode(codeValue)} className="bg-white/10 hover:bg-white/20 text-white px-3 py-1 rounded transition-all flex items-center gap-2 text-[9px] border border-white/20">
                                <ArrowRight size={10} /> APPLY
                              </button>
                            </div>
                          </div>
                          <div className="p-4 overflow-x-auto custom-scrollbar select-text">
                            <code className={`${className} font-mono text-[12px]`} {...props}>
                              {children}
                            </code>
                          </div>
                        </div>
                      ) : (
                        <code className="bg-[#3c3c3c] px-1.5 py-0.5 rounded text-white font-mono text-[11px]" {...props}>
                          {children}
                        </code>
                      );
                    }
                  }}
                >
                  {msg.content || (msg.isStreaming ? '...' : '')}
                </ReactMarkdown>
                {msg.groundingUrls && msg.groundingUrls.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-white/10 flex flex-col gap-1">
                    <div className="text-[9px] font-bold text-[#858585] uppercase flex items-center gap-1">
                      <Globe size={10} /> Sources
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {msg.groundingUrls.map((source, idx) => (
                        <a 
                          key={idx} 
                          href={source.uri} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-[10px] bg-black/20 hover:bg-blue-500/20 text-blue-300 hover:text-blue-200 px-2 py-1 rounded truncate max-w-[200px] border border-white/5 hover:border-blue-500/30 transition-colors flex items-center gap-1.5"
                        >
                          <div className="w-1 h-1 rounded-full bg-blue-500" />
                          {source.title || source.uri}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {isLiveActive && liveTranscription && (
          <div className={`flex flex-col ${liveTranscription.isUser ? 'items-end' : 'items-start'} animate-in fade-in duration-300`}>
             <div className="flex items-center gap-2 mb-1 px-1 text-[9px] font-bold tracking-widest uppercase text-emerald-400">
               {liveTranscription.isUser ? 'USER (LIVE)' : `${persona.toUpperCase()} (LIVE)`}
               <Waves size={10} className="animate-pulse" />
             </div>
             <div className={`p-4 rounded-xl text-[12px] italic ${liveTranscription.isUser ? 'bg-emerald-600/10 text-emerald-200 border border-emerald-500/20' : 'bg-black/40 text-emerald-300 border border-emerald-500/10'}`}>
                {liveTranscription.text}
             </div>
          </div>
        )}
      </div>

      <div className={`p-4 border-t shadow-2xl relative transition-all ${isRootActive ? 'bg-gray-300 dark:bg-[#0a0a0a] border-black/10 dark:border-white/10' : 'bg-gray-200 dark:bg-[#1e1e1e] border-gray-300 dark:border-[#333]'}`}>
        <div className="relative group flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <button 
              onClick={() => setShowPersonaMenu(!showPersonaMenu)}
              className={`flex items-center gap-2 px-3 py-1.5 border rounded-md transition-all text-[10px] font-bold ${isRootActive ? 'bg-gray-900 text-white dark:bg-white dark:text-black border-gray-900 dark:border-white' : 'bg-gray-300 dark:bg-[#2d2d30] border-gray-400 dark:border-[#333] hover:bg-gray-400 dark:hover:bg-[#3c3c3c]'}`}
            >
              <span className={isRootActive ? 'text-black' : activePersonaData.color}>{activePersonaData.icon}</span>
              <span className="uppercase tracking-wider">{activePersonaData.label}</span>
              <ChevronUp size={12} className={`transition-transform ${showPersonaMenu ? 'rotate-180' : ''}`} />
            </button>
            <div className="flex gap-2">
               <button onClick={() => fileInputRef.current?.click()} className="p-2 bg-gray-300 dark:bg-[#2d2d30] hover:bg-gray-400 dark:hover:bg-[#3c3c3c] rounded-lg text-gray-600 dark:text-[#858585] hover:text-gray-900 dark:hover:text-white transition-all border border-gray-400 dark:border-[#333]">
                 <Paperclip size={16} />
               </button>
               <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => {
                 const file = e.target.files?.[0];
                 if (file) {
                   const reader = new FileReader();
                   reader.onload = () => setAttachedMedia({ data: reader.result as string, mimeType: file.type, name: file.name });
                   reader.readAsDataURL(file);
                 }
               }} accept="image/*,video/*" />
            </div>
          </div>

          {showPersonaMenu && (
            <div className="absolute bottom-full left-0 mb-2 w-full bg-gray-100 dark:bg-[#252526] border border-gray-300 dark:border-[#333] rounded-lg shadow-2xl z-[60] overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200 max-h-[400px] overflow-y-auto custom-scrollbar">
              {team.map((agent) => (
                <button
                  key={agent.id}
                  onClick={() => {
                    setPersona(agent.id);
                    setShowPersonaMenu(false);
                  }}
                  className={`w-full flex items-center gap-3 p-3 hover:bg-gray-200 dark:hover:bg-[#37373d] transition-colors text-left group ${persona === agent.id ? 'bg-gray-200/50 dark:bg-[#37373d]/50' : ''}`}
                >
                  <div className={`p-2 rounded bg-black/5 dark:bg-black/20 ${agent.color}`}>
                    {agent.icon}
                  </div>
                  <div className="flex-grow">
                    <div className={`text-[10px] font-bold uppercase tracking-tight ${persona === agent.id ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-[#cccccc]'}`}>{agent.label}</div>
                    <div className="text-[9px] text-gray-500 dark:text-[#858585] leading-tight mt-0.5">{agent.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {attachedMedia && (
            <div className="flex items-center gap-2 p-2 bg-gray-200 dark:bg-[#2d2d30] border border-gray-300 dark:border-[#333] rounded-lg mb-2 w-fit">
              {attachedMedia.mimeType.startsWith('image/') ? <FileImage size={14} className="text-blue-400" /> : <FileVideo size={14} className="text-purple-400" />}
              <span className="text-[10px] font-bold text-gray-700 dark:text-[#cccccc] truncate max-w-[150px]">{attachedMedia.name}</span>
              <button onClick={() => setAttachedMedia(null)} className="text-gray-500 hover:text-rose-500 transition-colors">
                <X size={14} />
              </button>
            </div>
          )}

          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
              placeholder={isLiveActive ? "NEURAL LINK ACTIVE..." : `COMMAND ${persona.toUpperCase()}...`}
              className={`w-full text-gray-800 dark:text-white rounded-xl p-4 pr-24 pb-2 text-sm outline-none focus:ring-1 resize-none min-h-[80px] border transition-all ${isLiveActive ? 'opacity-30 pointer-events-none' : ''} ${isRootActive ? 'bg-white dark:bg-black border-gray-800/20 dark:border-white/20 focus:ring-gray-800/40 dark:focus:ring-white/40' : 'bg-gray-100 dark:bg-[#2d2d30] border-gray-300 dark:border-[#333] focus:ring-blue-500'}`}
            />
            <div className="absolute right-3 bottom-3 flex items-center gap-2">
              <button 
                onClick={handleSend} 
                disabled={loading || (!input.trim() && !attachedMedia) || isLiveActive} 
                className={`p-2 rounded-lg transition-all shadow-lg disabled:opacity-50 ${isRootActive ? 'bg-gray-900 text-white hover:bg-gray-700 dark:bg-white dark:text-black dark:hover:bg-zinc-200' : 'bg-blue-600 text-white hover:bg-blue-500 shadow-blue-500/20'}`}
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatPanel;
