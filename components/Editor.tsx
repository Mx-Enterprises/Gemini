
import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Loader2, Mic, MicOff, X, FileCode, TestTube, AlertTriangle, Zap, Wand2, Info, RefreshCw, Check, Copy } from 'lucide-react';
import MonacoEditor, { useMonaco } from '@monaco-editor/react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { geminiService } from '../services/geminiService';
import { collaborationService } from '../services/collaborationService';
import { lspService } from '../services/lspService';
import { notificationService } from '../services/notificationService';
import { RemoteCursor } from '../types';

interface EditorError {
  line: number;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

interface RefactoringOpportunity {
  title: string;
  description: string;
  originalCode: string;
  refactoredCode: string;
}

interface EditorProps {
  content: string;
  onChange: (val: string) => void;
  fileName: string;
  fileId: string;
  remoteCursors: RemoteCursor[];
  openFiles: any[];
  activeFileId: string;
  onSelectFile: (id: string) => void;
  onCloseFile: (id: string) => void;
  onCursorChange?: (line: number, ch: number) => void;
}

const Editor: React.FC<EditorProps> = ({ 
  content, 
  onChange, 
  fileName, 
  fileId, 
  remoteCursors,
  openFiles,
  activeFileId,
  onSelectFile,
  onCloseFile,
  onCursorChange
}) => {
  const [isRefactoring, setIsRefactoring] = useState(false);
  const [isGeneratingTests, setIsGeneratingTests] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [isDetectingErrors, setIsDetectingErrors] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [isExplaining, setIsExplaining] = useState(false);
  const [errors, setErrors] = useState<EditorError[]>([]);
  const [showPromptInput, setShowPromptInput] = useState(false);
  const [promptValue, setPromptValue] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [refactorOpportunities, setRefactorOpportunities] = useState<RefactoringOpportunity[]>([]);
  const [showAiPanel, setShowAiPanel] = useState<'explanation' | 'refactor' | null>(null);
  const [lspStatus, setLspStatus] = useState<'connected' | 'disconnected' | 'connecting'>(lspService.status);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const editorRef = useRef<any>(null);
  const monaco = useMonaco();

  useEffect(() => {
    lspService.connect();
    lspService.didOpen(fileId, content);
    
    const unsub = lspService.onDiagnostics((id, diagnostics) => {
      if (id === fileId && monaco && editorRef.current) {
        const markers = diagnostics.map(d => ({
          startLineNumber: d.range.start.line + 1,
          startColumn: d.range.start.character + 1,
          endLineNumber: d.range.end.line + 1,
          endColumn: d.range.end.character + 1,
          message: d.message,
          severity: d.severity === 1 ? monaco.MarkerSeverity.Error : 
                    d.severity === 2 ? monaco.MarkerSeverity.Warning : 
                    monaco.MarkerSeverity.Info
        }));
        monaco.editor.setModelMarkers(editorRef.current.getModel(), 'lsp', markers);
      }
    });

    const unsubStatus = lspService.onStatusChange(setLspStatus);

    return () => {
      unsub();
      unsubStatus();
    };
  }, [fileId, monaco]);

  useEffect(() => {
    if (monaco) {
      // Register Unified Completion Provider (AI + LSP)
      const completionProvider = monaco.languages.registerCompletionItemProvider('typescript', {
        triggerCharacters: ['.', ' ', '(', '{'],
        provideCompletionItems: async (model, position) => {
          const codeBefore = model.getValueInRange({
            startLineNumber: 1,
            startColumn: 1,
            endLineNumber: position.lineNumber,
            endColumn: position.column
          });
          const codeAfter = model.getValueInRange({
            startLineNumber: position.lineNumber,
            startColumn: position.column,
            endLineNumber: model.getLineCount(),
            endColumn: model.getLineMaxColumn(model.getLineCount())
          });

          const suggestions: any[] = [];

          // 1. Get LSP Completions
          try {
            const lspResults = await lspService.getCompletions(fileId, position.lineNumber - 1, position.column - 1);
            if (lspResults) {
              lspResults.forEach((item: any) => {
                suggestions.push({
                  label: item.label,
                  kind: item.kind,
                  insertText: item.insertText,
                  insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                  detail: 'LSP Suggestion',
                  sortText: '0_' + item.label, // Prioritize LSP
                  range: {
                    startLineNumber: position.lineNumber,
                    startColumn: position.column,
                    endLineNumber: position.lineNumber,
                    endColumn: position.column
                  }
                });
              });
            }
          } catch (e) {
            console.error("LSP Completion failed", e);
          }

          // 2. Get AI Completions
          try {
            const completion = await geminiService.completeCode(codeBefore, codeAfter, fileName);
            if (completion) {
              suggestions.push({
                label: 'AI Suggestion',
                kind: monaco.languages.CompletionItemKind.Snippet,
                insertText: completion,
                detail: 'Generated by Gemini',
                sortText: '1_AI',
                range: {
                  startLineNumber: position.lineNumber,
                  startColumn: position.column,
                  endLineNumber: position.lineNumber,
                  endColumn: position.column
                }
              });
            }
          } catch (e) {
            console.error("AI Completion failed", e);
          }

          return { suggestions };
        }
      });

      // Register LSP Hover Provider
      const hoverProvider = monaco.languages.registerHoverProvider('typescript', {
        provideHover: async (model, position) => {
          try {
            const result = await lspService.getHover(fileId, position.lineNumber - 1, position.column - 1);
            if (!result || !result.contents) return null;
            return {
              contents: [
                { value: result.contents.value || result.contents }
              ]
            };
          } catch (e) {
            return null;
          }
        }
      });

      // Register LSP Definition Provider
      const definitionProvider = monaco.languages.registerDefinitionProvider('typescript', {
        provideDefinition: async (model, position) => {
          try {
            const result = await lspService.getDefinition(fileId, position.lineNumber - 1, position.column - 1);
            if (!result) return null;
            
            // LSP result can be Location | Location[] | LocationLink[]
            const locations = Array.isArray(result) ? result : [result];
            
            return locations.map((loc: any) => ({
              uri: monaco.Uri.parse(loc.uri),
              range: {
                startLineNumber: loc.range.start.line + 1,
                startColumn: loc.range.start.character + 1,
                endLineNumber: loc.range.end.line + 1,
                endColumn: loc.range.end.character + 1
              }
            }));
          } catch (e) {
            return null;
          }
        }
      });

      return () => {
        completionProvider.dispose();
        hoverProvider.dispose();
        definitionProvider.dispose();
      };
    }
  }, [monaco, fileName, fileId]);

  const handleEditorChange = (val: string | undefined) => {
    const newContent = val || '';
    onChange(newContent);
    lspService.didChange(fileId, newContent);
  };

  const handleEditorDidMount = (editor: any) => {
    editorRef.current = editor;
    editor.onDidChangeCursorPosition((e: any) => {
      collaborationService.broadcastCursor(fileId, e.position.lineNumber, e.position.column);
      if (onCursorChange) onCursorChange(e.position.lineNumber, e.position.column);
    });
  };

  const handleRefactorOpportunities = async () => {
    setIsRefactoring(true);
    setShowAiPanel('refactor');
    try {
      const opportunities = await geminiService.suggestRefactoringOpportunities(content, fileName);
      setRefactorOpportunities(opportunities);
    } catch (err) {
      console.error("Refactor opportunities failed", err);
    } finally {
      setIsRefactoring(false);
    }
  };

  const handleExplainCode = async () => {
    if (!editorRef.current) return;
    const selection = editorRef.current.getSelection();
    const selectedCode = editorRef.current.getModel().getValueInRange(selection) || content;

    setIsExplaining(true);
    setShowAiPanel('explanation');
    try {
      const result = await geminiService.explainCode(selectedCode, fileName);
      setExplanation(result);
    } catch (err) {
      console.error("Explanation failed", err);
    } finally {
      setIsExplaining(false);
    }
  };

  const handleApplyRefactor = (refactoredCode: string) => {
    onChange(refactoredCode);
    setRefactorOpportunities([]);
    setShowAiPanel(null);
  };

  const handleDetectErrors = async () => {
    setIsDetectingErrors(true);
    try {
      const detectedErrors = await geminiService.detectErrors(content, fileName);
      setErrors(detectedErrors);
      
      if (monaco && editorRef.current) {
        const markers = detectedErrors.map((err: any) => ({
          startLineNumber: err.line,
          startColumn: 1,
          endLineNumber: err.line,
          endColumn: 100,
          message: err.message,
          severity: err.severity === 'error' ? monaco.MarkerSeverity.Error : monaco.MarkerSeverity.Warning
        }));
        monaco.editor.setModelMarkers(editorRef.current.getModel(), 'owner', markers);
      }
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

  const handleGenerateTests = async () => {
    if (!editorRef.current) return;
    const selection = editorRef.current.getSelection();
    const selectedCode = editorRef.current.getModel().getValueInRange(selection) || content;

    setIsGeneratingTests(true);
    try {
      const tests = await geminiService.generateUnitTests(selectedCode, fileName);
      if (tests) {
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
    if (!editorRef.current) {
      onChange(content + '\n' + code);
      return;
    }
    const selection = editorRef.current.getSelection();
    const model = editorRef.current.getModel();
    model.pushEditOperations(
      [selection],
      [{ range: selection, text: code }],
      () => null
    );
    editorRef.current.focus();
  };

  return (
    <div className="flex-grow flex flex-col h-full bg-white dark:bg-[#1e1e1e] relative group overflow-hidden">
      {/* Tab Bar */}
      <div className="flex bg-gray-100 dark:bg-[#252526] h-9 border-b border-gray-200 dark:border-[#2b2b2b] items-center overflow-x-auto no-scrollbar">
        {openFiles.map((file) => (
          <div 
            key={file.id}
            onClick={() => onSelectFile(file.id)}
            className={`flex h-full items-center px-3 border-r border-gray-200 dark:border-[#2b2b2b] min-w-[120px] max-w-[200px] cursor-pointer transition-all relative group/tab ${
              activeFileId === file.id 
                ? 'bg-white dark:bg-[#1e1e1e] border-t-2 border-t-blue-500 dark:border-t-[#007acc]' 
                : 'hover:bg-gray-200 dark:hover:bg-[#2d2d2d] opacity-70 hover:opacity-100'
            }`}
          >
            <FileCode size={14} className={`${activeFileId === file.id ? 'text-blue-400' : 'text-gray-500'} flex-shrink-0 mr-2`} />
            <span className={`text-[11px] truncate font-medium ${
              activeFileId === file.id ? 'text-gray-800 dark:text-[#e1e1e1]' : 'text-gray-500 dark:text-[#858585]'
            }`}>
              {file.name}
            </span>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onCloseFile(file.id);
              }}
              className={`ml-2 p-0.5 rounded-sm transition-opacity ${
                activeFileId === file.id ? 'opacity-100' : 'opacity-0 group-hover/tab:opacity-100'
              } hover:bg-gray-200 dark:hover:bg-[#3c3c3c] text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white`}
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>

      <div className="flex bg-gray-50 dark:bg-[#1e1e1e] px-4 py-1.5 border-b border-gray-200 dark:border-[#2b2b2b] justify-between items-center z-10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-gray-500 dark:text-[#858585] font-semibold tracking-wider uppercase opacity-60">Neural Editor</span>
            <div className="flex items-center gap-1.5 ml-2 px-2 py-0.5 bg-gray-200 dark:bg-[#2d2d2d] rounded-full border border-gray-300 dark:border-[#3c3c3c]">
              <div className={`w-1.5 h-1.5 rounded-full ${
                lspStatus === 'connected' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 
                lspStatus === 'connecting' ? 'bg-amber-500 animate-pulse' : 'bg-rose-500'
              }`} />
              <span className="text-[9px] font-bold text-gray-500 dark:text-[#858585] uppercase tracking-tighter">LSP: {lspStatus}</span>
            </div>
          </div>
          {(isDictating || isGeneratingTests || isExplaining || isRefactoring) && (
            <div className="flex items-center gap-2 text-[10px] text-blue-400 animate-pulse font-mono font-bold">
              <Loader2 size={10} className="animate-spin" />
              {isDictating ? 'TRANSCRIBING NEURAL AUDIO...' : 
               isGeneratingTests ? 'GENERATING UNIT TESTS...' :
               isExplaining ? 'ANALYZING CODE STRUCTURE...' : 'SCANNING FOR REFACTOR OPPORTUNITIES...'}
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
            onClick={() => setShowPromptInput(!showPromptInput)}
            disabled={isGeneratingCode}
            className="h-6 bg-gray-200 dark:bg-[#3c3c3c] hover:bg-gray-300 dark:hover:bg-[#4c4c4c] text-gray-800 dark:text-white px-2.5 rounded text-[10px] font-bold flex items-center gap-1.5 transition-all disabled:opacity-50 border border-gray-300 dark:border-[#555]"
            title="Generate Code from Prompt"
          >
            <Wand2 size={11} className="text-purple-400" />
            GENERATE
          </button>
          <button 
            onClick={handleExplainCode}
            disabled={isExplaining}
            className="h-6 bg-gray-200 dark:bg-[#3c3c3c] hover:bg-gray-300 dark:hover:bg-[#4c4c4c] text-gray-800 dark:text-white px-2.5 rounded text-[10px] font-bold flex items-center gap-1.5 transition-all disabled:opacity-50 border border-gray-300 dark:border-[#555]"
            title="Explain Selected Code"
          >
            <Info size={11} className="text-blue-400" />
            EXPLAIN
          </button>
          <button 
            onClick={handleGenerateTests}
            disabled={isGeneratingTests}
            className="h-6 bg-gray-200 dark:bg-[#3c3c3c] hover:bg-gray-300 dark:hover:bg-[#4c4c4c] text-gray-800 dark:text-white px-2.5 rounded text-[10px] font-bold flex items-center gap-1.5 transition-all disabled:opacity-50 border border-gray-300 dark:border-[#555]"
            title="Generate Unit Tests for Selection"
          >
            <TestTube size={11} className="text-emerald-400" />
            TESTS
          </button>
          <button 
            onClick={handleRefactorOpportunities}
            disabled={isRefactoring}
            className="h-6 bg-blue-600 dark:bg-[#007acc] hover:bg-blue-700 dark:hover:bg-[#006bb3] text-white px-2.5 rounded text-[10px] font-bold flex items-center gap-1.5 transition-all disabled:opacity-50 shadow-md shadow-black/10 dark:shadow-black/20"
          >
            <Sparkles size={11} />
            REFACTOR
          </button>
        </div>
      </div>
      
      <div className="flex-grow flex relative overflow-hidden">
        <div className="flex-grow h-full relative">
          <MonacoEditor
            height="100%"
            language="typescript"
            theme="vs-dark"
            value={content}
            onChange={handleEditorChange}
            onMount={handleEditorDidMount}
            options={{
              minimap: { enabled: true },
              fontSize: 13,
              lineHeight: 24,
              fontFamily: 'Fira Code, monospace',
              scrollBeyondLastLine: false,
              automaticLayout: true,
              padding: { top: 16 },
              cursorBlinking: 'smooth',
              smoothScrolling: true,
              contextmenu: true,
              quickSuggestions: true,
              parameterHints: { enabled: true },
              suggestOnTriggerCharacters: true,
            }}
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
        </div>

        {showAiPanel && (
          <div className="w-80 h-full glass-panel border-l border-gray-200 dark:border-[#2b2b2b] flex flex-col animate-in slide-in-from-right-full duration-300 z-20">
            <div className="p-3 border-b border-gray-200 dark:border-[#2b2b2b] flex items-center justify-between bg-white/50 dark:bg-[#1e1e1e]/50 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <Sparkles size={14} className="text-blue-400" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-800 dark:text-white">
                  {showAiPanel === 'explanation' ? 'Code Explanation' : 'Refactor Suggestions'}
                </span>
              </div>
              <button onClick={() => setShowAiPanel(null)} className="text-gray-500 hover:text-gray-800 dark:hover:text-white transition-colors">
                <X size={14} />
              </button>
            </div>
            
            <div className="flex-grow overflow-y-auto p-4 custom-scrollbar bg-white/30 dark:bg-black/20">
              {showAiPanel === 'explanation' ? (
                isExplaining ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-3">
                    <Loader2 size={24} className="animate-spin text-blue-500" />
                    <span className="text-[10px] font-mono uppercase animate-pulse">Deconstructing Logic...</span>
                  </div>
                ) : (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <Markdown remarkPlugins={[remarkGfm]}>{explanation}</Markdown>
                  </div>
                )
              ) : (
                <div className="space-y-4">
                  {isRefactoring ? (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-3 py-20">
                      <Loader2 size={24} className="animate-spin text-blue-500" />
                      <span className="text-[10px] font-mono uppercase animate-pulse">Scanning Patterns...</span>
                    </div>
                  ) : refactorOpportunities.length > 0 ? (
                    refactorOpportunities.map((opp, i) => (
                      <div key={i} className="bg-white/80 dark:bg-[#1e1e1e]/80 border border-gray-200 dark:border-[#3c3c3c] rounded-lg p-3 space-y-2 shadow-sm hover:shadow-md transition-shadow">
                        <h4 className="text-[11px] font-bold text-blue-400 uppercase">{opp.title}</h4>
                        <p className="text-[10px] text-gray-500 dark:text-[#aaa] leading-relaxed">{opp.description}</p>
                        <div className="flex gap-2 pt-2">
                          <button 
                            onClick={() => handleApplyRefactor(opp.refactoredCode)}
                            className="flex-grow bg-blue-600 hover:bg-blue-700 text-white text-[9px] font-bold py-1.5 rounded flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95"
                          >
                            <Check size={10} /> APPLY
                          </button>
                          <button 
                            onClick={() => {
                                navigator.clipboard.writeText(opp.refactoredCode);
                                notificationService.add('Copied', 'Refactored code copied to clipboard.', 'success');
                            }}
                            className="bg-gray-200 dark:bg-[#3c3c3c] hover:bg-gray-300 dark:hover:bg-[#4c4c4c] text-gray-700 dark:text-white text-[9px] font-bold px-3 rounded flex items-center justify-center transition-all"
                          >
                            <Copy size={10} />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-20 text-gray-500 text-[10px] uppercase font-mono">
                      No refactoring opportunities detected.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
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
