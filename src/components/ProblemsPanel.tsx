import React from 'react';

export default function ProblemsPanel() {
  return (
    <div className="h-full p-4 text-white">
      <h2 className="text-xl font-bold mb-4">Problems</h2>
      <div className="space-y-4">
        <div className="bg-[#2b2b2b] p-4 rounded">
          <h3 className="font-bold mb-2">Errors</h3>
          <p className="text-gray-400">No errors found.</p>
        </div>
        <div className="bg-[#2b2b2b] p-4 rounded">
          <h3 className="font-bold mb-2">Warnings</h3>
          <p className="text-gray-400">No warnings found.</p>
        </div>
      </div>
    </div>
  );
}
