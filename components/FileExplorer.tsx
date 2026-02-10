
import React, { useState, useRef } from 'react';
import { Folder, FolderOpen, File as FileIcon, FileCode, Plus, Trash2, Edit2, ChevronRight, ChevronDown, FolderPlus, FilePlus, ImagePlus, Upload } from 'lucide-react';
import { FileSystemItem } from '../types';

interface FileExplorerProps {
  items: FileSystemItem[];
  activeFileId: string | null;
  onSelectFile: (id: string) => void;
  onCreateItem: (type: 'file' | 'folder', parentId: string | null) => void;
  onDeleteItem: (id: string) => void;
  onRenameItem: (id: string, newName: string) => void;
  onUploadAsset: (name: string, content: string, parentId: string | null) => void;
  onMoveItem: (itemId: string, newParentId: string | null) => void;
}

const FileExplorer: React.FC<FileExplorerProps> = ({
  items,
  activeFileId,
  onSelectFile,
  onCreateItem,
  onDeleteItem,
  onRenameItem,
  onUploadAsset,
  onMoveItem
}) => {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['root', 'f1']));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentUploadParent, setCurrentUploadParent] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const toggleFolder = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = new Set(expandedFolders);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedFolders(next);
  };

  const startRename = (item: FileSystemItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(item.id);
    setEditName(item.name);
  };

  const handleRenameSubmit = (id: string) => {
    if (editName.trim()) {
      onRenameItem(id, editName.trim());
    }
    setEditingId(null);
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
  };

  const triggerUpload = (parentId: string | null) => {
    setCurrentUploadParent(parentId);
    fileInputRef.current?.click();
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
                className={`group flex items-center gap-1.5 py-1 px-2 cursor-pointer transition-colors border-l-2 hover:bg-[#2a2d2e] ${
                  activeFileId === item.id && item.type === 'file' 
                    ? 'bg-[#37373d] text-white border-blue-500 font-medium' 
                    : 'border-transparent text-[#858585]'
                } ${isDragOver ? 'bg-blue-500/20' : ''}`}
                style={{ paddingLeft: `${level * 12 + 8}px` }}
              >
                {item.type === 'folder' ? (
                  <span onClick={(e) => toggleFolder(item.id, e)} className="p-0.5 hover:bg-[#3c3c3c] rounded text-[#c5c5c5]">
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
                    className="bg-[#3c3c3c] text-white text-xs px-1 rounded outline-none border border-blue-500 w-full"
                  />
                ) : (
                  <span className="text-[11px] font-mono truncate flex-grow">{item.name}</span>
                )}

                {!isEditing && (
                  <div className="hidden group-hover:flex items-center gap-1 opacity-60">
                    {item.type === 'folder' && (
                      <>
                        <button onClick={(e) => { e.stopPropagation(); onCreateItem('file', item.id); }} className="hover:text-white" title="New File">
                          <FilePlus size={12} />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); triggerUpload(item.id); }} className="hover:text-white" title="Upload Asset to Folder">
                          <Upload size={12} />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); onCreateItem('folder', item.id); }} className="hover:text-white" title="New Folder">
                          <FolderPlus size={12} />
                        </button>
                      </>
                    )}
                    <button onClick={(e) => startRename(item, e)} className="hover:text-white" title="Rename">
                      <Edit2 size={12} />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); onDeleteItem(item.id); }} className="hover:text-red-400" title="Delete">
                      <Trash2 size={12} />
                    </button>
                  </div>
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
      className="flex flex-col h-full bg-[#252526]"
      onDragOver={(e) => handleDragOver(e, null)}
      onDrop={(e) => handleDrop(e, null)}
    >
      <div className="flex items-center justify-between p-4 pb-2">
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#969696] flex items-center gap-2">
          EXPLORER
        </h3>
        <div className="flex gap-0.5">
          <button onClick={() => onCreateItem('file', null)} className="p-1.5 text-[#858585] hover:text-white hover:bg-[#3c3c3c] rounded" title="New File">
            <FilePlus size={14} />
          </button>
          <button onClick={() => triggerUpload(null)} className="p-1.5 text-[#858585] hover:text-white hover:bg-[#3c3c3c] rounded" title="Upload Image/Asset">
            <Upload size={14} />
          </button>
          <button onClick={() => onCreateItem('folder', null)} className="p-1.5 text-[#858585] hover:text-white hover:bg-[#3c3c3c] rounded" title="New Folder">
            <FolderPlus size={14} />
          </button>
        </div>
      </div>
      <div className="flex-grow overflow-y-auto custom-scrollbar py-2">
        {renderTree(null)}
      </div>
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        className="hidden" 
        accept="image/*" 
      />
    </div>
  );
};

export default FileExplorer;
