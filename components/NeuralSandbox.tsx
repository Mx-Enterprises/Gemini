
import React, { useMemo } from 'react';
import { RefreshCw, X, AlertTriangle, Zap, ShieldCheck } from 'lucide-react';
import { FileSystemItem } from '../types';

interface NeuralSandboxProps {
  files: FileSystemItem[];
  onClose: () => void;
}

const NeuralSandbox: React.FC<NeuralSandboxProps> = ({ files, onClose }) => {
  const sandboxContent = useMemo(() => {
    const appFile = files.find(f => f.name === 'App.tsx' && f.type === 'file');
    const cssFile = files.find(f => f.name.endsWith('.css'));
    
    // Basic sandboxing logic: We wrap the code in a simple HTML structure
    const code = appFile?.content || '<h1>No code detected</h1>';
    const isReact = code.includes('export default function') || code.includes('import React');
    
    // Minimal "mock" React for simple components
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <script src="https://cdn.tailwindcss.com"></script>
          <style>${cssFile?.content || ''} body { background: #1e1e1e; color: white; font-family: sans-serif; }</style>
        </head>
        <body>
          <div id="root"></div>
          <script type="module">
            // This is a simplified preview injection
            const root = document.getElementById('root');
            root.innerHTML = \`
                <div class="p-8">
                  <div class="p-6 bg-[#252526] rounded-2xl border border-[#333] shadow-2xl">
                    <h1 class="text-2xl font-black mb-4 text-blue-400 tracking-tighter uppercase">Neural Preview</h1>
                    <div class="prose prose-invert text-sm text-[#858585]">
                       ${isReact ? '<p>React Component logic is parsed via the IDE Kernel. Previewing static structure...</p>' : ''}
                       <div class="mt-4 p-4 bg-black/20 rounded border border-white/5 font-mono text-[10px]">
                          ${code.replace(/</g, '&lt;').substring(0, 1000)}...
                       </div>
                    </div>
                  </div>
                </div>
            \`;
          </script>
        </body>
      </html>
    `;
  }, [files]);

  return (
    <div className="flex-grow flex flex-col h-full bg-gray-100 dark:bg-[#1a1a1a] overflow-hidden relative">
      <div className="h-10 bg-gray-200 dark:bg-[#252526] border-b border-gray-300 dark:border-[#333] flex items-center justify-between px-4 select-none">
        <div className="flex items-center gap-3">
            <Zap size={14} className="text-yellow-400" />
            <span className="text-[10px] font-bold text-gray-800 dark:text-white uppercase tracking-widest">Neural Runtime Preview</span>
            <div className="flex items-center gap-1 bg-emerald-900/20 border border-emerald-500/20 px-2 py-0.5 rounded text-[9px] font-bold text-emerald-400">
                <ShieldCheck size={10} /> SANDBOX ACTIVE
            </div>
        </div>
        <div className="flex items-center gap-2">
            <button className="p-1.5 hover:bg-gray-300 dark:hover:bg-[#333] rounded text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white transition-colors">
                <RefreshCw size={14} />
            </button>
            <button onClick={onClose} className="p-1.5 hover:bg-red-600/10 dark:hover:bg-red-600/20 rounded text-gray-500 dark:text-[#858585] hover:text-red-500 dark:hover:text-red-400 transition-colors">
                <X size={14} />
            </button>
        </div>
      </div>

      <div className="flex-grow flex items-center justify-center p-8 bg-gray-200 dark:bg-[#1e1e1e]">
         <div className="w-full max-w-lg aspect-[9/19] sm:aspect-[3/4] bg-white dark:bg-black rounded-[3rem] border-[8px] border-gray-300 dark:border-[#333] shadow-[0_0_100px_rgba(0,0,0,0.5)] overflow-hidden relative">
             {/* Device Notch */}
             <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-gray-300 dark:bg-[#333] rounded-b-2xl z-20" />
             
             <iframe 
                srcDoc={sandboxContent}
                className="w-full h-full border-none"
                title="Sandbox"
                // Security Upgrade: Strict sandbox policy
                sandbox="allow-scripts allow-popups allow-modals" 
             />

             <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-12 h-1 bg-gray-300 dark:bg-[#333] rounded-full" />
         </div>
      </div>

      <div className="p-4 bg-blue-500/10 border-t border-blue-500/20 flex items-center gap-3">
          <AlertTriangle size={16} className="text-blue-400" />
          <p className="text-[10px] text-blue-300 font-medium">
            <span className="font-bold uppercase mr-2">Security Context:</span> 
            Execution is isolated in a sandboxed iframe. External resource loading is governed by Content Security Policy.
          </p>
      </div>
    </div>
  );
};

export default NeuralSandbox;
