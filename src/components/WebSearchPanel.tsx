import React from 'react';

export default function WebSearchPanel() {
  return (
    <div className="h-full p-4 text-white">
      <h2 className="text-xl font-bold mb-4">Web Search</h2>
      <input type="text" placeholder="Search the web..." className="w-full p-2 bg-[#2b2b2b] border border-[#3e3e42] rounded text-white" />
      <div className="mt-4">
        <p className="text-gray-400">No results found.</p>
      </div>
    </div>
  );
}
