import React from 'react';

export default function KernelAuditor({ persona }: { persona: string }) {
  return (
    <div className="h-full p-4 text-white">
      <h2 className="text-xl font-bold mb-4">Kernel Auditor ({persona})</h2>
      <div className="space-y-4">
        <div className="bg-[#2b2b2b] p-4 rounded">
          <h3 className="font-bold mb-2">Logs</h3>
          <p className="text-gray-400">No logs available.</p>
        </div>
        <div className="bg-[#2b2b2b] p-4 rounded">
          <h3 className="font-bold mb-2">Security</h3>
          <p className="text-gray-400">System secure.</p>
        </div>
      </div>
    </div>
  );
}
