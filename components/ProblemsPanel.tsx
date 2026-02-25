import React from 'react';
import { AlertTriangle, Info, XCircle } from 'lucide-react';

const ProblemsPanel: React.FC = () => {
  const problems = [
    {
      file: 'services/geminiService.ts',
      line: 42,
      severity: 'error',
      message: "'gemini' is not defined.",
    },
    {
      file: 'components/Editor.tsx',
      line: 121,
      severity: 'warning',
      message: "'value' is declared but its value is never read.",
    },
    {
      file: 'App.tsx',
      line: 89,
      severity: 'info',
      message: 'Consider using a more specific type than `any`.',
    },
  ];

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#252526] p-4">
      <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-[#969696] mb-4">Problems ({problems.length})</h2>
      <div className="flex-grow overflow-y-auto custom-scrollbar">
        {problems.map((p, i) => (
          <div key={i} className="mb-3 pb-3 border-b border-gray-200 dark:border-[#333]">
            <div className="flex items-center gap-2 mb-1">
              {p.severity === 'error' && <XCircle size={14} className="text-red-500" />}
              {p.severity === 'warning' && <AlertTriangle size={14} className="text-yellow-500" />}
              {p.severity === 'info' && <Info size={14} className="text-blue-500" />}
              <span className="text-xs font-medium text-gray-800 dark:text-[#d4d4d4]">{p.file} <span className="text-gray-500 dark:text-[#858585]">({p.line})</span></span>
            </div>
            <p className="text-[11px] text-gray-600 dark:text-[#969696] pl-6">{p.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProblemsPanel;
