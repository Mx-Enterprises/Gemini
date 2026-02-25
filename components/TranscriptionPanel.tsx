
import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Loader2, Copy, Download, Trash2, Check, Sparkles, Brain } from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { loggerService } from '../services/loggerService';

const TranscriptionPanel: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [copied, setCopied] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isRecording) {
      timerRef.current = window.setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingTime(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await processAudio(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      loggerService.info('Audio', 'Microphone session started.');
    } catch (err) {
      loggerService.error('Audio', 'Microphone access denied or error occurred.');
      console.error("Microphone error", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processAudio = async (blob: Blob) => {
    setIsProcessing(true);
    loggerService.info('NeuralLink', 'Sending audio to gemini-3-flash-preview for transcription...');
    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        const result = await geminiService.transcribeAudio(base64Audio, blob.type);
        if (result) {
          setTranscription(prev => prev ? prev + '\n' + result : result);
          loggerService.info('NeuralLink', 'Transcription successfully received.');
        }
      };
    } catch (err) {
      loggerService.error('NeuralLink', 'Transcription process failed.');
      console.error("Transcription failed", err);
    } finally {
      setIsProcessing(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(transcription);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadTranscription = () => {
    const blob = new Blob([transcription], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcription-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#252526] p-4 text-gray-800 dark:text-[#cccccc]">
      <h2 className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-[#969696] mb-6 flex items-center gap-2">
        <Mic size={14} className="text-blue-400" /> NEURAL TRANSCRIBER
      </h2>

      <div className="flex flex-col items-center justify-center p-8 bg-white dark:bg-[#1e1e1e] rounded-lg border border-gray-200 dark:border-[#333] mb-6 shadow-inner text-center">
        <div className="relative mb-6">
          {isRecording && (
            <div className="absolute inset-0 bg-red-500/20 rounded-full animate-ping" />
          )}
          <button
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isProcessing}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all relative z-10 ${
              isRecording 
                ? 'bg-red-600 hover:bg-red-700 shadow-[0_0_20px_rgba(220,38,38,0.5)]' 
                : 'bg-gray-200 dark:bg-[#333] hover:bg-gray-300 dark:hover:bg-[#444] border border-gray-300 dark:border-[#444]'
            } disabled:opacity-50`}
          >
            {isRecording ? <MicOff size={28} className="text-white" /> : <Mic size={28} className="text-blue-500 dark:text-blue-400" />}
          </button>
        </div>

        <div className="font-mono text-xl font-bold mb-2">
          {isRecording ? formatTime(recordingTime) : '0:00'}
        </div>
        
        <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-gray-500 dark:text-[#858585]">
          {isRecording ? 'Listening...' : isProcessing ? 'Neural Processing...' : 'Ready for capture'}
        </p>

        {isProcessing && (
          <div className="mt-4 flex items-center gap-2 text-blue-400 text-[10px] font-bold animate-pulse">
            <Loader2 size={12} className="animate-spin" />
            SYNCHRONIZING WITH GEMINI FLASH...
          </div>
        )}
      </div>

      <div className="flex-grow flex flex-col min-h-0 bg-white dark:bg-[#1e1e1e] rounded-lg border border-gray-200 dark:border-[#333] overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 bg-gray-100 dark:bg-[#252526] border-b border-gray-200 dark:border-[#333]">
          <span className="text-[10px] font-bold text-gray-500 dark:text-[#858585] uppercase flex items-center gap-2">
            <Sparkles size={10} /> Results
          </span>
          <div className="flex gap-2">
            <button 
              onClick={copyToClipboard} 
              disabled={!transcription}
              className="p-1.5 hover:bg-gray-200 dark:hover:bg-[#333] rounded transition-colors text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white disabled:opacity-30"
              title="Copy to Clipboard"
            >
              {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
            </button>
            <button 
              onClick={downloadTranscription}
              disabled={!transcription}
              className="p-1.5 hover:bg-gray-200 dark:hover:bg-[#333] rounded transition-colors text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white disabled:opacity-30"
              title="Download as Text"
            >
              <Download size={14} />
            </button>
            <button 
              onClick={() => setTranscription('')}
              disabled={!transcription}
              className="p-1.5 hover:bg-gray-200 dark:hover:bg-[#333] rounded transition-colors text-gray-500 dark:text-[#858585] hover:text-red-500 dark:hover:text-red-400 disabled:opacity-30"
              title="Clear Results"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
        
        <div className="flex-grow p-4 overflow-y-auto custom-scrollbar">
          {transcription ? (
            <p className="text-sm leading-relaxed font-sans whitespace-pre-wrap select-text text-gray-800 dark:text-white">
              {transcription}
            </p>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-[#444] text-center px-4">
              <Brain size={32} className="mb-4 opacity-20" />
              <p className="text-[11px] font-mono leading-relaxed italic opacity-40 uppercase tracking-widest">
                Transcription output will appear here after neural capture.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 p-4 bg-blue-500/5 border border-blue-500/10 rounded-lg">
        <h4 className="text-[10px] font-bold text-blue-500 dark:text-blue-400 uppercase tracking-widest mb-2 flex items-center gap-2">
           <Brain size={12} /> Technical Logic
        </h4>
        <p className="text-[11px] text-gray-500 dark:text-[#858585] leading-relaxed">
          Powered by <code className="text-gray-700 dark:text-[#cccccc] font-mono">gemini-3-flash-preview</code>. High-fidelity audio capture is processed through local buffers before neural transmission.
        </p>
      </div>
    </div>
  );
};

export default TranscriptionPanel;
