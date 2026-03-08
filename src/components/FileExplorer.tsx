import React, { useState } from 'react';
import { FileSystemItem } from '../types';
import { ChevronRight, ChevronDown, File as FileIcon, Folder, FolderPlus, FilePlus, Trash2, Edit2, Upload, Activity } from 'lucide-react';

interface FileExplorerProps {
  items: FileSystemItem[];
  activeFileId: string | null;
  diagnostics?: Record<string, number>;
  onSelectFile: (id: string) => void;
  onCreateItem: (type: 'file' | 'folder', parentId: string | null) => void;
  onDeleteItem: (id: string) => void;
  onRenameItem: (id: string, newName: string) => void;
  onUploadAsset: (name: string, content: string, parentId: string | null) => void;
  onMoveItem: (itemId: string, newParentId: string | null) => void;
  onImportFiles: (items: FileSystemItem[]) => void;
  onAnalyzeRepo: () => void;
}

const FileTreeItem = ({ 
  item, 
  depth = 0, 
  files, 
  activeFileId, 
  diagnostics,
  onSelect, 
  onToggleFolder, 
  onDelete,
  onRename,
  onMove,
  onCreate,
  onUploadAsset,
  expandedFolders 
}: { 
  item: FileSystemItem, 
  depth: number, 
  files: FileSystemItem[], 
  activeFileId: string | null, 
  diagnostics?: Record<string, number>,
  onSelect: (id: string) => void, 
  onToggleFolder: (id: string) => void, 
  onDelete: (id: string) => void,
  onRename: (id: string, newName: string) => void,
  onMove: (itemId: string, newParentId: string | null) => void,
  onCreate: (type: 'file' | 'folder', parentId: string | null) => void,
  onUploadAsset: (name: string, content: string, parentId: string | null) => void,
  expandedFolders: Set<string> 
}) => {
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(item.name);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showContextMenu, setShowContextMenu] = useState<{x: number, y: number} | null>(null);
  
  const isExpanded = expandedFolders.has(item.id);
  const children = files.filter(f => f.parentId === item.id);
  const diagnosticCount = diagnostics?.[item.id] || 0;

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('itemId', item.id);
    e.stopPropagation();
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (item.type === 'folder') {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const draggedItemId = e.dataTransfer.getData('itemId');
    if (draggedItemId && draggedItemId !== item.id) {
      if (item.type === 'folder') {
        onMove(draggedItemId, item.id);
      }
    }
  };

  const handleRenameSubmit = () => {
    if (renameValue.trim() && renameValue !== item.name) {
      onRename(item.id, renameValue);
    }
    setIsRenaming(false);
  };

  const getGitStatusColor = (status?: string) => {
    switch (status) {
      case 'modified': return 'text-yellow-400';
      case 'untracked': return 'text-green-400';
      case 'added': return 'text-green-400';
      default: return 'text-gray-300';
    }
  };

  return (
    <>
      <div 
        className={`group flex items-center gap-1 py-1 px-2 cursor-pointer hover:bg-[#2a2d2e] transition-colors ${activeFileId === item.id ? 'bg-[#37373d]' : ''} ${isDragOver ? 'bg-[#094771]/50 outline outline-1 outline-blue-500' : ''}`}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={() => item.type === 'folder' ? onToggleFolder(item.id) : onSelect(item.id)}
        onDoubleClick={() => setIsRenaming(true)}
        draggable
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setShowContextMenu({ x: e.clientX, y: e.clientY });
        }}
      >
        {item.type === 'folder' && (
          <span className="text-gray-500">
            {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </span>
        )}
        
        {item.type === 'folder' ? (
          <Folder size={14} className="text-blue-400 shrink-0" />
        ) : (
          <div className="relative shrink-0">
             <FileIcon size={14} className={`${getGitStatusColor(item.gitStatus)}`} />
             {item.gitStatus && (
                <div className={`absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full border border-[#1e1e1e] ${
                    item.gitStatus === 'modified' ? 'bg-yellow-400' : 
                    item.gitStatus === 'untracked' ? 'bg-green-400' : 
                    item.gitStatus === 'added' ? 'bg-green-400' : ''
                }`} />
             )}
          </div>
        )}

        {isRenaming ? (
          <input
            type="text"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onBlur={handleRenameSubmit}
            onKeyDown={(e) => e.key === 'Enter' && handleRenameSubmit()}
            className="bg-[#1e1e1e] text-white border border-blue-500 text-sm px-1 py-0.5 w-full focus:outline-none"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className={`text-sm truncate flex-1 ${item.gitStatus === 'modified' ? 'text-yellow-200' : item.gitStatus === 'untracked' ? 'text-green-200' : 'text-gray-300'}`}>
            {item.name}
            {item.gitStatus && <span className="ml-2 text-[9px] opacity-50 uppercase tracking-tighter">{item.gitStatus[0]}</span>}
          </span>
        )}
        
        {diagnosticCount > 0 && (
          <span className="bg-red-500 text-white text-[9px] font-bold rounded-full px-1.5 min-w-[16px] h-4 flex items-center justify-center ml-2">
            {diagnosticCount}
          </span>
        )}

        <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 ml-auto">
           <button 
            onClick={(e) => { e.stopPropagation(); setIsRenaming(true); }}
            className="p-1 hover:text-blue-400 transition-colors"
            title="Rename"
          >
            <Edit2 size={10} />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
            className="p-1 hover:text-red-400 transition-colors"
            title="Delete"
          >
            <Trash2 size={10} />
          </button>
        </div>
      </div>
      
      {showContextMenu && (
        <>
            <div className="fixed inset-0 z-40" onClick={() => setShowContextMenu(null)} />
            <div 
                className="fixed z-50 bg-[#252526] border border-[#454545] shadow-xl rounded py-1 min-w-[120px]"
                style={{ top: showContextMenu.y, left: showContextMenu.x }}
                onClick={(e) => e.stopPropagation()}
            >
                <div 
                    className="px-3 py-1 hover:bg-[#094771] cursor-pointer text-xs text-white"
                    onClick={() => { setIsRenaming(true); setShowContextMenu(null); }}
                >
                    Rename
                </div>
                <div 
                    className="px-3 py-1 hover:bg-[#094771] cursor-pointer text-xs text-red-400"
                    onClick={() => { onDelete(item.id); setShowContextMenu(null); }}
                >
                    Delete
                </div>
                {item.type === 'folder' && (
                    <>
                        <div className="border-t border-[#454545] my-1" />
                        <div 
                            className="px-3 py-1 hover:bg-[#094771] cursor-pointer text-xs text-white"
                            onClick={() => { onCreate('file', item.id); setShowContextMenu(null); }}
                        >
                            New File
                        </div>
                        <div 
                            className="px-3 py-1 hover:bg-[#094771] cursor-pointer text-xs text-white"
                            onClick={() => { onCreate('folder', item.id); setShowContextMenu(null); }}
                        >
                            New Folder
                        </div>
                        <div 
                            className="px-3 py-1 hover:bg-[#094771] cursor-pointer text-xs text-white"
                            onClick={() => { 
                                // Trigger asset upload
                                const input = document.createElement('input');
                                input.type = 'file';
                                input.accept = 'image/*';
                                input.onchange = (e) => {
                                    const file = (e.target as HTMLInputElement).files?.[0];
                                    if (file) {
                                        const reader = new FileReader();
                                        reader.onload = (e) => {
                                            const content = e.target?.result as string;
                                            onUploadAsset(file.name, content, item.id);
                                        };
                                        reader.readAsDataURL(file);
                                    }
                                };
                                input.click();
                                setShowContextMenu(null); 
                            }}
                        >
                            Upload Asset
                        </div>
                    </>
                )}
            </div>
        </>
      )}

      {isExpanded && children.map(child => (
        <FileTreeItem 
          key={child.id} 
          item={child} 
          depth={depth + 1} 
          files={files} 
          activeFileId={activeFileId} 
          diagnostics={diagnostics}
          onSelect={onSelect} 
          onToggleFolder={onToggleFolder} 
          onDelete={onDelete}
          onRename={onRename}
          onMove={onMove}
          onCreate={onCreate}
          onUploadAsset={onUploadAsset}
          expandedFolders={expandedFolders} 
        />
      ))}
    </>
  );
};

