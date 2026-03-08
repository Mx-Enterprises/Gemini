import React from 'react';
import { ChatPersona, VoiceCommand } from '../types';
import { Mic, MicOff, Command, Navigation, FileSearch } from 'lucide-react';

interface VoiceKernelProps {
  persona: ChatPersona;
  onCommand?: (command: VoiceCommand) => void;
}

export default function VoiceKernel({ persona, onCommand }: VoiceKernelProps) {
  const [isListening, setIsListening] = React.useState(false);

  const toggleListening = () => {
    setIsListening(!isListening);
    // In a real implementation, this would start/stop the Live API session
  };

  const simulateCommand = (type: string, action: string, target?: string) => {
    if (onCommand) {
      onCommand({ type, action, target });
    }
  };

  return (
    <div className="h-full flex flex-col items-center justify-center text-white p-6">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold mb-2">Voice Kernel</h2>
        <p className="text-gray-400 mb-4">Persona: <span className="text-blue-400 capitalize">{persona}</span></p>
        
        <button 
          onClick={toggleListening}
          className={`p-4 rounded-full transition-all duration-300 ${
            isListening 
              ? 'bg-red-500/20 text-red-400 shadow-[0_0_30px_rgba(239,68,68,0.3)]' 
              : 'bg-white/5 text-gray-400 hover:bg-white/10'
          }`}
        >
          {isListening ? <MicOff size={32} /> : <Mic size={32} />}
        </button>
        <p className="mt-4 text-sm text-gray-500">
          {isListening ? 'Listening...' : 'Click to start listening'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 w-full max-w-md">
        <p className="text-xs text-gray-500 uppercase tracking-wider mb-2 text-center">Simulate Voice Commands</p>
        
        <button 
          onClick={() => simulateCommand('UI', 'open_command_palette')}
          className="flex items-center gap-3 p-3 bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-left"
        >
          <Command size={18} className="text-purple-400" />
          <div>
            <div className="text-sm font-medium">Open Command Palette</div>
            <div className="text-xs text-gray-500">"Open command palette"</div>
          </div>
        </button>

        <button 
          onClick={() => simulateCommand('NAVIGATE', 'navigate', 'dashboard')}
          className="flex items-center gap-3 p-3 bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-left"
        >
          <Navigation size={18} className="text-blue-400" />
          <div>
            <div className="text-sm font-medium">Navigate to Dashboard</div>
            <div className="text-xs text-gray-500">"Go to dashboard"</div>
          </div>
        </button>

        <button 
          onClick={() => simulateCommand('FILE', 'search')}
          className="flex items-center gap-3 p-3 bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-left"
        >
          <FileSearch size={18} className="text-green-400" />
          <div>
            <div className="text-sm font-medium">Search Files</div>
            <div className="text-xs text-gray-500">"Search for files"</div>
          </div>
        </button>

        <button 
          onClick={() => simulateCommand('EDITOR', 'insert_snippet', 'react_fc')}
          className="flex items-center gap-3 p-3 bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-left"
        >
          <Command size={18} className="text-orange-400" />
          <div>
            <div className="text-sm font-medium">Insert Snippet</div>
            <div className="text-xs text-gray-500">"Insert React Component"</div>
          </div>
        </button>
      </div>
    </div>
  );
}
