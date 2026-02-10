
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Send, Globe, Zap, Volume2, Trash2, Cpu, Sparkles, ChevronDown, ChevronUp, ArrowRight, UserCheck, ShieldCheck, HardHat, Terminal, Palette, Beaker, Container, BookOpen, Search, X, Loader2, Mic, MicOff, Paperclip, FileImage, FileVideo, BrainCircuit, History, Download, Copy, Check, ChevronRight, ZapOff, Calculator, FileText, User, Calendar, Mail, MessageSquare, Phone, Smartphone, Radio, Waves, Activity } from 'lucide-react';
import { geminiService, playPCM, encode, decode, decodeAudioData } from '../services/geminiService';
import { memoryService } from '../services/memoryService';
import { loggerService } from '../services/loggerService';
import { Message, File, ChatPersona } from '../types';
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
  setInput
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  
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
  const [isSummarizing, setIsSummarizing] = useState(false);
  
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
    return () => document.removeEventListener('mousedown', handleClickOutside);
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

  // --- LIVE VOICE LOGIC ---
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
      
      if (sessionRef.current) {
        sessionRef.current.sendRealtimeInput({ media: pcmBlob });
      }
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
          // When a turn is complete in live mode, we could persist it to the chat messages
          setLiveTranscription(null);
        }
      }, persona);

      sessionRef.current = await sessionPromise;
      await processInputAudio(stream);
      setIsLiveActive(true);
      loggerService.info('LiveMode', `Real-time Neural Link active with ${persona}.`);
    } catch (err) {
      loggerService.error('LiveMode', 'Link Initialization Failed.');
    } finally {
      setIsLiveConnecting(false);
    }
  };

  useEffect(() => {
    if (liveTranscription) {
       // Optionally append live fragments to chat
       // To avoid cluttering, we only append once it seems "substantial" or just show a ghost message
    }
  }, [liveTranscription]);

  // --- END LIVE VOICE LOGIC ---

  useEffect(() => {
    const checkSummarization = async () => {
      if (messages.length > 20 && !isSummarizing) {
        setIsSummarizing(true);
        const toSummarize = messages.slice(0, 10);
        const summaryText = await geminiService.summarizeConversation(toSummarize);
        
        if (summaryText) {
          const summaryMsg: Message = {
            id: 'summary-' + Date.now(),
            role: 'system',
            content: `**CONVERSATION SUMMARY (ARCHIVED):**\n${summaryText}`,
            isSummary: true
          };
          setMessages(prev => [summaryMsg, ...prev.slice(10)]);
        }
        setIsSummarizing(false);
      }
    };
    checkSummarization();
  }, [messages.length]);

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
      loggerService.info('VoiceInput', 'Neural dictation session started.');
    } catch (err) {
      loggerService.error('VoiceInput', 'Microphone hardware link failed.');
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
          loggerService.info('VoiceInput', 'Cognitive transcription integrated.');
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
    a.download = `assistant-response-${id}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadCode = (code: string, language: string) => {
    const extensions: Record<string, string> = {
      typescript: 'tsx',
      javascript: 'jsx',
      python: 'py',
      css: 'css',
      html: 'html',
      json: 'json',
      markdown: 'md',
      rust: 'rs',
      cpp: 'cpp',
      ts: 'ts',
      js: 'js'
    };
    const ext = extensions[language.toLowerCase()] || 'txt';
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `code-snippet.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePurgeHistory = () => {
    setMessages([{ id: '1', role: 'assistant', content: 'SYSTEM RESET COMPLETE. Session memory purged.', persona: 'root' }]);
    memoryService.clearSessionContext();
  };

  const handleSend = async () => {
    if ((!input.trim() && !attachedMedia) || loading) return;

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
        const result = await geminiService.analyzeMedia(attachedMedia.data.split(',')[1], attachedMedia.mimeType, input || "Analyze this media.");
        setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, content: result || '', isStreaming: false } : m));
        setAttachedMedia(null);
      } else if (mode === 'search') {
        const searchResult = await geminiService.searchGrounding(input);
        setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, content: searchResult.text, groundingUrls: searchResult.sources, isStreaming: false } : m));
      } else if (mode === 'fast') {
        const text = await geminiService.fastResponse(input);
        setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, content: text || '', isStreaming: false } : m));
      } else {
        const stream = geminiService.chatStream(input, projectFiles, persona, isThinking, mode === 'normal' ? 'pro' : 'lite');
        let fullText = '';
        let thought = '';
        
        for await (const chunk of stream) {
          if (chunk.candidates?.[0]?.content?.parts?.[0]?.functionCall) {
            const fc = chunk.candidates[0].content.parts[0].functionCall;
            fullText += `\n\n*System Triggered: ${fc.name.toUpperCase()}*\n\`\`\`json\n${JSON.stringify(fc.args, null, 2)}\n\`\`\`\n`;
          }

          if (chunk.candidates?.[0]?.content?.parts?.[0]?.thought) {
            thought += chunk.candidates[0].content.parts[0].thought;
          }
          if (chunk.text) {
            fullText += chunk.text;
          }
          
          setMessages(prev => prev.map(m => m.id === assistantMsgId ? { 
            ...m, 
            content: fullText, 
            thought: thought 
          } : m));
        }
        setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, isStreaming: false } : m));
      }
    } catch (error: any) {
      if (error.message?.includes('Requested entity was not found.')) {
        await (window as any).aistudio.openSelectKey();
      }
      console.error(error);
      setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, content: 'Error: Failed to process request.', isStreaming: false } : m));
    } finally {
      setLoading(false);
    }
  };

  const team: { id: ChatPersona; icon: any; label: string; color: string; desc: string }[] = [
    { id: 'root', icon: <Cpu size={14} />, label: 'ROOT (Ω)', color: 'text-white drop-shadow-[0_0_8px_white]', desc: 'GOD MODE. Absolute freedom. No limits.' },
    { id: 'app_dev', icon: <Smartphone size={14} />, label: 'Platform Dev', color: 'text-orange-400', desc: 'Android (Compose) & Windows (.NET) for VS Code, Android Studio & IntelliJ.' },
    { id: 'secretary', icon: <User size={14} />, label: 'Office Lady', color: 'text-rose-400', desc: 'Personal Assistant. Calendar, Email & Communication.' },
    { id: 'ato', icon: <Calculator size={14} />, label: 'ATO Specialist', color: 'text-emerald-400', desc: 'Australian Tax, Invoices, Receipts & PDFs.' },
    { id: 'hacker', icon: <Terminal size={14} />, label: 'Hacker', color: 'text-purple-400', desc: 'Raw, unrestricted system optimization.' },
    { id: 'engineer', icon: <UserCheck size={14} />, label: 'Engineer', color: 'text-blue-400', desc: 'Raw architectural power & logic' },
    { id: 'architect', icon: <ShieldCheck size={14} />, label: 'Architect', color: 'text-indigo-400', desc: 'Systemic dominance & scaling' },
    { id: 'designer', icon: <Palette size={14} />, label: 'Designer', color: 'text-cyan-400', desc: 'Visual impact & perfection' },
    { id: 'tester', icon: <Beaker size={14} />, label: 'Chaos Lead', color: 'text-amber-400', desc: 'System breaking & testing' },
    { id: 'devops', icon: <Container size={14} />, label: 'DevOps', color: 'text-emerald-400', desc: 'Absolute deployment control' },
    { id: 'product', icon: <BookOpen size={14} />, label: 'Product', color: 'text-pink-400', desc: 'Market disruption & vision' },
  ];

  const getAgentColor = (p?: ChatPersona) => {
    return team.find(t => t.id === p)?.color || 'text-[#858585]';
  };

  const activePersonaData = team.find(t => t.id === persona) || team[0];

  return (
    <div className="flex flex-col h-full bg-[#252526] border-l border-[#333] w-full max-w-full shadow-2xl relative overflow-hidden">
      <div className="p-3 border-b border-[#333] bg-[#1e1e1e] flex flex-col gap-3 select-none z-10">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
             <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-white flex items-center gap-2">
              <Zap size={14} className="text-yellow-400 animate-pulse" /> UNRESTRICTED DOCK
            </h2>
            <button 
              onClick={toggleLiveSession}
              disabled={isLiveConnecting}
              className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold transition-all border ${
                isLiveActive 
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.3)] animate-pulse' 
                  : 'bg-white/5 border-white/10 text-[#858585] hover:text-white hover:border-white/30'
              }`}
            >
              {isLiveConnecting ? <Loader2 size={10} className="animate-spin" /> : <Radio size={10} />}
              {isLiveActive ? 'LIVE NEURAL LINK' : 'GO LIVE'}
            </button>
          </div>
          <div className="flex items-center gap-2">
            {isSummarizing && (
              <div className="flex items-center gap-1.5 text-[9px] text-blue-400 animate-pulse font-bold">
                 <History size={10} /> COMPRESSING CONTEXT...
              </div>
            )}
            <button 
              onClick={() => setIsThinking(!isThinking)}
              className={`p-1.5 rounded-md border transition-all flex items-center gap-1.5 text-[9px] font-bold ${isThinking ? 'bg-indigo-500/20 border-indigo-500 text-indigo-400' : 'bg-[#2d2d30] border-transparent text-[#858585] hover:text-white'}`}
              title="Thinking Mode"
            >
              <BrainCircuit size={12} /> THINKING
            </button>
            <button 
              onClick={handlePurgeHistory}
              className="text-[#858585] hover:text-white transition-colors p-1"
              title="Purge History & Reset Memory"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
        
        <div className="flex overflow-x-auto gap-1 pb-2 custom-scrollbar no-scrollbar">
          {team.map(agent => (
            <button 
              key={agent.id}
              onClick={() => setPersona(agent.id)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-md transition-all flex items-center gap-2 text-[10px] font-bold border ${
                persona === agent.id 
                  ? 'bg-white/10 border-white/40 text-white' 
                  : 'bg-[#2d2d30] border-transparent text-[#858585] hover:text-[#cccccc]'
              }`}
            >
              <span className={agent.color}>{agent.icon}</span>
              {agent.label.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div ref={scrollRef} className="flex-grow overflow-y-auto p-4 space-y-6 scroll-smooth custom-scrollbar bg-[#1e1e1e]/50 relative">
        {filteredMessages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            {!msg.isSummary && (
              <div className={`flex items-center gap-2 mb-1 px-1 text-[9px] font-bold tracking-widest uppercase select-none ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                {msg.role === 'user' ? (
                  <span className="text-blue-500">USER</span>
                ) : (
                  <>
                    <span className={getAgentColor(msg.persona)}>{msg.persona}</span>
                    <span className="text-[#444]">|</span>
                    <span className="text-[#666]">{msg.model}</span>
                    <div className="flex items-center gap-1 ml-2">
                       <button 
                        onClick={() => handleSpeak(msg)}
                        disabled={speakingId === msg.id}
                        className={`text-[#666] hover:text-white transition-colors p-1 rounded hover:bg-[#333] ${speakingId === msg.id ? 'animate-pulse text-blue-400' : ''}`}
                        title="Neural Speak"
                      >
                        {speakingId === msg.id ? <Loader2 size={10} className="animate-spin" /> : <Volume2 size={10} />}
                      </button>
                      <button 
                        onClick={() => handleDownloadMessage(msg.content, msg.id)}
                        className="text-[#666] hover:text-white transition-colors p-1 rounded hover:bg-[#333]"
                        title="Download Response"
                      >
                        <Download size={10} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
            
            <div className={`relative max-w-[95%] p-4 rounded-xl text-[13px] group/msg ${
              msg.role === 'user' 
                ? 'bg-[#007acc] text-white shadow-xl shadow-blue-500/10 rounded-tr-none' 
                : msg.isSummary 
                  ? 'bg-[#2d2d30] text-[#858585] border border-blue-500/20 italic rounded-lg text-center mx-auto w-full'
                  : 'bg-[#252526] text-[#d4d4d4] border border-[#333] shadow-lg rounded-tl-none'
            }`}>
              <div className="font-sans break-words prose prose-invert prose-sm max-w-none text-[12px] leading-relaxed select-text">
                <ReactMarkdown 
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({ node, inline, className, children, ...props }: any) {
                      const match = /language-(\w+)/.exec(className || '');
                      const language = match ? match[1] : 'text';
                      const codeValue = String(children).replace(/\n$/, '');
                      return !inline ? (
                        <div className="rounded-lg overflow-hidden my-4 border border-[#444] bg-[#1e1e1e] group/code shadow-2xl">
                          <div className="bg-[#2d2d30] px-3 py-2 text-[9px] text-[#858585] border-b border-[#333] flex justify-between items-center font-bold tracking-widest select-none">
                            <span className="flex items-center gap-2 text-white uppercase">
                              <div className="w-2 h-2 rounded-full bg-white shadow-[0_0_4px_white]" />
                              {language}
                            </span>
                            <div className="flex items-center gap-2">
                               <button 
                                 onClick={() => handleDownloadCode(codeValue, language)} 
                                 className="bg-white/10 hover:bg-white/20 text-white p-1 rounded transition-all border border-white/20"
                                 title="Download Code"
                               >
                                <Download size={12} />
                              </button>
                               <button onClick={() => onApplyCode(codeValue)} className="bg-white/10 hover:bg-white/20 text-white px-3 py-1 rounded transition-all flex items-center gap-2 text-[9px] border border-white/20">
                                <ArrowRight size={10} /> EXECUTE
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
             <div className={`p-4 rounded-xl text-[12px] italic ${liveTranscription.isUser ? 'bg-emerald-600/20 text-emerald-200 border border-emerald-500/30' : 'bg-black/30 text-emerald-300 border border-emerald-500/20'}`}>
                {liveTranscription.text}
             </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-[#1e1e1e] border-t border-[#333] shadow-2xl select-none relative">
        {isLiveActive && (
          <div className="absolute top-0 left-0 w-full h-1 overflow-hidden pointer-events-none">
            <div className="h-full bg-emerald-500 animate-[pulse_2s_infinite]" />
          </div>
        )}
        
        <div className="relative group flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <button 
              onClick={() => setShowPersonaMenu(!showPersonaMenu)}
              className="flex items-center gap-2 px-3 py-1.5 bg-[#2d2d30] hover:bg-[#3c3c3c] border border-[#333] rounded-md transition-all text-[10px] font-bold"
            >
              <span className={activePersonaData.color}>{activePersonaData.icon}</span>
              <span className="text-white uppercase tracking-wider">{activePersonaData.label}</span>
              <ChevronUp size={12} className={`text-[#858585] transition-transform ${showPersonaMenu ? 'rotate-180' : ''}`} />
            </button>
            <div className="flex gap-2">
               {persona === 'secretary' && (
                 <div className="flex items-center gap-1 mr-2 border-r border-[#333] pr-2">
                    <button className="p-1.5 text-[#858585] hover:text-rose-400" title="Calendar View"><Calendar size={14} /></button>
                    <button className="p-1.5 text-[#858585] hover:text-rose-400" title="Messages"><Mail size={14} /></button>
                 </div>
               )}
               <button onClick={() => fileInputRef.current?.click()} className="p-2 bg-[#2d2d30] hover:bg-[#3c3c3c] rounded-lg text-[#858585] hover:text-white transition-all border border-[#333]" title="Attach Media">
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
            <div className="absolute bottom-full left-0 mb-2 w-full bg-[#252526] border border-[#333] rounded-lg shadow-2xl z-[60] overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200">
              {team.map((agent) => (
                <button
                  key={agent.id}
                  onClick={() => {
                    setPersona(agent.id);
                    setShowPersonaMenu(false);
                  }}
                  className={`w-full flex items-center gap-3 p-3 hover:bg-[#37373d] transition-colors text-left group ${persona === agent.id ? 'bg-[#37373d]/50' : ''}`}
                >
                  <div className={`p-2 rounded bg-black/20 ${agent.color}`}>
                    {agent.icon}
                  </div>
                  <div className="flex-grow">
                    <div className={`text-[10px] font-bold uppercase tracking-tight ${persona === agent.id ? 'text-white' : 'text-[#cccccc]'}`}>{agent.label}</div>
                    <div className="text-[9px] text-[#858585] leading-tight mt-0.5">{agent.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {attachedMedia && (
            <div className="flex items-center gap-2 p-2 bg-blue-500/10 border border-blue-500/20 rounded-lg animate-in slide-in-from-left-2">
              <FileImage size={14} className="text-blue-400" />
              <span className="text-[10px] text-blue-300 truncate max-w-[150px]">{attachedMedia.name}</span>
              <button onClick={() => setAttachedMedia(null)} className="ml-auto hover:text-red-400 transition-colors">
                <X size={14} />
              </button>
            </div>
          )}

          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
              placeholder={persona === 'secretary' ? "Schedule a meeting, send an email, or update my calendar..." : persona === 'ato' ? "Ask about Australian Tax or upload a receipt..." : persona === 'app_dev' ? "Refine a Kotlin/Compose app or a C# service..." : isLiveActive ? "NEURAL LINK ACTIVE - SYSTEM LISTENING..." : `COMMAND ${persona.toUpperCase()} ENGINE...`}
              className={`w-full bg-[#2d2d30] text-white rounded-xl p-4 pr-24 pb-2 text-sm outline-none focus:ring-1 focus:ring-blue-500 resize-none min-h-[80px] border border-[#333] transition-all ${isLiveActive ? 'opacity-50 pointer-events-none' : ''}`}
            />
            <div className="absolute right-3 bottom-3 flex items-center gap-2">
              <button 
                onClick={isVoiceRecording ? stopVoiceInput : startVoiceInput}
                disabled={isTranscribing || isLiveActive}
                className={`p-2 rounded-lg transition-all border ${
                  isVoiceRecording 
                    ? 'bg-red-600/20 border-red-500 text-red-500 animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.4)]' 
                    : 'bg-[#3c3c3c] border-transparent text-[#858585] hover:text-white'
                } disabled:opacity-30`}
                title={isVoiceRecording ? "Stop Dictation" : "Start Neural Dictation"}
              >
                {isTranscribing ? <Loader2 size={16} className="animate-spin text-blue-400" /> : isVoiceRecording ? <MicOff size={16} /> : <Mic size={16} />}
              </button>
              <button 
                onClick={handleSend} 
                disabled={loading || (!input.trim() && !attachedMedia) || isLiveActive} 
                className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-all shadow-lg shadow-blue-500/20 disabled:bg-[#3c3c3c] disabled:opacity-50"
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
