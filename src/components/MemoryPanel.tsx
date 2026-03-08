import React from 'react';

export default function MemoryPanel() {
  return (
    <div className="h-full p-4 text-white">
      <h2 className="text-xl font-bold mb-4">Memory</h2>
      <div className="space-y-4">
        <div className="bg-[#2b2b2b] p-4 rounded">
          <h3 className="font-bold mb-2">Short-term Memory</h3>
          <p className="text-gray-400">No active context.</p>
        </div>
        <div className="bg-[#2b2b2b] p-4 rounded">
          <h3 className="font-bold mb-2">Long-term Memory</h3>
          <p className="text-gray-400">No stored memories.</p>
        </div>
      </div>
    </div>
  );
}
