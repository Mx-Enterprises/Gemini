
import React, { useState } from 'react';
import { Download, ZoomIn, ZoomOut, Maximize, X, ImageIcon, Info } from 'lucide-react';

interface ImageViewerProps {
  content: string;
  fileName: string;
  fileId: string;
  openFiles: any[];
  activeFileId: string;
  onSelectFile: (id: string) => void;
  onCloseFile: (id: string) => void;
}

const ImageViewer: React.FC<ImageViewerProps> = ({ 
  content, 
  fileName, 
  fileId,
  openFiles,
  activeFileId,
  onSelectFile,
  onCloseFile
}) => {
  const [zoom, setZoom] = useState(1);
  const [isFullScreen, setIsFullScreen] = useState(false);

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = content;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex-grow flex flex-col h-full bg-[#1e1e1e] overflow-hidden relative group">
      {/* Tab Bar */}
      <div className="flex bg-[#252526] h-9 border-b border-[#2b2b2b] items-center overflow-x-auto no-scrollbar">
        {openFiles.map((file) => (
          <div 
            key={file.id}
            onClick={() => onSelectFile(file.id)}
            className={`flex h-full items-center px-3 border-r border-[#2b2b2b] min-w-[120px] max-w-[200px] cursor-pointer transition-all relative group/tab ${
              activeFileId === file.id 
                ? 'bg-[#1e1e1e] border-t-2 border-t-emerald-500' 
                : 'hover:bg-[#2d2d2d] opacity-70 hover:opacity-100'
            }`}
          >
            <ImageIcon size={14} className={`${activeFileId === file.id ? 'text-emerald-400' : 'text-gray-500'} flex-shrink-0 mr-2`} />
            <span className={`text-[11px] truncate font-medium ${
              activeFileId === file.id ? 'text-[#e1e1e1]' : 'text-[#858585]'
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
              } hover:bg-[#333] text-[#858585] hover:text-white`}
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex bg-[#1e1e1e] px-4 py-1.5 border-b border-[#2b2b2b] justify-between items-center z-10 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Info size={12} className="text-emerald-400 opacity-60" />
            <span className="text-[10px] text-[#858585] font-bold uppercase tracking-wider">Asset Viewer</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex items-center bg-[#2d2d2d] rounded-md border border-[#3c3c3c] px-1 mr-2">
             <button onClick={() => setZoom(prev => Math.max(0.1, prev - 0.1))} className="p-1.5 text-[#858585] hover:text-white transition-colors">
               <ZoomOut size={14} />
             </button>
             <span className="text-[10px] text-[#858585] font-mono w-12 text-center">{Math.round(zoom * 100)}%</span>
             <button onClick={() => setZoom(prev => Math.min(5, prev + 0.1))} className="p-1.5 text-[#858585] hover:text-white transition-colors">
               <ZoomIn size={14} />
             </button>
          </div>
          <button 
            onClick={() => setIsFullScreen(!isFullScreen)}
            className="h-7 w-7 bg-[#2d2d2d] hover:bg-[#3d3d3d] text-[#cccccc] rounded flex items-center justify-center border border-[#3c3c3c] transition-all"
          >
            <Maximize size={14} />
          </button>
          <button 
            onClick={handleDownload}
            className="h-7 bg-[#007acc] hover:bg-blue-600 text-white px-3 rounded text-[10px] font-bold flex items-center gap-2 transition-all shadow-md shadow-black/20"
          >
            <Download size={14} /> DOWNLOAD
          </button>
        </div>
      </div>

      {/* Main View Area */}
      <div className={`flex-grow flex items-center justify-center p-8 bg-[#1a1a1a] overflow-auto custom-scrollbar ${isFullScreen ? 'bg-black' : ''}`}>
        <div 
          className="transition-transform duration-200 shadow-[0_0_50px_rgba(0,0,0,0.5)] border border-[#333] rounded-sm bg-[#111]"
          style={{ transform: `scale(${zoom})` }}
        >
          <img 
            src={content} 
            alt={fileName} 
            className="max-w-none block pointer-events-none select-none"
            style={{ maxHeight: isFullScreen ? '90vh' : '70vh' }}
          />
        </div>
      </div>
    </div>
  );
};

export default ImageViewer;
