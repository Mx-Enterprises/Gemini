
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Send, Globe, Zap, Volume2, Trash2, Cpu, Sparkles, ChevronDown, ChevronUp, ArrowRight, UserCheck, ShieldCheck, HardHat, Terminal, Palette, Beaker, Container, BookOpen, Search, X, Loader2, Mic, MicOff, Paperclip, FileImage, FileVideo, BrainCircuit, History } from 'lucide-react';
import { geminiService, playPCM } from '../services/geminiService';
import { memoryService } from '../services/memoryService';
import { Message, File, ChatPersona } from '../types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface ChatPanelProps {
  projectFiles: File[];
  onApplyCode: (code: string) => void;
}

const ChatPanel: React.FC<ChatPanelProps> = ({ projectFiles, onApplyCode }) => {
  const [messages, setMessages] = useState<Message[]>(() => memoryService.getChatHistory());
  const [input, setInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [mode, setMode] = useState<'normal' | 'search' | 'fast'>('normal');
  const [persona, setPersona] = useState<ChatPersona>('engineer');
  const [showThought, setShowThought] = useState<Record<string, boolean>>({});
  const [isThinking, setIsThinking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [attachedMedia, setAttachedMedia] = useState<{ data: string; mimeType: string; name: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-save messages whenever they change
  useEffect(() => {
    memoryService.saveChatHistory(messages);
    if (scrollRef.current && !searchQuery) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, searchQuery]);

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

  const startVoiceInput = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = async () => {
          const base64 = (reader.result as string).split(',')[1];
          setLoading(true);
          try {
            const transcription = await geminiService.transcribeAudio(base64, 'audio/webm');
            if (transcription) setInput(transcription);
          } finally {
            setLoading(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (err) {
      console.error("Microphone permission denied", err);
    }
  };

  const stopVoiceInput = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setAttachedMedia({ data: reader.result as string, mimeType: file.type, name: file.name });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSpeak = async (message: Message) => {
    if (speakingId) return;
    setSpeakingId(message.id);
    try {
      const audioData = await geminiService.textToSpeech(message.content);
      if (audioData) {
        await playPCM(audioData);
      }
    } catch (err: any) {
      if (err.message?.includes('Requested entity was not found.')) {
        await (window as any).aistudio.openSelectKey();
      }
      console.error("Speech synthesis failed", err);
    } finally {
      setSpeakingId(null);
    }
  };

  const toggleThought = (id: string) => {
    setShowThought(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Fixed: Added explicit Message type to resetMsg to avoid 'role' string literal inference error.
  const handleClearHistory = () => {
    const resetMsg: Message = { id: '1', role: 'assistant', content: 'Context reset. Awaiting instructions.', persona: 'engineer' as ChatPersona };
    setMessages([resetMsg]);
    memoryService.saveChatHistory([resetMsg]);
  };

  const filteredMessages = useMemo(() => {
    if (!searchQuery.trim()) return messages;
    const query = searchQuery.toLowerCase();
    return messages.filter(m => m.content.toLowerCase().includes(query));
  }, [messages, searchQuery]);

  const team: { id: ChatPersona; icon: any; label: string; color: string }[] = [
    { id: 'engineer', icon: <UserCheck size={14} />, label: 'Engineer', color: 'text-blue-400' },
    { id: 'architect', icon: <ShieldCheck size={14} />, label: 'Architect', color: 'text-indigo-400' },
    { id: 'designer', icon: <Palette size={14} />, label: 'Designer', color: 'text-cyan-400' },
    { id: 'tester', icon: <Beaker size={14} />, label: 'QA Lead', color: 'text-amber-400' },
    { id: 'devops', icon: <Container size={14} />, label: 'DevOps', color: 'text-emerald-400' },
    { id: 'security', icon: <HardHat size={14} />, label: 'Security', color: 'text-red-400' },
    { id: 'hacker', icon: <Terminal size={14} />, label: 'Hacker', color: 'text-purple-400' },
    { id: 'product', icon: <BookOpen size={14} />, label: 'Product', color: 'text-pink-400' },
  ];

  const getAgentColor = (p?: ChatPersona) => {
    return team.find(t => t.id === p)?.color || 'text-[#858585]';
  };

  return (
    <div className="flex flex-col h-full bg-[#252526] border-l border-[#333] w-full max-w-md shadow-2xl">
      <div className="p-3 border-b border-[#333] bg-[#1e1e1e] flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#969696] flex items-center gap-2">
            <Sparkles size={14} className="text-blue-400" /> NEURAL TEAM DOCK
          </h2>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2 py-1 bg-white/5 rounded border border-white/10 text-[9px] text-emerald-400 font-bold">
               <History size={10} /> PERSISTENT
            </div>
            <button 
              onClick={() => setIsThinking(!isThinking)}
              className={`p-1.5 rounded-md border transition-all flex items-center gap-1.5 text-[9px] font-bold ${isThinking ? 'bg-indigo-500/20 border-indigo-500 text-indigo-400' : 'bg-[#2d2d30] border-transparent text-[#858585] hover:text-white'}`}
              title="Thinking Mode (Gemini 3 Pro Max Reasoning)"
            >
              <BrainCircuit size={12} /> THINKING
            </button>
            <button 
              onClick={handleClearHistory}
              className="text-[#858585] hover:text-white transition-colors p-1"
              title="Clear Neural History"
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
                  ? 'bg-[#007acc]/20 border-[#007acc] text-white' 
                  : 'bg-[#2d2d30] border-transparent text-[#858585] hover:text-[#cccccc]'
              }`}
            >
              <span className={agent.color}>{agent.icon}</span>
              {agent.label.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="relative group">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#858585] group-focus-within:text-blue-400 transition-colors" size={12} />
          <input 
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search neural history..."
            className="w-full bg-[#2d2d30] border border-[#3c3c3c] rounded-md py-1.5 pl-8 pr-8 text-[11px] outline-none focus:border-[#007acc] transition-all text-[#cccccc]"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#858585] hover:text-white"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      <div ref={scrollRef} className="flex-grow overflow-y-auto p-4 space-y-6 scroll-smooth custom-scrollbar bg-[#1e1e1e]/50">
        {filteredMessages.length === 0 && searchQuery && (
          <div className="h-full flex flex-col items-center justify-center text-[#858585] opacity-50 space-y-2 py-20">
            <Search size={32} />
            <span className="text-xs font-mono uppercase tracking-widest">No matching synapses found</span>
          </div>
        )}
        {filteredMessages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`flex items-center gap-2 mb-1 px-1 text-[9px] font-bold tracking-widest uppercase ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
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
            
            {msg.imageUrl && (
              <div className="mb-2 max-w-[80%] rounded-lg overflow-hidden border border-[#333]">
                <img src={msg.imageUrl} alt="User Attachment" className="w-full h-auto object-cover" />
              </div>
            )}

            {msg.thought && (
              <div className="mb-2 w-full max-w-[90%]">
                 <button 
                  onClick={() => toggleThought(msg.id)}
                  className="flex items-center gap-2 text-[9px] text-[#858585] hover:text-[#cccccc] mb-1 bg-[#2d2d30] px-2 py-1 rounded-sm border border-[#333]"
                 >
                   {showThought[msg.id] ? <ChevronUp size={10}/> : <ChevronDown size={10}/>}
                   NEURAL TRACE (PRO REASONING)
                 </button>
                 {showThought[msg.id] && (
                   <div className="text-[10px] text-[#858585] italic bg-[#151515] p-3 rounded border border-[#333] whitespace-pre-wrap font-mono leading-relaxed border-l-2 border-l-indigo-500/50 shadow-inner">
                     {msg.thought}
                   </div>
                 )}
              </div>
            )}
            
            <div className={`relative max-w-[95%] p-4 rounded-xl text-[13px] group/msg ${
              msg.role === 'user' 
                ? 'bg-[#007acc] text-white shadow-xl shadow-blue-500/10 rounded-tr-none' 
                : 'bg-[#252526] text-[#d4d4d4] border border-[#333] shadow-lg rounded-tl-none'
            }`}>
              {msg.role === 'assistant' && (
                <button 
                  onClick={() => handleSpeak(msg)}
                  disabled={!!speakingId}
                  className={`absolute -right-8 top-0 p-1.5 rounded-full transition-all hover:bg-[#333] opacity-0 group-hover/msg:opacity-100 ${speakingId === msg.id ? 'text-pink-400 opacity-100' : 'text-[#858585]'}`}
                  title="Generate Speech (Gemini 2.5 Flash TTS)"
                >
                  {speakingId === msg.id ? <Loader2 size={14} className="animate-spin" /> : <Volume2 size={14} />}
                </button>
              )}
              <div className="font-sans break-words prose prose-invert prose-sm max-w-none">
                <ReactMarkdown 
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({ node, inline, className, children, ...props }: any) {
                      const match = /language-(\w+)/.exec(className || '');
                      const codeValue = String(children).replace(/\n$/, '');
                      return !inline ? (
                        <div className="rounded-lg overflow-hidden my-4 border border-[#444] bg-[#1e1e1e] group/code shadow-2xl">
                          <div className="bg-[#2d2d30] px-3 py-2 text-[9px] text-[#858585] border-b border-[#333] flex justify-between items-center font-bold tracking-widest">
                            <span className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-blue-500" />
                              {match ? match[1].toUpperCase() : 'SOURCE'}
                            </span>
                            <button 
                              onClick={() => onApplyCode(codeValue)}
                              className="bg-[#007acc] hover:bg-blue-500 text-white px-3 py-1 rounded transition-all flex items-center gap-2 text-[9px] shadow-lg"
                            >
                              <ArrowRight size={10} /> PATCH SYSTEM
                            </button>
                          </div>
                          <div className="p-4 overflow-x-auto custom-scrollbar">
                            <code className={`${className} font-mono text-[12px] leading-relaxed`} {...props}>
                              {children}
                            </code>
                          </div>
                        </div>
                      ) : (
                        <code className="bg-[#3c3c3c] px-1.5 py-0.5 rounded text-blue-300 font-mono text-[11px]" {...props}>
                          {children}
                        </code>
                      );
                    }
                  }}
                >
                  {msg.content || (msg.isStreaming ? '...' : '')}
                </ReactMarkdown>
              </div>
              {msg.groundingUrls && msg.groundingUrls.length > 0 && (
                <div className="mt-4 pt-3 border-t border-[#333] space-y-2">
                  <p className="text-[9px] font-bold text-[#858585] uppercase tracking-tighter flex items-center gap-1">
                    <Globe size={10} /> Knowledge Sources
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {msg.groundingUrls.map((url, idx) => (
                      <a 
                        key={idx} 
                        href={url.uri} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-[10px] bg-[#333] hover:bg-[#444] text-blue-400 px-2 py-0.5 rounded transition-all border border-transparent hover:border-blue-500/30 truncate max-w-[150px]"
                      >
                        {url.title}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-[#1e1e1e] border-t border-[#333] shadow-2xl">
        <div className="flex gap-1 mb-3 bg-[#252526] p-1 rounded-lg border border-[#333]">
          <button onClick={() => setMode('normal')} className={`flex-1 py-1.5 text-[9px] font-bold rounded-md transition-all flex items-center justify-center gap-1.5 ${mode === 'normal' ? 'bg-[#37373d] text-white border border-[#444]' : 'text-[#858585] hover:text-white'}`}>
            <Sparkles size={10} /> PRO
          </button>
          <button onClick={() => setMode('search')} className={`flex-1 py-1.5 text-[9px] font-bold rounded-md transition-all flex items-center justify-center gap-1.5 ${mode === 'search' ? 'bg-[#37373d] text-white border border-[#444]' : 'text-[#858585] hover:text-white'}`}>
            <Globe size={10} /> SEARCH
          </button>
          <button onClick={() => setMode('fast')} className={`flex-1 py-1.5 text-[9px] font-bold rounded-md transition-all flex items-center justify-center gap-1.5 ${mode === 'fast' ? 'bg-[#37373d] text-white border border-[#444]' : 'text-[#858585] hover:text-white'}`}>
            <Zap size={10} /> LITE
          </button>
        </div>

        {attachedMedia && (
          <div className="mb-2 p-2 bg-[#2d2d30] border border-[#3c3c3c] rounded-md flex items-center justify-between">
            <div className="flex items-center gap-2 truncate">
              {attachedMedia.mimeType.startsWith('image/') ? <FileImage size={14} className="text-blue-400" /> : <FileVideo size={14} className="text-purple-400" />}
              <span className="text-[10px] text-[#cccccc] truncate">{attachedMedia.name}</span>
            </div>
            <button onClick={() => setAttachedMedia(null)} className="text-[#858585] hover:text-red-400">
              <X size={14} />
            </button>
          </div>
        )}

        <div className="relative group">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
            placeholder={`Instruct ${persona.toUpperCase()} Agent...`}
            className="w-full bg-[#2d2d30] text-white rounded-xl p-4 pr-12 pb-10 text-sm outline-none focus:ring-1 focus:ring-[#007acc] resize-none min-h-[100px] shadow-inner border border-[#333] transition-all group-focus-within:border-[#444]"
          />
          <div className="absolute left-3 bottom-3 flex items-center gap-2">
             <button 
              onClick={() => fileInputRef.current?.click()}
              className="p-1.5 text-[#858585] hover:text-white transition-colors"
              title="Attach Image/Video for Analysis (Gemini 3 Pro)"
            >
              <Paperclip size={16} />
            </button>
            <button 
              onClick={isRecording ? stopVoiceInput : startVoiceInput}
              className={`p-1.5 transition-colors ${isRecording ? 'text-red-500 animate-pulse' : 'text-[#858585] hover:text-white'}`}
              title="Voice Input (Gemini 3 Flash Transcription)"
            >
              {isRecording ? <MicOff size={16} /> : <Mic size={16} />}
            </button>
          </div>
          <button 
            onClick={handleSend} 
            disabled={loading || (!input.trim() && !attachedMedia)} 
            className="absolute right-3 bottom-3 p-2 bg-[#007acc] text-white rounded-lg hover:bg-blue-500 disabled:opacity-20 disabled:grayscale transition-all shadow-lg"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*,video/*" 
            onChange={handleFileAttach}
          />
        </div>
      </div>
    </div>
  );
};

export default ChatPanel;
