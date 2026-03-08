import React from 'react';
import { FileSystemItem } from '../types';
import { X } from 'lucide-react';

interface ImageViewerProps {
  content: string;
  fileName: string;
  fileId: string;
  openFiles: FileSystemItem[];
  activeFileId: string;
  onSelectFile: (id: string) => void;
  onCloseFile: (id: string) => void;
}

export default function ImageViewer({ content, fileName, openFiles, activeFileId, onSelectFile, onCloseFile }: ImageViewerProps) {
  return (
    <div className="h-full w-full flex flex-col bg-[#1e1e1e]">
      <div className="bg-[#252526] flex overflow-x-auto custom-scrollbar select-none">
        {openFiles.map(file => (
          <div 
            key={file.id}
            onClick={() => onSelectFile(file.id)}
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
                onCloseFile(file.id);
              }}
              className={`p-0.5 rounded-md hover:bg-[#3e3e42] ${activeFileId === file.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
      <div className="flex-1 flex items-center justify-center p-4 overflow-auto">
        <div className="text-center">
          <img src={content} alt={fileName} className="max-w-full max-h-full object-contain" />
        </div>
      </div>
    </div>
  );
}
