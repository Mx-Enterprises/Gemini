import React from 'react';

export default function DistributionPanel() {
  return (
    <div className="h-full p-4 text-white">
      <h2 className="text-xl font-bold mb-4">Distribution</h2>
      <div className="space-y-4">
        <div className="bg-[#2b2b2b] p-4 rounded">
          <h3 className="font-bold mb-2">Builds</h3>
          <p className="text-gray-400">No active builds.</p>
        </div>
        <div className="bg-[#2b2b2b] p-4 rounded">
          <h3 className="font-bold mb-2">Deployments</h3>
          <p className="text-gray-400">No active deployments.</p>
        </div>
      </div>
    </div>
  );
}
