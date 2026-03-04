
import React, { useState, useRef, useEffect } from 'react';
import { Folder, FolderOpen, File as FileIcon, FileCode, Plus, Trash2, Edit2, ChevronRight, ChevronDown, FolderPlus, FilePlus, ImagePlus, Upload, FileArchive, FolderInput, ScanSearch, Download, Archive, MoreVertical, MousePointer2, Copy, Scissors, AlertCircle } from 'lucide-react';
import { FileSystemItem } from '../types';
import JSZip from 'jszip';
import { fileImportService } from '../services/fileImportService';
import { lspService } from '../services/lspService';

interface FileExplorerProps {
  items: FileSystemItem[];
  activeFileId: string | null;
  onSelectFile: (id: string) => void;
  onCreateItem: (type: 'file' | 'folder', parentId: string | null) => void;
  onDeleteItem: (id: string) => void;
  onRenameItem: (id: string, newName: string) => void;
  onUploadAsset: (name: string, content: string, parentId: string | null) => void;
  onMoveItem: (itemId: string, newParentId: string | null) => void;
  onImportFiles: (importedItems: FileSystemItem[]) => void;
  onAnalyzeRepo: () => void;
}

const FileExplorer: React.FC<FileExplorerProps> = ({
  items,
  activeFileId,
  onSelectFile,
  onCreateItem,
  onDeleteItem,
  onRenameItem,
  onUploadAsset,
  onMoveItem,
  onImportFiles,
  onAnalyzeRepo
}) => {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['root', 'f1']));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; item: FileSystemItem | null } | null>(null);
  const [fileDiagnostics, setFileDiagnostics] = useState<Record<string, number>>({});
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);
  const prevItemsRef = useRef(items);
  
  const [currentUploadParent, setCurrentUploadParent] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = lspService.onDiagnostics((fileId, diagnostics) => {
      const errorCount = diagnostics.filter(d => d.severity === 1 || d.severity === 2).length;
      setFileDiagnostics(prev => ({ ...prev, [fileId]: errorCount }));
    });
    return () => { unsub(); };
  }, []);

  // Auto-Rename Effect: Detects new items and enters edit mode automatically
  useEffect(() => {
    const prevItems = prevItemsRef.current;
    if (items.length > prevItems.length) {
        const newItem = items.find(i => !prevItems.find(p => p.id === i.id));
        if (newItem) {
            setEditingId(newItem.id);
            setEditName(newItem.name);
            // Auto expand parent if exists
            if (newItem.parentId) {
                setExpandedFolders(prev => {
                    const next = new Set(prev);
                    next.add(newItem.parentId!);
                    return next;
                });
            }
        }
    }
    prevItemsRef.current = items;
  }, [items]);

  // Global click to close context menu
  useEffect(() => {
    const handleClick = () => setContextMenu(null);
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, []);

  const toggleFolder = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = new Set(expandedFolders);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedFolders(next);
  };

  const startRename = (item: FileSystemItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingId(item.id);
    setEditName(item.name);
    setContextMenu(null);
  };

  const handleRenameSubmit = (id: string) => {
    if (editName.trim()) {
      onRenameItem(id, editName.trim());
    }
    setEditingId(null);
  };

  const handleContextMenu = (e: React.MouseEvent, item: FileSystemItem | null) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, item });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        onUploadAsset(file.name, reader.result as string, currentUploadParent);
      };
      reader.readAsDataURL(file);
    }
    // Reset input
    e.target.value = '';
  };

  const handleFolderUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setIsImporting(true);
      try {
        const importedItems = await fileImportService.parseFolderUpload(e.target.files);
        onImportFiles(importedItems);
      } catch (err) {
        console.error("Folder import failed", err);
      } finally {
        setIsImporting(false);
        e.target.value = '';
      }
    }
  };

  const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsImporting(true);
      try {
        const importedItems = await fileImportService.parseZipFile(e.target.files[0]);
        onImportFiles(importedItems);
      } catch (err) {
        console.error("ZIP import failed", err);
      } finally {
        setIsImporting(false);
        e.target.value = '';
      }
    }
  };

  const handleDownloadWorkspace = async () => {
    setIsZipping(true);
    setContextMenu(null);
    try {
      const zip = new JSZip();
      
      const addToZip = (parentId: string | null, folder: JSZip) => {
        const children = items.filter(i => i.parentId === parentId);
        children.forEach(item => {
          if (item.type === 'folder') {
            const newFolder = folder.folder(item.name);
            if (newFolder) addToZip(item.id, newFolder);
          } else {
            let content: string | Blob = item.content || '';
            if (typeof content === 'string' && content.startsWith('data:')) {
                const base64 = content.split(',')[1];
                if (base64) {
                    folder.file(item.name, base64, { base64: true });
                    return;
                }
            }
            folder.file(item.name, content);
          }
        });
      };

      addToZip(null, zip);
      
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'gemini-workspace.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Failed to zip workspace", e);
    } finally {
      setIsZipping(false);
    }
  };

  const handleDownloadItem = async (item: FileSystemItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setContextMenu(null);
    
    if (item.type === 'file') {
      let content = item.content || '';
      let blob: Blob;
      
      if (content.startsWith('data:')) {
          const byteString = atob(content.split(',')[1]);
          const mimeString = content.split(',')[0].split(':')[1].split(';')[0];
          const ab = new ArrayBuffer(byteString.length);
          const ia = new Uint8Array(ab);
          for (let i = 0; i < byteString.length; i++) {
              ia[i] = byteString.charCodeAt(i);
          }
          blob = new Blob([ab], { type: mimeString });
      } else {
          blob = new Blob([content], { type: 'text/plain' });
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else {
      const zip = new JSZip();
      const addToZip = (parentId: string | null, folder: JSZip) => {
        const children = items.filter(i => i.parentId === parentId);
        children.forEach(child => {
            if (child.type === 'folder') {
                const newFolder = folder.folder(child.name);
                if (newFolder) addToZip(child.id, newFolder);
            } else {
                let content: string | Blob = child.content || '';
                if (typeof content === 'string' && content.startsWith('data:')) {
                    const base64 = content.split(',')[1];
                    if (base64) {
                        folder.file(child.name, base64, { base64: true });
                        return;
                    }
                }
                folder.file(child.name, content);
            }
        });
      };
      
      addToZip(item.id, zip);
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${item.name}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const triggerUpload = (parentId: string | null) => {
    setCurrentUploadParent(parentId);
    fileInputRef.current?.click();
    setContextMenu(null);
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.setData('application/gsc-item-id', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, targetId: string | null) => {
    e.preventDefault();
    setDragOverId(targetId);
  };

  const handleDrop = (e: React.DragEvent, targetParentId: string | null) => {
    e.preventDefault();
    const itemId = e.dataTransfer.getData('application/gsc-item-id');
    if (itemId && itemId !== targetParentId) {
      onMoveItem(itemId, targetParentId);
    }
    setDraggedId(null);
    setDragOverId(null);
  };

  const renderTree = (parentId: string | null, level: number = 0) => {
    const children = items.filter(item => item.parentId === parentId);
    
    const sorted = [...children].sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    return (
      <>
        {sorted.map(item => {
          const isExpanded = expandedFolders.has(item.id);
          const isEditing = editingId === item.id;
          const isImage = /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(item.name);
          const isDragOver = dragOverId === item.id && item.type === 'folder';

          return (
            <div key={item.id} className="select-none">
              <div
                draggable
                onDragStart={(e) => handleDragStart(e, item.id)}
                onDragOver={(e) => item.type === 'folder' ? handleDragOver(e, item.id) : null}
                onDragLeave={() => setDragOverId(null)}
                onDrop={(e) => item.type === 'folder' ? handleDrop(e, item.id) : null}
                onClick={() => item.type === 'file' ? onSelectFile(item.id) : null}
                onContextMenu={(e) => handleContextMenu(e, item)}
                className={`group flex items-center gap-1.5 py-1 px-2 cursor-pointer transition-colors border-l-2 hover:bg-gray-200 dark:hover:bg-[#2a2d2e] ${
                  activeFileId === item.id && item.type === 'file' 
                    ? 'bg-blue-100 dark:bg-[#37373d] text-blue-800 dark:text-white border-blue-500 font-medium' 
                    : 'border-transparent text-gray-600 dark:text-[#858585]'
                } ${isDragOver ? 'bg-blue-500/10 dark:bg-blue-500/20' : ''}`}
                style={{ paddingLeft: `${level * 12 + 8}px` }}
              >
                {item.type === 'folder' ? (
                  <span onClick={(e) => toggleFolder(item.id, e)} className="p-0.5 hover:bg-gray-300 dark:hover:bg-[#3c3c3c] rounded text-gray-500 dark:text-[#c5c5c5]">
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </span>
                ) : (
                  <span className="w-4" />
                )}

                {item.type === 'folder' ? (
                  isExpanded ? <FolderOpen size={16} className="text-blue-300" /> : <Folder size={16} className="text-blue-400" />
                ) : isImage ? (
                  <ImagePlus size={16} className="text-emerald-400" />
                ) : (
                  <FileCode size={16} className={item.name.endsWith('.tsx') ? 'text-blue-400' : 'text-yellow-400'} />
                )}

                {isEditing ? (
                  <input
                    autoFocus
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onBlur={() => handleRenameSubmit(item.id)}
                    onKeyDown={(e) => e.key === 'Enter' && handleRenameSubmit(item.id)}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-white dark:bg-[#3c3c3c] text-gray-800 dark:text-white text-xs px-1 rounded outline-none border border-blue-500 w-full"
                  />
                ) : (
                  <>
                    <span className="text-[11px] font-mono truncate flex-grow text-gray-800 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white">{item.name}</span>
                    {item.gitStatus && (
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                        item.gitStatus === 'modified' ? 'bg-amber-500' :
                        item.gitStatus === 'added' ? 'bg-emerald-500' :
                        item.gitStatus === 'deleted' ? 'bg-rose-500' :
                        'bg-gray-400'
                      }`} title={`Git: ${item.gitStatus}`} />
                    )}
                    {item.type === 'file' && fileDiagnostics[item.id] > 0 && (
                      <span className="flex items-center justify-center bg-red-500/10 text-red-500 rounded-full px-1.5 py-0.5 text-[9px] font-bold min-w-[16px]">
                        {fileDiagnostics[item.id]}
                      </span>
                    )}
                  </>
                )}
              </div>
              {item.type === 'folder' && isExpanded && (
                <div className="flex flex-col">
                  {renderTree(item.id, level + 1)}
                </div>
              )}
            </div>
          );
        })}
      </>
    );
  };

  return (
    <div 
      className="flex flex-col h-full bg-gray-100 dark:bg-[#252526] relative"
      onDragOver={(e) => handleDragOver(e, null)}
      onDrop={(e) => handleDrop(e, null)}
      onContextMenu={(e) => handleContextMenu(e, null)}
    >
      <div className="flex flex-col gap-2 p-4 pb-2 border-b border-gray-200 dark:border-[#333]">
        <div className="flex items-center justify-between">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-[#969696] flex items-center gap-2">
            WORKSPACE {isImporting && <span className="text-blue-400 animate-pulse text-[9px]">(IMPORTING...)</span>}
            {isZipping && <span className="text-emerald-400 animate-pulse text-[9px]">(ZIPPING...)</span>}
          </h3>
          <div className="flex gap-0.5">
            <button onClick={() => onCreateItem('file', null)} className="p-1.5 text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-[#3c3c3c] rounded" title="New File">
              <FilePlus size={14} />
            </button>
            <button onClick={() => onCreateItem('folder', null)} className="p-1.5 text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-[#3c3c3c] rounded" title="New Folder">
              <FolderPlus size={14} />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 mt-2 pt-2 border-t border-gray-200 dark:border-[#333]">
           <button 
             onClick={handleDownloadWorkspace}
             disabled={isZipping}
             className="w-full bg-gray-200 dark:bg-[#37373d] hover:bg-gray-300 dark:hover:bg-[#444] text-gray-700 dark:text-[#cccccc] hover:text-gray-900 dark:hover:text-white py-1.5 rounded text-[10px] font-bold flex items-center justify-center gap-1.5 border border-gray-300 dark:border-[#444] transition-all disabled:opacity-50"
           >
              <Archive size={12} /> DOWNLOAD WORKSPACE (ZIP)
           </button>
           <div className="flex gap-2">
             <button 
               onClick={() => folderInputRef.current?.click()}
               className="flex-1 bg-gray-200 dark:bg-[#37373d] hover:bg-gray-300 dark:hover:bg-[#444] text-gray-700 dark:text-[#cccccc] hover:text-gray-900 dark:hover:text-white py-1.5 rounded text-[10px] font-bold flex items-center justify-center gap-1.5 border border-gray-300 dark:border-[#444] transition-all"
             >
                <FolderInput size={12} /> OPEN FOLDER
             </button>
             <button 
               onClick={() => zipInputRef.current?.click()}
               className="flex-1 bg-gray-200 dark:bg-[#37373d] hover:bg-gray-300 dark:hover:bg-[#444] text-gray-700 dark:text-[#cccccc] hover:text-gray-900 dark:hover:text-white py-1.5 rounded text-[10px] font-bold flex items-center justify-center gap-1.5 border border-gray-300 dark:border-[#444] transition-all"
             >
                <FileArchive size={12} /> IMPORT ZIP
             </button>
           </div>
           <button 
             onClick={onAnalyzeRepo}
             className="w-full bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 hover:text-white py-1.5 rounded text-[10px] font-bold flex items-center justify-center gap-1.5 border border-indigo-500/30 transition-all shadow-sm"
           >
              <ScanSearch size={12} /> ANALYZE REPOSITORY
           </button>
        </div>
      </div>

      <div className="flex-grow overflow-y-auto custom-scrollbar py-2">
        {renderTree(null)}
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div 
            className="fixed z-50 bg-gray-100 dark:bg-[#252526] border border-gray-300 dark:border-[#454545] rounded-lg shadow-2xl py-1 min-w-[160px] animate-in fade-in zoom-in-95 duration-100"
            style={{ top: contextMenu.y, left: contextMenu.x }}
            onClick={(e) => e.stopPropagation()}
        >
            {contextMenu.item ? (
                <>
                    {contextMenu.item.type === 'folder' && (
                        <>
                            <button onClick={() => { onCreateItem('file', contextMenu.item!.id); setContextMenu(null); }} className="w-full text-left px-3 py-1.5 text-[11px] text-gray-700 dark:text-[#cccccc] hover:bg-blue-500 dark:hover:bg-[#007acc] hover:text-white flex items-center gap-2">
                                <FilePlus size={12} /> New File
                            </button>
                            <button onClick={() => { onCreateItem('folder', contextMenu.item!.id); setContextMenu(null); }} className="w-full text-left px-3 py-1.5 text-[11px] text-gray-700 dark:text-[#cccccc] hover:bg-blue-500 dark:hover:bg-[#007acc] hover:text-white flex items-center gap-2">
                                <FolderPlus size={12} /> New Folder
                            </button>
                             <button onClick={() => triggerUpload(contextMenu.item!.id)} className="w-full text-left px-3 py-1.5 text-[11px] text-gray-700 dark:text-[#cccccc] hover:bg-blue-500 dark:hover:bg-[#007acc] hover:text-white flex items-center gap-2">
                                <Upload size={12} /> Upload Asset
                            </button>
                            <div className="h-px bg-[#454545] my-1" />
                        </>
                    )}
                    <button onClick={() => startRename(contextMenu.item!)} className="w-full text-left px-3 py-1.5 text-[11px] text-gray-700 dark:text-[#cccccc] hover:bg-blue-500 dark:hover:bg-[#007acc] hover:text-white flex items-center gap-2">
                        <Edit2 size={12} /> Rename
                    </button>
                    <button onClick={() => {
                        const getPath = (id: string): string => {
                            const item = items.find(i => i.id === id);
                            if (!item) return '';
                            if (!item.parentId) return item.name;
                            return `${getPath(item.parentId)}/${item.name}`;
                        };
                        const path = getPath(contextMenu.item!.id);
                        navigator.clipboard.writeText(path);
                        setContextMenu(null);
                    }} className="w-full text-left px-3 py-1.5 text-[11px] text-gray-700 dark:text-[#cccccc] hover:bg-blue-500 dark:hover:bg-[#007acc] hover:text-white flex items-center gap-2">
                        <Copy size={12} /> Copy Path
                    </button>
                    <button onClick={() => handleDownloadItem(contextMenu.item!)} className="w-full text-left px-3 py-1.5 text-[11px] text-gray-700 dark:text-[#cccccc] hover:bg-blue-500 dark:hover:bg-[#007acc] hover:text-white flex items-center gap-2">
                        <Download size={12} /> Download {contextMenu.item.type === 'folder' ? 'Zip' : ''}
                    </button>
                    <div className="h-px bg-gray-200 dark:bg-[#454545] my-1" />
                    <button onClick={() => { onDeleteItem(contextMenu.item!.id); setContextMenu(null); }} className="w-full text-left px-3 py-1.5 text-[11px] text-red-500 dark:text-red-400 hover:bg-red-500 hover:text-white flex items-center gap-2">
                        <Trash2 size={12} /> Delete
                    </button>
                </>
            ) : (
                <>
                     <button onClick={() => { onCreateItem('file', null); setContextMenu(null); }} className="w-full text-left px-3 py-1.5 text-[11px] text-gray-700 dark:text-[#cccccc] hover:bg-blue-500 dark:hover:bg-[#007acc] hover:text-white flex items-center gap-2">
                        <FilePlus size={12} /> New Root File
                    </button>
                    <button onClick={() => { onCreateItem('folder', null); setContextMenu(null); }} className="w-full text-left px-3 py-1.5 text-[11px] text-gray-700 dark:text-[#cccccc] hover:bg-blue-500 dark:hover:bg-[#007acc] hover:text-white flex items-center gap-2">
                        <FolderPlus size={12} /> New Root Folder
                    </button>
                    <div className="h-px bg-[#454545] my-1" />
                    <button onClick={handleDownloadWorkspace} className="w-full text-left px-3 py-1.5 text-[11px] text-gray-700 dark:text-[#cccccc] hover:bg-blue-500 dark:hover:bg-[#007acc] hover:text-white flex items-center gap-2">
                        <Archive size={12} /> Download Workspace
                    </button>
                </>
            )}
        </div>
      )}
      
      {/* Hidden Inputs */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        className="hidden" 
        accept="image/*" 
      />
      
      <input
        type="file"
        ref={folderInputRef}
        onChange={handleFolderUpload}
        className="hidden"
        // @ts-ignore
        webkitdirectory="" 
        directory="" 
        multiple
      />

      <input
        type="file"
        ref={zipInputRef}
        onChange={handleZipUpload}
        className="hidden"
        accept=".zip"
      />
    </div>
  );
};

export default FileExplorer;
