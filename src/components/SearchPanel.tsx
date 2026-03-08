import React from 'react';
import { FileSystemItem } from '../types';

export default function SearchPanel({ files, onSelectMatch }: { files: FileSystemItem[], onSelectMatch: (id: string) => void }) {
  return (
    <div className="h-full p-4 text-white">
      <h2 className="text-xl font-bold mb-4">Search</h2>
      <input type="text" placeholder="Search files..." className="w-full p-2 bg-[#2b2b2b] border border-[#3e3e42] rounded text-white" />
      <div className="mt-4 space-y-2">
        {files.map(file => (
          <div key={file.id} onClick={() => onSelectMatch(file.id)} className="p-2 bg-[#2b2b2b] rounded cursor-pointer hover:bg-[#3e3e42]">
            {file.name}
          </div>
        ))}
      </div>
    </div>
  );
}
