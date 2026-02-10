
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Radio, Mic, MicOff, Loader2, Volume2, X, Activity, BrainCircuit, Waves } from 'lucide-react';
import { geminiService, encode, decode, decodeAudioData } from '../services/geminiService';
import { loggerService } from '../services/loggerService';
import { ChatPersona } from '../types';

const VoiceKernel: React.FC<{ persona: ChatPersona }> = ({ persona }) => {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [transcription, setTranscription] = useState<{ text: string; isUser: boolean }[]>([]);
  const [waveform, setWaveform] = useState<number[]>(new Array(50).fill(2));
  
  const sessionRef = useRef<any>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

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
      setWaveform(prev => [...prev.slice(1), Math.min(20, sum * 10) + 2]);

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

  const startSession = async () => {
    setIsConnecting(true);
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
          setTranscription(prev => [...prev.slice(-10), { text, isUser }]);
        },
        onTurnComplete: () => {}
      }, persona);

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
  };

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] p-6 text-white font-mono overflow-hidden">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-xs font-bold tracking-[0.3em] uppercase flex items-center gap-3">
          <Waves className={`text-blue-400 ${isActive ? 'animate-pulse' : ''}`} size={18} />
          Neural Voice Kernel
        </h2>
        {isActive && (
          <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-[9px] text-emerald-400 font-bold uppercase">Live Link Active</span>
          </div>
        )}
      </div>

      <div className="flex-grow flex flex-col items-center justify-center relative bg-black/20 rounded-2xl border border-white/5 shadow-inner p-8">
        {!isActive ? (
          <div className="text-center group">
            <div className="w-24 h-24 rounded-full bg-[#2d2d30] border border-white/5 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform cursor-pointer" onClick={startSession}>
              {isConnecting ? <Loader2 size={40} className="animate-spin text-blue-400" /> : <Mic size={40} className="text-[#858585] group-hover:text-blue-400 transition-colors" />}
            </div>
            <p className="text-[10px] text-[#858585] uppercase tracking-widest leading-loose">
              {isConnecting ? 'Establishing Neural Link...' : 'Tap to initialize real-time interaction'}
            </p>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center">
            <div className="flex items-end gap-1 h-24 mb-12">
              {waveform.map((h, i) => (
                <div key={i} className="w-1.5 bg-blue-500/60 rounded-full transition-all duration-75" style={{ height: `${h * 5}%` }} />
              ))}
            </div>
            
            <div className="w-full space-y-3 max-h-48 overflow-y-auto custom-scrollbar px-4 opacity-80">
              {transcription.map((t, i) => (
                <div key={i} className={`text-[11px] leading-relaxed ${t.isUser ? 'text-blue-300 italic' : 'text-emerald-300'}`}>
                  <span className="opacity-40 mr-2">[{t.isUser ? 'USER' : 'AI'}]</span>
                  {t.text}
                </div>
              ))}
            </div>

            <button onClick={stopSession} className="mt-8 px-8 py-3 bg-red-600/20 border border-red-500/30 rounded-full text-[10px] font-bold text-red-400 hover:bg-red-600/30 transition-all flex items-center gap-2">
              <MicOff size={14} /> DISCONNECT KERNEL
            </button>
          </div>
        )}
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4">
        <div className="p-4 bg-[#252526] rounded-xl border border-white/5">
          <div className="flex items-center gap-2 mb-2 text-blue-400">
            <BrainCircuit size={14} />
            <span className="text-[10px] font-bold uppercase">Synapse Mode</span>
          </div>
          <p className="text-[10px] text-[#858585] leading-relaxed italic">
            Active file context is being streamed to the neural layer every 5 seconds.
          </p>
        </div>
        <div className="p-4 bg-[#252526] rounded-xl border border-white/5">
          <div className="flex items-center gap-2 mb-2 text-purple-400">
            <Activity size={14} />
            <span className="text-[10px] font-bold uppercase">Latency Opt</span>
          </div>
          <p className="text-[10px] text-[#858585] leading-relaxed italic">
            Using native PCM 16kHz uplink for sub-200ms cognitive response.
          </p>
        </div>
      </div>
    </div>
  );
};

export default VoiceKernel;
