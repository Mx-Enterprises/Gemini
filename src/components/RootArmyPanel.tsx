import React from 'react';

export default function RootArmyPanel({ currentPersona }: { currentPersona: string }) {
  return (
    <div className="h-full p-4 text-white">
      <h2 className="text-xl font-bold mb-4">Root Army ({currentPersona})</h2>
      <div className="space-y-4">
        <div className="bg-[#2b2b2b] p-4 rounded">
          <h3 className="font-bold mb-2">Command Center</h3>
          <p className="text-gray-400">Ready for orders.</p>
        </div>
      </div>
    </div>
  );
}