export default function FileExplorer({ items, activeFileId, diagnostics, onSelectFile, onCreateItem, onDeleteItem, onRenameItem, onUploadAsset, onMoveItem, onImportFiles, onAnalyzeRepo }: FileExplorerProps) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['root_src']));

  const toggleFolder = (id: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedFolders(newExpanded);
  };

  const rootItems = items.filter(i => i.parentId === null);

  const handleDropOnRoot = (e: React.DragEvent) => {
    e.preventDefault();
    const draggedItemId = e.dataTransfer.getData('itemId');
    if (draggedItemId) {
        // Move to root
        onMoveItem(draggedItemId, null);
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newItems: FileSystemItem[] = [];
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        newItems.push({
          id: Math.random().toString(36).substr(2, 9),
          name: file.name,
          type: 'file',
          parentId: null, // Import to root for now
          content,
          language: file.name.split('.').pop() || 'txt',
          gitStatus: 'untracked'
        });
        
        if (newItems.length === files.length) {
          onImportFiles(newItems);
        }
      };
      reader.readAsText(file);
    });
  };

  return (
    <div className="h-full flex flex-col text-sm bg-[#1e1e1e] border-r border-[#2b2b2b]" onDragOver={(e) => e.preventDefault()} onDrop={handleDropOnRoot}>
      <div className="p-3 font-bold text-xs tracking-widest text-[#888] flex justify-between items-center border-b border-[#2b2b2b] bg-[#252526]">
        <span>EXPLORER</span>
        <div className="flex gap-1">
          <button onClick={onAnalyzeRepo} className="p-1 hover:bg-[#3e3e42] rounded text-gray-400 hover:text-white" title="Analyze Repo"><Activity size={14} /></button>
          <button onClick={() => document.getElementById('file-import')?.click()} className="p-1 hover:bg-[#3e3e42] rounded text-gray-400 hover:text-white" title="Import Files"><Upload size={14} /></button>
          <button onClick={() => onCreateItem('file', null)} className="p-1 hover:bg-[#3e3e42] rounded text-gray-400 hover:text-white" title="New File"><FilePlus size={14} /></button>
          <button onClick={() => onCreateItem('folder', null)} className="p-1 hover:bg-[#3e3e42] rounded text-gray-400 hover:text-white" title="New Folder"><FolderPlus size={14} /></button>
          <input type="file" id="file-import" multiple className="hidden" onChange={handleImport} />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto py-2 custom-scrollbar">
        {rootItems.map(item => (
          <FileTreeItem 
            key={item.id} 
            item={item} 
            depth={0} 
            files={items} 
            activeFileId={activeFileId} 
            diagnostics={diagnostics}
            onSelect={onSelectFile} 
            onToggleFolder={toggleFolder} 
            onDelete={onDeleteItem}
            onRename={onRenameItem}
            onMove={onMoveItem}
            onCreate={onCreateItem}
            onUploadAsset={onUploadAsset}
            expandedFolders={expandedFolders} 
          />
        ))}
        {rootItems.length === 0 && (
            <div className="p-4 text-center text-gray-500 text-xs italic">
                Workspace empty.
            </div>
        )}
      </div>
    </div>
  );
}
