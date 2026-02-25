
import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Loader2, Mic, MicOff, X, FileCode, TestTube, AlertTriangle, Zap, Wand2 } from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { collaborationService } from '../services/collaborationService';
import { RemoteCursor } from '../types';

interface EditorError {
  line: number;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

interface EditorProps {
  content: string;
  onChange: (val: string) => void;
  fileName: string;
  fileId: string;
  remoteCursors: RemoteCursor[];
}

const Editor: React.FC<EditorProps> = ({ content, onChange, fileName, fileId, remoteCursors }) => {
  const [isRefactoring, setIsRefactoring] = useState(false);
  const [isGeneratingTests, setIsGeneratingTests] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [isDetectingErrors, setIsDetectingErrors] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [errors, setErrors] = useState<EditorError[]>([]);
  const [showPromptInput, setShowPromptInput] = useState(false);
  const [promptValue, setPromptValue] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSelectionChange = () => {
    if (!textareaRef.current) return;
    const { selectionStart, value } = textareaRef.current;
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

  const handleCompleteCode = async () => {
    if (!textareaRef.current) return;
    const { selectionStart, value } = textareaRef.current;
    const codeBefore = value.substring(0, selectionStart);
    const codeAfter = value.substring(selectionStart);

    setIsCompleting(true);
    try {
      const completion = await geminiService.completeCode(codeBefore, codeAfter, fileName);
      if (completion) {
        insertCodeAtCursor(completion);
      }
    } catch (err) {
      console.error("Completion failed", err);
    } finally {
      setIsCompleting(false);
    }
  };

  const handleDetectErrors = async () => {
    setIsDetectingErrors(true);
    try {
      const detectedErrors = await geminiService.detectErrors(content, fileName);
      setErrors(detectedErrors);
    } catch (err) {
      console.error("Error detection failed", err);
    } finally {
      setIsDetectingErrors(false);
    }
  };

  const handleGenerateCode = async () => {
    if (!promptValue.trim()) return;
    setIsGeneratingCode(true);
    try {
      const generated = await geminiService.generateCodeFromPrompt(promptValue, content, fileName);
      if (generated) {
        insertCodeAtCursor(generated);
        setShowPromptInput(false);
        setPromptValue('');
      }
    } catch (err) {
      console.error("Code generation failed", err);
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.ctrlKey && e.key === ' ') {
      e.preventDefault();
      handleCompleteCode();
    }
    if (e.ctrlKey && e.key === 'g') {
      e.preventDefault();
      setShowPromptInput(true);
    }
  };

  const handleGenerateTests = async () => {
    if (!textareaRef.current) return;
    const { selectionStart, selectionEnd, value } = textareaRef.current;
    const selectedCode = selectionStart !== selectionEnd ? value.substring(selectionStart, selectionEnd) : value;

    setIsGeneratingTests(true);
    try {
      const tests = await geminiService.generateUnitTests(selectedCode, fileName);
      if (tests) {
        // We append tests at the end of the file for simplicity, or we could create a new file
        onChange(content + '\n\n' + tests);
      }
    } catch (err) {
      console.error("Test generation failed", err);
    } finally {
      setIsGeneratingTests(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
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
    <div className="flex-grow flex flex-col h-full bg-white dark:bg-[#1e1e1e] relative group overflow-hidden">
      <div className="flex bg-gray-100 dark:bg-[#252526] h-9 border-b border-gray-200 dark:border-[#2b2b2b] items-center overflow-x-auto no-scrollbar">
        <div className="flex h-full items-center bg-white dark:bg-[#1e1e1e] px-3 border-r border-gray-200 dark:border-[#2b2b2b] min-w-[120px] max-w-[200px] border-t-2 border-t-blue-500 dark:border-t-[#007acc] gap-2">
          <FileCode size={14} className="text-blue-400 flex-shrink-0" />
          <span className="text-[11px] text-gray-800 dark:text-[#e1e1e1] truncate font-medium">{fileName}</span>
          <button className="ml-auto p-0.5 hover:bg-gray-200 dark:hover:bg-[#3c3c3c] rounded-sm text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white">
            <X size={12} />
          </button>
        </div>
      </div>

      <div className="flex bg-gray-50 dark:bg-[#1e1e1e] px-4 py-1.5 border-b border-gray-200 dark:border-[#2b2b2b] justify-between items-center z-10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-gray-500 dark:text-[#858585] font-semibold tracking-wider uppercase opacity-60">Source Controller</span>
          </div>
          {(isDictating || isGeneratingTests) && (
            <div className="flex items-center gap-2 text-[10px] text-blue-400 animate-pulse font-mono font-bold">
              <Loader2 size={10} className="animate-spin" />
              {isDictating ? 'TRANSCRIBING NEURAL AUDIO...' : 'GENERATING UNIT TESTS...'}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button 
            onClick={isRecording ? stopRecording : startRecording}
            className={`h-6 px-2.5 rounded text-[10px] font-bold flex items-center gap-1.5 transition-all border ${
              isRecording 
                ? 'bg-red-600/10 dark:bg-red-600/20 border-red-500 text-red-500 animate-pulse' 
                : 'bg-gray-200 dark:bg-[#2d2d2d] border-gray-300 dark:border-[#3c3c3c] text-gray-700 dark:text-[#cccccc] hover:bg-gray-300 dark:hover:bg-[#3d3d3d]'
            }`}
            title={isRecording ? "Stop Dictating" : "Dictate Code"}
          >
            {isRecording ? <MicOff size={11} /> : <Mic size={11} />}
            {isRecording ? 'STOP' : 'DICTATE'}
          </button>
          <button 
            onClick={handleGenerateTests}
            disabled={isGeneratingTests}
            className="h-6 bg-gray-200 dark:bg-[#3c3c3c] hover:bg-gray-300 dark:hover:bg-[#4c4c4c] text-gray-800 dark:text-white px-2.5 rounded text-[10px] font-bold flex items-center gap-1.5 transition-all disabled:opacity-50 border border-gray-300 dark:border-[#555]"
            title="Generate Unit Tests for Selection"
          >
            {isGeneratingTests ? <Loader2 size={11} className="animate-spin" /> : <TestTube size={11} className="text-emerald-400" />}
            GENERATE TESTS
          </button>
          <button 
            onClick={handleRefactor}
            disabled={isRefactoring}
            className="h-6 bg-blue-600 dark:bg-[#007acc] hover:bg-blue-700 dark:hover:bg-[#006bb3] text-white px-2.5 rounded text-[10px] font-bold flex items-center gap-1.5 transition-all disabled:opacity-50 shadow-md shadow-black/10 dark:shadow-black/20"
          >
            {isRefactoring ? <Loader2 size={11} className="animate-spin" /> : <Sparkles size={11} />}
            AI REFACTOR
          </button>
        </div>
      </div>
      
      <div className="flex-grow flex relative font-mono text-[13px] leading-relaxed p-0 overflow-hidden">
        <div className="w-12 bg-gray-50 dark:bg-[#1e1e1e] text-gray-400 dark:text-[#858585] text-right pr-4 pt-4 select-none opacity-80 dark:opacity-40 flex-shrink-0 border-r border-gray-200 dark:border-[#2b2b2b]">
          {content.split('\n').map((_, i) => {
            const lineError = errors.find(e => e.line === i + 1);
            return (
              <div key={i} className="h-6 relative group/line">
                {i + 1}
                {lineError && (
                  <div 
                    className={`absolute right-1 top-1.5 w-2 h-2 rounded-full ${
                      lineError.severity === 'error' ? 'bg-red-500' : 
                      lineError.severity === 'warning' ? 'bg-yellow-500' : 'bg-blue-500'
                    }`}
                    title={lineError.message}
                  />
                )}
              </div>
            );
          })}
        </div>
        
        <div className="relative flex-grow h-full pt-4 pl-2">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => onChange(e.target.value)}
            onSelect={handleSelectionChange}
            onKeyUp={handleSelectionChange}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent outline-none resize-none text-gray-800 dark:text-[#d4d4d4] spellcheck-false h-full overflow-auto custom-scrollbar leading-6 px-2"
            spellCheck={false}
            autoFocus
          />

          {showPromptInput && (
            <div className="absolute top-4 left-4 right-4 z-50 bg-gray-100 dark:bg-[#252526] border border-blue-500 rounded shadow-2xl p-3 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-2 mb-2">
                <Wand2 size={14} className="text-purple-400" />
                <span className="text-[11px] font-bold text-gray-800 dark:text-white uppercase tracking-wider">Neural Code Generator</span>
                <button onClick={() => setShowPromptInput(false)} className="ml-auto text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white">
                  <X size={14} />
                </button>
              </div>
              <div className="flex gap-2">
                <input 
                  autoFocus
                  value={promptValue}
                  onChange={(e) => setPromptValue(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleGenerateCode()}
                  placeholder="Describe the code you want to generate..."
                  className="flex-grow bg-white dark:bg-[#3c3c3c] text-gray-800 dark:text-white text-xs px-3 py-2 rounded outline-none border border-gray-300 dark:border-[#444] focus:border-blue-500"
                />
                <button 
                  onClick={handleGenerateCode}
                  disabled={isGeneratingCode || !promptValue.trim()}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-xs font-bold disabled:opacity-50 flex items-center gap-2"
                >
                  {isGeneratingCode ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                  GENERATE
                </button>
              </div>
            </div>
          )}

          {remoteCursors.map(cursor => (
            <div 
              key={cursor.id}
              className="absolute pointer-events-none z-20"
              style={{ 
                top: `${(cursor.line - 1) * 24 + 16}px`, 
                left: `${cursor.ch * 8.1 + 8}px`,
                transition: 'all 0.1s ease-out'
              }}
            >
              <div className="w-[2px] h-6" style={{ backgroundColor: cursor.color }} />
              <div 
                className="absolute top-[-16px] left-0 px-1.5 py-0.5 rounded-sm text-[9px] font-bold text-white whitespace-nowrap shadow-sm"
                style={{ backgroundColor: cursor.color }}
              >
                {cursor.name}
              </div>
            </div>
          ))}
        </div>
      </div>

      {isRecording && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-5 py-2.5 bg-red-600 text-white rounded-full flex items-center gap-3 shadow-[0_8px_24px_rgba(220,38,38,0.3)] border border-white/10 z-50 animate-in fade-in zoom-in-95 duration-200">
          <div className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
          <span className="text-[11px] font-bold uppercase tracking-[0.15em] font-mono">Neural Audio Link Active</span>
        </div>
      )}
    </div>
  );
};

export default Editor;
