import React from 'react';
import { Info, X } from 'lucide-react';

export const HELP_CONTENT: Record<string, { title: string; description: string; prompts: string[] }> = {
  explorer: {
    title: 'File Explorer',
    description: 'Manage your project files and folders. You can create, rename, delete, and move files here.',
    prompts: [
      'Click a file to open it in the editor.',
      'Right-click for context menu actions (simulated).',
      'Drag and drop to move files (if enabled).'
    ]
  },
  search: {
    title: 'Search',
    description: 'Search across your entire project codebase.',
    prompts: [
      'Enter a keyword to find matching files.',
      'Click a result to jump to that file.'
    ]
  },
  memory: {
    title: 'Memory Bank',
    description: 'View and manage the AI\'s long-term memory and context.',
    prompts: [
      'Review stored memories.',
      'Clear specific context items.'
    ]
  },
  generator: {
    title: 'Generator',
    description: 'Generate code, components, and assets using AI templates.',
    prompts: [
      'Select a template.',
      'Customize generation parameters.'
    ]
  },
  boardroom: {
    title: 'Boardroom',
    description: 'Simulate executive decision-making with AI personas.',
    prompts: [
      'Propose a strategic initiative.',
      'Review quarterly goals.'
    ]
  },
  problems: {
    title: 'Problems',
    description: 'View linting errors, warnings, and other issues in your code.',
    prompts: [
      'Click an issue to jump to the line of code.',
      'Fix issues to ensure code quality.'
    ]
  },
  transcription: {
    title: 'Transcription',
    description: 'Convert audio to text using Gemini.',
    prompts: [
      'Upload an audio file to transcribe.',
      'Use the microphone to record live audio.'
    ]
  },
  dashboard: {
    title: 'Project Dashboard',
    description: 'Overview of your project status, active tasks, and system health.',
    prompts: [
      'Review recent activity.',
      'Check system status indicators.'
    ]
  },
  ai: {
    title: 'AI Chat',
    description: 'Chat with Gemini to generate code, ask questions, and get help.',
    prompts: [
      'Ask: "Create a React component for a login form."',
      'Ask: "Explain the code in the current file."',
      'Ask: "Refactor this function to be more efficient."'
    ]
  },
  web: {
    title: 'Web Search',
    description: 'Search the web for documentation, libraries, and solutions.',
    prompts: [
      'Search for "React hooks documentation".',
      'Find "npm packages for data visualization".'
    ]
  },
  image: {
    title: 'Image Editor',
    description: 'Generate and edit images using AI.',
    prompts: [
      'Describe an image to generate it.',
      'Upload an image to edit or analyze.'
    ]
  },
  army: {
    title: 'One Man Army',
    description: 'Manage autonomous agents to perform complex tasks.',
    prompts: [
      'Assign a task to an agent.',
      'Monitor agent progress.'
    ]
  },
  business: {
    title: 'Business Suite',
    description: 'Manage business aspects like marketing, legal, and finance.',
    prompts: [
      'Draft a marketing plan.',
      'Review legal documents.'
    ]
  },
  blueprint: {
    title: 'Blueprint',
    description: 'Visual architecture and component mapping.',
    prompts: [
      'View the dependency graph.',
      'Plan new architectural modules.'
    ]
  },
  marketing: {
    title: 'Marketing',
    description: 'Plan and execute marketing campaigns.',
    prompts: [
      'Generate social media posts.',
      'Analyze campaign performance.'
    ]
  },
  war_room: {
    title: 'War Room',
    description: 'High-level strategic planning and crisis management.',
    prompts: [
      'Set strategic goals.',
      'Resolve critical blockers.'
    ]
  },
  orchestrator: {
    title: 'Orchestrator',
    description: 'Coordinate workflows between different services and agents.',
    prompts: [
      'Define a new workflow.',
      'Monitor service health.'
    ]
  },
  auditor: {
    title: 'Auditor',
    description: 'Security and performance auditing of your codebase.',
    prompts: [
      'Run a security scan.',
      'Check for performance bottlenecks.'
    ]
  },
  lsp_inspector: {
    title: 'LSP Inspector',
    description: 'Inspect Language Server Protocol data for the current file.',
    prompts: [
      'View syntax tree (AST).',
      'Check semantic tokens.'
    ]
  },
  voice: {
    title: 'Voice Kernel',
    description: 'Voice-controlled interface for the IDE.',
    prompts: [
      'Say "Open file App.tsx".',
      'Say "Run tests".'
    ]
  },
  root_army: {
    title: 'Root Army',
    description: 'Command center for the root persona agents.',
    prompts: [
      'Direct root-level agents.',
      'Oversee global operations.'
    ]
  }
};

interface HelpOverlayProps {
  panelId: string;
  onClose: () => void;
}

export function HelpOverlay({ panelId, onClose }: HelpOverlayProps) {
  const content = HELP_CONTENT[panelId];

  if (!content) return null;

  return (
    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-[60] flex items-center justify-center p-8 animate-in fade-in duration-200">
      <div className="bg-[#1e1e1e] border border-[#3e3e42] rounded-xl shadow-2xl max-w-lg w-full overflow-hidden relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <X size={20} />
        </button>
        
        <div className="p-6">
          <div className="flex items-center gap-3 mb-4 text-blue-400">
            <Info size={24} />
            <h2 className="text-xl font-bold tracking-tight">{content.title}</h2>
          </div>
          
          <p className="text-gray-300 mb-6 leading-relaxed">
            {content.description}
          </p>
          
          <div className="bg-[#252526] rounded-lg p-4 border border-[#333]">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">Suggested Actions</h3>
            <ul className="space-y-2">
              {content.prompts.map((prompt, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                  <span className="text-blue-500 mt-1">•</span>
                  <span>{prompt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        
        <div className="bg-[#252526] p-4 border-t border-[#3e3e42] flex justify-end">
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-md text-sm font-medium transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
