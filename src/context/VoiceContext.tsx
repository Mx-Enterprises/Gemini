import React, { createContext, useContext, useState, ReactNode } from 'react';

interface VoiceCommand {
  type: string;
  target?: string;
  payload?: unknown;
}

interface VoiceContextType {
  lastCommand: VoiceCommand | null;
  setLastCommand: (command: VoiceCommand | null) => void;
  isListening: boolean;
  setIsListening: (listening: boolean) => void;
}

const VoiceContext = createContext<VoiceContextType | undefined>(undefined);

export const VoiceProvider = ({ children }: { children: ReactNode }) => {
  const [lastCommand, setLastCommand] = useState<VoiceCommand | null>(null);
  const [isListening, setIsListening] = useState(false);

  return (
    <VoiceContext.Provider value={{ lastCommand, setLastCommand, isListening, setIsListening }}>
      {children}
    </VoiceContext.Provider>
  );
};

export const useVoice = () => {
  const context = useContext(VoiceContext);
  if (!context) {
    throw new Error('useVoice must be used within a VoiceProvider');
  }
  return context;
};
