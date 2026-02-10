
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Radio, Mic, MicOff, Loader2, Volume2, X, Activity, BrainCircuit, Waves, MessageSquare, Zap, Layers, Code, Speaker, Video, Monitor, Cast, Eye, EyeOff, Settings, Play, VideoOff, MonitorOff, User, Sparkles } from 'lucide-react';
import { geminiService, encode, decode, decodeAudioData, VOICES } from '../services/geminiService';
import { loggerService } from '../services/loggerService';
import { ChatPersona } from '../types';

const PERSONAS: ChatPersona[] = ['engineer', 'architect', 'hacker', 'root', 'designer', 'tester', 'devops', 'product', 'ato', 'secretary', 'app_dev'];

const VoiceKernel: React.FC<{ persona: ChatPersona }> = ({ persona }) => {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  // Transcription now stores persona for attribution
  const [transcription, setTranscription] = useState<{ text: string; isUser: boolean; persona?: string }[]>([]);
  const [waveform, setWaveform] = useState<number[]>(new Array(40).fill(2));
  
  // Multimodal States
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isScreenOn, setIsScreenOn] = useState(false);
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);

  // Voice & Persona Config State
  const [showConfig, setShowConfig] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<string>('Zephyr');
  const [currentPersona, setCurrentPersona] = useState<ChatPersona>(persona);
  const [isPlayingTest, setIsPlayingTest] = useState(false);

  // Sync prop persona to local state if it changes externally
  useEffect(() => {
    setCurrentPersona(persona);
  }, [persona]);

  // Refs
  const sessionRef = useRef<any>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // -------------------------------------------------------------------------
  // AUDIO INPUT LOGIC
  // -------------------------------------------------------------------------
  const processInputAudio = useCallback(async (stream: MediaStream) => {
    if (!sessionRef.current) return;
    const inputCtx = new AudioContext({ sampleRate: 16000 });
    const source = inputCtx.createMediaStreamSource(stream);
    const processor = inputCtx.createScriptProcessor(4096, 1, 1);
    
    processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      const l = inputData.length;
      const int16 = new Int16Array(l);
      let sum = 0;
      for (let i = 0; i < l; i++) {
        int16[i] = inputData[i] * 32768;
        sum += Math.abs(inputData[i]);
      }
      
      // Update visual waveform
      setWaveform(prev => [...prev.slice(1), Math.min(24, sum * 15) + 3]);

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

  // -------------------------------------------------------------------------
  // VIDEO / SCREEN INPUT LOGIC
  // -------------------------------------------------------------------------
  const stopVideoStream = () => {
    if (videoStream) {
      videoStream.getTracks().forEach(track => track.stop());
      setVideoStream(null);
    }
    setIsCameraOn(false);
    setIsScreenOn(false);
  };

  const startCamera = async () => {
    stopVideoStream();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      setVideoStream(stream);
      setIsCameraOn(true);
    } catch (e) {
      console.error(e);
      loggerService.error('Multimodal', 'Camera Access Denied');
    }
  };

  const startScreen = async () => {
    stopVideoStream();
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: { width: 1280, height: 720 } });
      setVideoStream(stream);
      setIsScreenOn(true);
    } catch (e) {
      console.error(e);
      loggerService.error('Multimodal', 'Screen Share Failed');
    }
  };

  useEffect(() => {
    if (videoRef.current && videoStream) {
      videoRef.current.srcObject = videoStream;
    }
  }, [videoStream]);

  // Frame Capture Loop
  useEffect(() => {
    let interval: number;
    if (isActive && videoStream && sessionRef.current) {
      interval = window.setInterval(() => {
        if (!canvasRef.current || !videoRef.current) return;
        const ctx = canvasRef.current.getContext('2d');
        if (!ctx) return;

        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        ctx.drawImage(videoRef.current, 0, 0);
        
        const base64 = canvasRef.current.toDataURL('image/jpeg', 0.5).split(',')[1];
        
        sessionRef.current.sendRealtimeInput({
            media: {
                mimeType: 'image/jpeg',
                data: base64
            }
        });
      }, 500); // 2 FPS is typically sufficient for LLM vision context
    }
    return () => clearInterval(interval);
  }, [isActive, videoStream]);


  // -------------------------------------------------------------------------
  // SESSION LOGIC
  // -------------------------------------------------------------------------
  const startSession = async () => {
    setIsConnecting(true);
    // Capture the persona active at the start of the session
    const sessionPersona = currentPersona;
    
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
          sourcesRef.current.forEach(s => s.stop());
          sourcesRef.current.clear();
          nextStartTimeRef.current = 0;
        },
        onTranscription: (text, isUser) => {
          setTranscription(prev => [...prev.slice(-10), { text, isUser, persona: isUser ? undefined : sessionPersona }]);
        },
        onTurnComplete: () => {},
        onClose: () => {
          // Handle remote close
          setIsActive(false);
          setTranscription([]);
          stopVideoStream();
        },
        onError: () => setIsActive(false)
      }, sessionPersona, selectedVoice);

      sessionRef.current = await sessionPromise;
      await processInputAudio(stream);
      setIsActive(true);
    } catch (err) {
      loggerService.error('VoiceKernel', 'Link Initialization Failed.');
    } finally {
      setIsConnecting(false);
    }
  };

  const stopSession = () => {
    if (sessionRef.current) sessionRef.current.close();
    setIsActive(false);
    setTranscription([]);
    stopVideoStream();
    
    if (audioCtxRef.current) {
        audioCtxRef.current.close();
        audioCtxRef.current = null;
    }
  };

  const testVoice = async () => {
    if (isPlayingTest) return;
    setIsPlayingTest(true);
    try {
      await geminiService.textToSpeech("This is a sample of the neural voice synthesis.", currentPersona, selectedVoice);
    } finally {
      setIsPlayingTest(false);
    }
  };

  const features = [
    { icon: <MessageSquare size={16} className="text-blue-400" />, title: "Natural Conversation", desc: "Free-flowing, back-and-forth, human-like voice interactions." },
    { icon: <Zap size={16} className="text-yellow-400" />, title: "Interruption/Barge-in", desc: "Users can speak over the AI to change the topic or add details." },
    { icon: <Layers size={16} className="text-emerald-400" />, title: "Multimodal Capabilities", desc: "The 'Live' experience can incorporate screen sharing or camera usage." },
    { icon: <Code size={16} className="text-purple-400" />, title: "Developer API", desc: "Supported by Gemini Live API using the Gemini 2.5 Flash Native Audio model." },
    { icon: <Activity size={16} className="text-red-400" />, title: "Gemini Live API", desc: "Low-latency, real-time voice/video using WebSocket connections." },
    { icon: <Speaker size={16} className="text-pink-400" />, title: "Gemini-TTS", desc: "Separate capability for generating and customizing AI voice output." }
  ];

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] p-6 text-white font-mono overflow-y-auto custom-scrollbar relative">
      <div className="flex items-center justify-between mb-6 shrink-0 z-10">
        <h2 className="text-xs font-bold tracking-[0.3em] uppercase flex items-center gap-3">
          <Waves className={`text-blue-400 ${isActive ? 'animate-pulse' : ''}`} size={18} />
          Neural Voice Kernel
        </h2>
        <div className="flex gap-2">
            <button 
                onClick={() => setShowConfig(!showConfig)}
                className={`p-1.5 rounded-full border transition-all ${showConfig ? 'bg-white/10 border-white/30 text-white' : 'border-transparent text-[#555] hover:text-white'}`}
                title="Voice & Persona Configuration"
            >
                <Settings size={14} />
            </button>
            {isActive && (
            <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                <span className="text-[9px] text-emerald-400 font-bold uppercase">Live</span>
            </div>
            )}
        </div>
      </div>

      {showConfig && (
        <div className="mb-6 p-4 bg-[#252526] rounded-xl border border-[#333] animate-in slide-in-from-top-2 space-y-4">
            <div>
                <h3 className="text-[10px] font-bold uppercase text-[#858585] mb-2 flex items-center gap-2">
                    <User size={12} /> Target Persona
                </h3>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {PERSONAS.map(p => (
                        <button
                            key={p}
                            onClick={() => setCurrentPersona(p)}
                            disabled={isActive}
                            className={`px-2 py-1.5 rounded text-[9px] font-bold border uppercase transition-all truncate ${currentPersona === p ? 'bg-emerald-600 border-emerald-500 text-white shadow-lg' : 'bg-[#1e1e1e] border-[#333] text-[#858585] hover:border-[#555] hover:text-[#ccc]'} disabled:opacity-50`}
                        >
                            {p}
                        </button>
                    ))}
                </div>
            </div>

            <div className="h-px bg-[#333]" />

            <div>
                <h3 className="text-[10px] font-bold uppercase text-[#858585] mb-2 flex items-center gap-2">
                    <Speaker size={12} /> Vocal Tone
                </h3>
                <div className="flex flex-wrap gap-2 mb-3">
                    {VOICES.map(voice => (
                        <button
                            key={voice}
                            onClick={() => setSelectedVoice(voice)}
                            className={`px-3 py-1.5 rounded text-[10px] font-bold border transition-all ${selectedVoice === voice ? 'bg-blue-600 border-blue-500 text-white shadow-lg' : 'bg-[#1e1e1e] border-[#333] text-[#858585] hover:border-[#555] hover:text-[#ccc]'}`}
                        >
                            {voice}
                        </button>
                    ))}
                </div>
                <button 
                    onClick={testVoice}
                    disabled={isPlayingTest}
                    className="w-full py-2 bg-[#333] hover:bg-[#444] rounded text-[10px] font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                    {isPlayingTest ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
                    TEST NEURAL SYNTHESIS
                </button>
            </div>
        </div>
      )}

      <div className="flex-grow flex flex-col items-center justify-center relative bg-black/20 rounded-2xl border border-white/5 shadow-inner p-8 mb-8 min-h-[400px] overflow-hidden">
        
        {/* Hidden Canvas for Frame Processing */}
        <canvas ref={canvasRef} className="hidden" />

        {/* Video Preview Layer */}
        {(isCameraOn || isScreenOn) && isActive && (
             <div className="absolute inset-0 z-0">
                 <video 
                    ref={videoRef} 
                    autoPlay 
                    muted 
                    playsInline 
                    className="w-full h-full object-cover opacity-30"
                 />
                 <div className="absolute top-4 left-4 flex items-center gap-2 px-2 py-1 bg-black/50 rounded backdrop-blur-sm">
                    {isCameraOn ? <Video size={10} className="text-emerald-400" /> : <Monitor size={10} className="text-blue-400" />}
                    <span className="text-[9px] font-bold text-white uppercase tracking-wider">Vision Stream Active</span>
                 </div>
             </div>
        )}

        {!isActive ? (
          <div className="text-center group z-10">
            <div className="w-24 h-24 rounded-full bg-[#2d2d30] border border-white/5 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform cursor-pointer shadow-[0_0_30px_rgba(0,0,0,0.5)] relative overflow-hidden" onClick={startSession}>
               <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/10 to-emerald-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              {isConnecting ? <Loader2 size={40} className="animate-spin text-blue-400" /> : <Mic size={40} className="text-[#858585] group-hover:text-blue-400 transition-colors" />}
            </div>
            <div className="flex flex-col gap-1">
                <p className="text-[10px] text-[#858585] uppercase tracking-widest leading-loose">
                {isConnecting ? 'Establishing Neural Link...' : 'Tap to initialize real-time interaction'}
                </p>
                <div className="text-[9px] text-[#555] font-bold flex items-center justify-center gap-1">
                    <User size={10} /> {currentPersona.toUpperCase()} <span className="opacity-30">|</span> <Speaker size={10} /> {selectedVoice.toUpperCase()}
                </div>
            </div>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center h-full z-10 relative">
             {/* Multimodal Controls Toolbar */}
            <div className="flex gap-2 mb-6 bg-black/40 p-1.5 rounded-lg border border-white/10 backdrop-blur-sm animate-in slide-in-from-top-4">
              <button 
                onClick={isCameraOn ? stopVideoStream : startCamera} 
                className={`p-2.5 rounded-md transition-all flex items-center gap-2 ${isCameraOn ? 'bg-emerald-600/30 text-emerald-400' : 'hover:bg-white/10 text-[#858585] hover:text-white'}`}
                title={isCameraOn ? "Stop Camera" : "Start Camera"}
              >
                {isCameraOn ? <Video size={14} /> : <VideoOff size={14} />}
              </button>
              <button 
                onClick={isScreenOn ? stopVideoStream : startScreen} 
                className={`p-2.5 rounded-md transition-all flex items-center gap-2 ${isScreenOn ? 'bg-blue-600/30 text-blue-400' : 'hover:bg-white/10 text-[#858585] hover:text-white'}`}
                title={isScreenOn ? "Stop Screen Share" : "Share Screen"}
              >
                 {isScreenOn ? <Monitor size={14} /> : <MonitorOff size={14} />}
              </button>
              <div className="w-px bg-white/10 mx-1" />
              <button onClick={stopSession} className="p-2.5 rounded-md hover:bg-red-500/20 text-red-400 transition-colors" title="Disconnect">
                <MicOff size={14} />
              </button>
            </div>

            <div className="flex items-center gap-1 h-32 mb-8 w-full justify-center">
              {waveform.map((h, i) => (
                <div key={i} className={`w-1.5 rounded-full transition-all duration-75 ${i % 2 === 0 ? 'bg-blue-500' : 'bg-purple-500'}`} style={{ height: `${h * 4}%`, opacity: Math.max(0.2, h / 20) }} />
              ))}
            </div>
            
            <div className="w-full space-y-3 flex-grow overflow-y-auto custom-scrollbar px-4 mb-4 bg-black/40 backdrop-blur-sm rounded-lg p-4 border border-white/5 shadow-2xl">
              {transcription.length === 0 && (
                 <div className="text-center text-[#555] text-[10px] italic mt-10 flex flex-col items-center gap-2">
                    <Loader2 size={16} className="animate-spin opacity-50" />
                    Listening for input...
                 </div>
              )}
              {transcription.map((t, i) => (
                <div key={i} className={`flex flex-col ${t.isUser ? 'items-end' : 'items-start'} animate-in slide-in-from-bottom-2`}>
                   {!t.isUser && (
                       <span className="text-[9px] font-bold text-emerald-500 mb-1 ml-1 uppercase flex items-center gap-1">
                           <Sparkles size={8} /> {t.persona}
                       </span>
                   )}
                   <div className={`text-[11px] leading-relaxed max-w-[85%] p-3 rounded-xl shadow-sm ${t.isUser ? 'bg-blue-600/20 text-blue-100 rounded-tr-none border border-blue-500/30' : 'bg-[#252526] text-emerald-100 rounded-tl-none border border-emerald-500/20'}`}>
                      {t.text}
                   </div>
                </div>
              ))}
            </div>

            <div className="text-[9px] text-[#555] uppercase tracking-widest flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Session Active • Gemini 2.5 Flash Native
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 shrink-0 z-10">
        {features.map((feat, i) => (
          <div key={i} className="bg-[#252526] p-3 rounded-lg border border-white/5 hover:border-white/10 transition-colors group">
            <div className="flex items-center gap-2 mb-1.5">
              <div className="p-1.5 rounded bg-black/30 group-hover:scale-110 transition-transform">
                {feat.icon}
              </div>
              <span className="text-[10px] font-bold uppercase text-[#e1e1e1]">{feat.title}</span>
            </div>
            <p className="text-[9px] text-[#858585] leading-relaxed">
              {feat.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default VoiceKernel;
