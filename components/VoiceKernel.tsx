import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Radio, Mic, MicOff, Loader2, Volume2, X, Activity, BrainCircuit, Waves, MessageSquare, Zap, Layers, Code, Speaker, Video, Monitor, Cast, Eye, EyeOff, Settings, Play, VideoOff, MonitorOff, User, Sparkles, Scan, Aperture, Maximize, Minimize, Crosshair, Terminal } from 'lucide-react';
import { geminiService, encode, decode, decodeAudioData, VOICES } from '../services/geminiService';
import { loggerService } from '../services/loggerService';
import { ChatPersona } from '../types';

const PERSONAS: ChatPersona[] = ['engineer', 'architect', 'hacker', 'root', 'designer', 'tester', 'devops', 'product', 'cfo', 'legal', 'sales', 'hr', 'secretary', 'app_dev'];

const VoiceKernel: React.FC<{ persona: ChatPersona }> = ({ persona }) => {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [transcription, setTranscription] = useState<{ text: string; isUser: boolean; persona?: string }[]>([]);
  const [waveform, setWaveform] = useState<number[]>(new Array(40).fill(2));
  
  // Multimodal Lens States
  const [lensSource, setLensSource] = useState<'camera' | 'screen' | null>(null);
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const [isLensFullscreen, setIsLensFullscreen] = useState(false);

  // Voice & Persona Config State
  const [showConfig, setShowConfig] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<string>('Zephyr');
  const [currentPersona, setCurrentPersona] = useState<ChatPersona>(persona);
  const [isPlayingTest, setIsPlayingTest] = useState(false);

  // Refs
  const sessionRef = useRef<any>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setCurrentPersona(persona);
  }, [persona]);

  // Audio Input Processing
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

  // Video / Screen Streaming Logic
  const stopVideoStream = () => {
    if (videoStream) {
      videoStream.getTracks().forEach(track => track.stop());
      setVideoStream(null);
    }
    setLensSource(null);
  };

  const startLens = async (source: 'camera' | 'screen') => {
    stopVideoStream();
    try {
      let stream;
      if (source === 'camera') {
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720, facingMode: 'environment' } });
      } else {
        stream = await navigator.mediaDevices.getDisplayMedia({ video: { width: 1920, height: 1080 } });
      }
      setVideoStream(stream);
      setLensSource(source);
    } catch (e) {
      console.error(e);
      loggerService.error('Lens', `${source === 'camera' ? 'Camera' : 'Screen'} Access Denied`);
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
      }, 500);
    }
    return () => clearInterval(interval);
  }, [isActive, videoStream]);


  // Session Management
  const startSession = async () => {
    setIsConnecting(true);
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
      await geminiService.textToSpeech("Neural audio synthesis confirmed. Systems nominal.", currentPersona, selectedVoice);
    } finally {
      setIsPlayingTest(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#1e1e1e] p-4 text-gray-800 dark:text-white font-mono overflow-y-auto custom-scrollbar relative">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 shrink-0 z-30">
        <h2 className="text-xs font-bold tracking-[0.2em] uppercase flex items-center gap-2 text-gray-600 dark:text-[#cccccc]">
          <Waves className={`text-blue-400 ${isActive ? 'animate-pulse' : ''}`} size={16} />
          Voice & Vision Kernel
        </h2>
        <div className="flex gap-2">
            <button 
                onClick={() => setShowConfig(!showConfig)}
                className={`p-1.5 rounded-full border transition-all ${showConfig ? 'bg-black/10 dark:bg-white/10 border-black/30 dark:border-white/30 text-gray-800 dark:text-white' : 'border-transparent text-gray-400 dark:text-[#555] hover:text-gray-800 dark:hover:text-white'}`}
                title="Config"
            >
                <Settings size={14} />
            </button>
            {isActive && (
            <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full animate-in fade-in">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                <span className="text-[9px] text-emerald-400 font-bold uppercase">Live</span>
            </div>
            )}
        </div>
      </div>

      {/* Config Panel */}
      {showConfig && (
        <div className="mb-4 p-4 bg-white dark:bg-[#252526] rounded-xl border border-gray-200 dark:border-[#333] animate-in slide-in-from-top-2 space-y-4 z-30 relative">
            <div>
                <h3 className="text-[9px] font-bold uppercase text-gray-500 dark:text-[#858585] mb-2 flex items-center gap-2">
                    <User size={10} /> Neural Persona
                </h3>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {PERSONAS.map(p => (
                        <button
                            key={p}
                            onClick={() => setCurrentPersona(p)}
                            disabled={isActive}
                            className={`px-2 py-1.5 rounded text-[9px] font-bold border uppercase transition-all truncate ${currentPersona === p ? 'bg-emerald-600 border-emerald-500 text-white shadow-lg' : 'bg-gray-100 dark:bg-[#1e1e1e] border-gray-200 dark:border-[#333] text-gray-500 dark:text-[#858585] hover:border-gray-400 dark:hover:border-[#555] hover:text-gray-800 dark:hover:text-[#ccc]'} disabled:opacity-50`}
                        >
                            {p}
                        </button>
                    ))}
                </div>
            </div>
            <div className="h-px bg-gray-200 dark:bg-[#333]" />
            <div>
                <h3 className="text-[9px] font-bold uppercase text-gray-500 dark:text-[#858585] mb-2 flex items-center gap-2">
                    <Speaker size={10} /> Voice Model
                </h3>
                <div className="flex flex-wrap gap-2 mb-3">
                    {VOICES.map(voice => (
                        <button
                            key={voice}
                            onClick={() => setSelectedVoice(voice)}
                            className={`px-2 py-1.5 rounded text-[9px] font-bold border transition-all ${selectedVoice === voice ? 'bg-blue-600 border-blue-500 text-white shadow-lg' : 'bg-gray-100 dark:bg-[#1e1e1e] border-gray-200 dark:border-[#333] text-gray-500 dark:text-[#858585] hover:border-gray-400 dark:hover:border-[#555] hover:text-gray-800 dark:hover:text-[#ccc]'}`}
                        >
                            {voice}
                        </button>
                    ))}
                </div>
                <button 
                    onClick={testVoice}
                    disabled={isPlayingTest}
                    className="w-full py-2 bg-gray-200 dark:bg-[#333] hover:bg-gray-300 dark:hover:bg-[#444] rounded text-[10px] font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                    {isPlayingTest ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
                    TEST AUDIO SYNTHESIS
                </button>
            </div>
        </div>
      )}

      {/* Main Stage */}
      <div className={`flex-grow flex flex-col relative rounded-2xl border shadow-2xl overflow-hidden transition-all duration-500 ${lensSource ? 'bg-black border-gray-200 dark:border-[#333]' : 'bg-black/5 dark:bg-black/20 border-white/5 items-center justify-center p-8'}`}>
        
        <canvas ref={canvasRef} className="hidden" />

        {/* --- LENS MODE (VIDEO) --- */}
        {lensSource && isActive && (
             <div className="absolute inset-0 z-0 flex items-center justify-center bg-black">
                 <video 
                    ref={videoRef} 
                    autoPlay 
                    muted 
                    playsInline 
                    className={`w-full h-full object-contain transition-opacity duration-1000 ${isActive ? 'opacity-100' : 'opacity-0'}`}
                 />
                 
                 {/* LENS HUD OVERLAY */}
                 <div className="absolute inset-0 z-10 pointer-events-none p-4 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                        <div className="flex items-center gap-2 bg-black/50 backdrop-blur-md px-3 py-1 rounded-full border border-emerald-500/30">
                            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">
                                {lensSource === 'camera' ? 'Camera Feed' : 'Screen Link'}
                            </span>
                        </div>
                        <div className="flex flex-col items-end text-[9px] font-mono text-emerald-500/70">
                            <span>NEURAL_NET: ACTIVE</span>
                            <span>LATENCY: 42ms</span>
                        </div>
                    </div>
                    
                    {/* Reticle */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 border border-white/10 rounded-full flex items-center justify-center opacity-50">
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1 h-2 bg-emerald-500/50" />
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-2 bg-emerald-500/50" />
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-2 h-1 bg-emerald-500/50" />
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-1 bg-emerald-500/50" />
                        <Crosshair size={24} className="text-emerald-500/50" />
                    </div>

                    {/* Bottom HUD - Transcription */}
                    <div className="w-full max-w-lg mx-auto bg-black/60 backdrop-blur-md border border-white/10 rounded-xl p-3 mb-12 animate-in slide-in-from-bottom-4">
                        {transcription.length > 0 ? (
                            <div className="text-[11px] font-medium text-white text-center">
                                {transcription[transcription.length - 1].isUser ? (
                                    <span className="text-blue-300">"{transcription[transcription.length - 1].text}"</span>
                                ) : (
                                    <span className="text-emerald-300">{transcription[transcription.length - 1].text}</span>
                                )}
                            </div>
                        ) : (
                            <div className="text-[10px] text-emerald-500/50 text-center uppercase tracking-widest flex items-center justify-center gap-2">
                                <Scan size={12} className="animate-spin-slow" /> Awaiting Visual Analysis...
                            </div>
                        )}
                    </div>
                 </div>
             </div>
        )}

        {/* --- IDLE / CONNECTING STATE --- */}
        {!isActive ? (
          <div className="text-center group z-10 animate-in zoom-in-95 duration-500">
            <div 
                className="w-24 h-24 rounded-full bg-gray-200 dark:bg-[#2d2d30] border border-gray-300 dark:border-white/5 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform cursor-pointer shadow-[0_0_50px_rgba(0,0,0,0.1)] dark:shadow-[0_0_50px_rgba(0,0,0,0.5)] relative overflow-hidden" 
                onClick={startSession}
            >
               <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/10 to-emerald-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
               <div className="absolute inset-0 border-2 border-transparent group-hover:border-blue-500/20 rounded-full transition-colors" />
               {isConnecting ? <Loader2 size={40} className="animate-spin text-blue-500 dark:text-blue-400" /> : <Mic size={40} className="text-gray-500 dark:text-[#858585] group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors" />}
            </div>
            <div className="flex flex-col gap-2">
                <p className="text-[10px] text-gray-500 dark:text-[#858585] uppercase tracking-widest">
                   {isConnecting ? 'Establishing Neural Link...' : 'Tap to Initialize Kernel'}
                </p>
                <div className="flex items-center justify-center gap-3 opacity-50">
                    <div className="flex items-center gap-1 text-[9px] text-gray-500 dark:text-[#555] font-bold"><User size={10} /> {currentPersona.toUpperCase()}</div>
                    <div className="w-px h-3 bg-gray-300 dark:bg-[#333]" />
                    <div className="flex items-center gap-1 text-[9px] text-gray-500 dark:text-[#555] font-bold"><Speaker size={10} /> {selectedVoice.toUpperCase()}</div>
                </div>
            </div>
          </div>
        ) : (
            // --- ACTIVE STATE CONTROLS (Floating) ---
            <div className={`absolute bottom-6 left-0 right-0 z-40 flex items-center justify-center gap-4 ${lensSource ? '' : 'flex-col bottom-auto top-1/2 -translate-y-1/2'}`}>
                
                {/* Waveform Visualization (Only if no Lens or lens is background) */}
                {!lensSource && (
                    <div className="flex items-center gap-1 h-32 mb-8">
                        {waveform.map((h, i) => (
                            <div key={i} className={`w-2 rounded-full transition-all duration-75 ${i % 2 === 0 ? 'bg-blue-500' : 'bg-emerald-500'}`} style={{ height: `${h * 4}%`, opacity: Math.max(0.3, h / 20) }} />
                        ))}
                    </div>
                )}
                
                {/* Control Bar */}
                <div className="flex items-center gap-3 bg-white/80 dark:bg-black/80 backdrop-blur-md p-2 rounded-2xl border border-gray-200 dark:border-white/10 shadow-2xl">
                     <button 
                        onClick={() => lensSource === 'camera' ? stopVideoStream() : startLens('camera')} 
                        className={`p-3 rounded-xl transition-all flex flex-col items-center gap-1 ${lensSource === 'camera' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20' : 'hover:bg-black/10 dark:hover:bg-white/10 text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white'}`}
                        title="Camera Lens"
                     >
                        {lensSource === 'camera' ? <Video size={20} /> : <Aperture size={20} />}
                        <span className="text-[8px] font-bold uppercase hidden sm:block">Camera</span>
                     </button>
                     
                     <button 
                        onClick={() => lensSource === 'screen' ? stopVideoStream() : startLens('screen')} 
                        className={`p-3 rounded-xl transition-all flex flex-col items-center gap-1 ${lensSource === 'screen' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'hover:bg-black/10 dark:hover:bg-white/10 text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white'}`}
                        title="Screen Analyzer"
                     >
                        {lensSource === 'screen' ? <Monitor size={20} /> : <Cast size={20} />}
                        <span className="text-[8px] font-bold uppercase hidden sm:block">Screen</span>
                     </button>
                     
                     <div className="w-px h-8 bg-gray-200 dark:bg-white/10 mx-1" />
                     
                     <button 
                        onClick={stopSession} 
                        className="p-3 rounded-xl bg-red-500/10 hover:bg-red-600 text-red-500 hover:text-white transition-all flex flex-col items-center gap-1"
                        title="Disconnect"
                     >
                        <MicOff size={20} />
                        <span className="text-[8px] font-bold uppercase hidden sm:block">End</span>
                     </button>
                </div>

                {!lensSource && transcription.length > 0 && (
                     <div className="absolute top-full mt-8 w-full max-w-md px-4">
                        <div className={`p-4 rounded-xl border ${transcription[transcription.length-1].isUser ? 'bg-blue-100 dark:bg-blue-900/20 border-blue-200 dark:border-blue-500/30 text-blue-800 dark:text-blue-100' : 'bg-gray-200 dark:bg-[#252526] border-emerald-200 dark:border-emerald-500/20 text-emerald-800 dark:text-emerald-100'} text-xs leading-relaxed shadow-xl text-center`}>
                           {transcription[transcription.length-1].text}
                        </div>
                     </div>
                )}
            </div>
        )}
      </div>

      {/* Feature Footer */}
      {!isActive && (
        <div className="grid grid-cols-2 gap-2 shrink-0 z-10 opacity-60">
             <div className="bg-white dark:bg-[#252526] p-2 rounded border border-gray-200 dark:border-white/5 flex items-center gap-2">
                 <Aperture size={12} className="text-emerald-400" />
                 <span className="text-[9px] text-gray-700 dark:text-[#ccc]">Live Camera Analyzer</span>
             </div>
             <div className="bg-white dark:bg-[#252526] p-2 rounded border border-gray-200 dark:border-white/5 flex items-center gap-2">
                 <Cast size={12} className="text-blue-400" />
                 <span className="text-[9px] text-gray-700 dark:text-[#ccc]">Screen Context Reader</span>
             </div>
        </div>
      )}
    </div>
  );
};

export default VoiceKernel;