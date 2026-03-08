import React from 'react';

export default function NeuralSandbox({ onClose }: { onClose: () => void }) {
  return (
    <div className="h-full p-4 text-white">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">Neural Sandbox</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-white">Close</button>
      </div>
      <div className="bg-[#2b2b2b] p-4 rounded h-full">
        <p className="text-gray-400">Sandbox environment ready.</p>
      </div>
    </div>
  );
}
