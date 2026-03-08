import React, { useRef, useEffect, useState, useCallback } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';
import { FileSystemItem, RemoteCursor, EditorKeymap, EditorCommand } from '../types';
import { X } from 'lucide-react';

interface EditorProps {
  content: string;
  onChange: (value: string) => void;
  fileName: string;
  fileId: string;
  remoteCursors: RemoteCursor[];
  openFiles: FileSystemItem[];
  activeFileId: string;
  onSelectFile: (id: string) => void;
  onCloseFile: (id: string) => void;
  keymap: EditorKeymap;
  command: EditorCommand;
}

export default function MonacoEditor({ content, onChange, fileName, fileId, keymap, command, openFiles, activeFileId, onSelectFile, onCloseFile }: EditorProps) {
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const [localContent, setLocalContent] = useState(content);
  const lastSavedContent = useRef(content);

  // Sync local content when file changes externally
  useEffect(() => {
    setLocalContent(content);
    lastSavedContent.current = content;
  }, [content, fileId]);

  const saveContent = useCallback(() => {
    if (localContent !== lastSavedContent.current) {
      onChange(localContent);
      lastSavedContent.current = localContent;
    }
  }, [localContent, onChange]);

  // Auto-save every 5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      saveContent();
    }, 5000);

    return () => {
      clearInterval(timer);
    };
  }, [saveContent]);

  // Save on unmount
  useEffect(() => {
    return () => {
      saveContent();
    };
  }, [saveContent]);

  const handleEditorDidMount: OnMount = (editor) => {
    editorRef.current = editor;
  };

  useEffect(() => {
    if (command && editorRef.current) {
      if (command.type === 'insert_snippet') {
        const editor = editorRef.current;
        const position = editor.getPosition();
        if (position) {
            editor.executeEdits('snippet', [{
            range: {
                startLineNumber: position.lineNumber,
                startColumn: position.column,
                endLineNumber: position.lineNumber,
                endColumn: position.column
            },
            text: command.snippet,
            forceMoveMarkers: true
            }]);
            editor.getAction('editor.action.formatDocument')?.run();
            // Update local content after snippet insertion
            setLocalContent(editor.getValue());
        }
      } else if (command.type === 'format') {
        editorRef.current.getAction('editor.action.formatDocument')?.run();
        setLocalContent(editorRef.current.getValue());
      }
    }
  }, [command]);

  return (
    <div className="h-full w-full flex flex-col">
      <div className="bg-[#252526] flex overflow-x-auto custom-scrollbar select-none">
        {openFiles.map(file => (
          <div 
            key={file.id}
            onClick={() => {
              saveContent(); // Save current file before switching
              onSelectFile(file.id);
            }}
            className={`flex items-center gap-2 px-3 py-2 text-xs cursor-pointer border-r border-[#1e1e1e] min-w-[120px] max-w-[200px] group ${
              activeFileId === file.id 
                ? 'bg-[#1e1e1e] text-white border-t-2 border-t-blue-500' 
                : 'bg-[#2d2d2d] text-gray-400 hover:bg-[#2a2d2e]'
            }`}
          >
            <span className="truncate flex-1">{file.name}</span>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                if (activeFileId === file.id) saveContent();
                onCloseFile(file.id);
              }}
              className={`p-0.5 rounded-md hover:bg-[#3e3e42] ${activeFileId === file.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
      <div className="bg-[#1e1e1e] text-white p-1 px-3 text-[10px] border-b border-[#2b2b2b] flex justify-between items-center">
        <span className="text-gray-400">{fileName} {localContent !== lastSavedContent.current && '*'}</span>
        <span className="text-gray-500 uppercase tracking-wider">Keymap: {keymap === 'vscode' ? 'VS Code' : 'IntelliJ'}</span>
      </div>
      <div className="flex-1 overflow-hidden">
        <Editor
          height="100%"
          defaultLanguage="typescript"
          value={localContent}
          theme="vs-dark"
          onChange={(value) => setLocalContent(value || '')}
          onMount={handleEditorDidMount}
          options={{
            minimap: { enabled: true },
            wordWrap: 'on',
            fontSize: 14,
            lineHeight: 24,
            fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            fontLigatures: true,
            smoothScrolling: true,
            cursorBlinking: 'smooth',
            cursorSmoothCaretAnimation: 'on',
            formatOnPaste: true,
            // In a real implementation, we would use monaco.editor.addKeybinding here based on keymap
          }}
        />
      </div>
    </div>
  );
}
