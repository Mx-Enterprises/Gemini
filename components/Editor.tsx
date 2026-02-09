
import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Loader2, Mic, MicOff } from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { collaborationService } from '../services/collaborationService';
import { RemoteCursor } from '../types';

interface EditorProps {
  content: string;
  onChange: (val: string) => void;
  fileName: string;
  fileId: string;
  remoteCursors: RemoteCursor[];
}

const Editor: React.FC<EditorProps> = ({ content, onChange, fileName, fileId, remoteCursors }) => {
  const [isRefactoring, setIsRefactoring] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Broadcast cursor movement
  const handleSelectionChange = () => {
    if (!textareaRef.current) return;
    const { selectionStart, value } = textareaRef.current;
    
    // Calculate line and character
    const lines = value.substring(0, selectionStart).split('\n');
    const line = lines.length;
    const ch = lines[lines.length - 1].length;
    
    collaborationService.broadcastCursor(fileId, line, ch);
  };

  const handleRefactor = async () => {
    setIsRefactoring(true);
    try {
      const refactored = await geminiService.quickRefactor(content);
      if (refactored) {
        onChange(refactored);
      }
    } catch (err) {
      console.error("Refactor failed", err);
    } finally {
      setIsRefactoring(false);
    }
  };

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
    } catch (err) {
      console.error("Could not start recording", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processAudio = async (blob: Blob) => {
    setIsDictating(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        const transcribedCode = await geminiService.dictateCode(base64Audio, blob.type, fileName);
        
        if (transcribedCode) {
          insertCodeAtCursor(transcribedCode);
        }
      };
    } catch (err) {
      console.error("Dictation failed", err);
    } finally {
      setIsDictating(false);
    }
  };

  const insertCodeAtCursor = (code: string) => {
    if (!textareaRef.current) {
      onChange(content + '\n' + code);
      return;
    }

    const start = textareaRef.current.selectionStart;
    const end = textareaRef.current.selectionEnd;
    const newContent = content.substring(0, start) + code + content.substring(end);
    
    onChange(newContent);
    
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(start + code.length, start + code.length);
        handleSelectionChange();
      }
    }, 0);
  };

  return (
    <div className="flex-grow flex flex-col h-full bg-[#1e1e1e] relative group overflow-hidden">
      <div className="flex bg-[#252526] px-4 py-2 border-b border-[#333] justify-between items-center z-10">
        <div className="flex items-center gap-4">
          <span className="text-xs text-[#969696] font-medium tracking-wide uppercase">{fileName}</span>
          {isDictating && (
            <div className="flex items-center gap-2 text-[10px] text-blue-400 animate-pulse font-mono font-bold">
              <Loader2 size={10} className="animate-spin" />
              TRANSCRIBING NEURAL AUDIO...
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={isRecording ? stopRecording : startRecording}
            className={`px-2 py-0.5 rounded text-[10px] flex items-center gap-1 transition-all shadow-sm ${
              isRecording 
                ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse' 
                : 'bg-[#3c3c3c] hover:bg-[#4c4c4c] text-[#cccccc] opacity-0 group-hover:opacity-100'
            }`}
            title={isRecording ? "Stop Dictating" : "Dictate Code"}
          >
            {isRecording ? <MicOff size={10} /> : <Mic size={10} />}
            {isRecording ? 'STOP DICTATION' : 'DICTATE'}
          </button>
          <button 
            onClick={handleRefactor}
            disabled={isRefactoring}
            className="bg-[#007acc] hover:bg-[#005a9e] text-white px-2 py-0.5 rounded text-[10px] flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50 shadow-sm"
          >
            {isRefactoring ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={10} />}
            AI REFACTOR
          </button>
        </div>
      </div>
      
      <div className="flex-grow relative font-mono text-sm leading-6 p-4 flex overflow-hidden">
        <div className="w-8 text-[#858585] text-right pr-4 select-none opacity-50 flex-shrink-0">
          {content.split('\n').map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        
        <div className="relative flex-grow">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => onChange(e.target.value)}
            onSelect={handleSelectionChange}
            onKeyUp={handleSelectionChange}
            className="w-full bg-transparent outline-none resize-none text-[#d4d4d4] spellcheck-false h-full overflow-auto custom-scrollbar leading-6"
            spellCheck={false}
            autoFocus
          />

          {/* Render Remote Cursors */}
          {remoteCursors.map(cursor => (
            <div 
              key={cursor.id}
              className="absolute pointer-events-none z-20"
              style={{ 
                top: `${(cursor.line - 1) * 24}px`, 
                left: `${cursor.ch * 8.4}px`,
                transition: 'all 0.1s ease-out'
              }}
            >
              <div className="w-[2px] h-6" style={{ backgroundColor: cursor.color }} />
              <div 
                className="absolute top-[-14px] left-0 px-1 py-0.5 rounded-sm text-[8px] font-bold text-white whitespace-nowrap opacity-80"
                style={{ backgroundColor: cursor.color }}
              >
                {cursor.name}
              </div>
            </div>
          ))}
        </div>
      </div>

      {isRecording && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-red-600/90 text-white rounded-full flex items-center gap-3 shadow-2xl border border-white/20 z-50 animate-in fade-in slide-in-from-bottom-2">
          <div className="w-2 h-2 rounded-full bg-white animate-ping" />
          <span className="text-[10px] font-bold uppercase tracking-widest font-mono">Recording Dictation...</span>
        </div>
      )}
    </div>
  );
};

export default Editor;
