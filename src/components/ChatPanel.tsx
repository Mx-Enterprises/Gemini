import React, { useRef, useEffect, useState } from 'react';
import { Message, ChatPersona, File } from '../types';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Send, Sparkles, Bot, User, BrainCircuit, ChevronDown, Copy, Play, Mic, MicOff } from 'lucide-react';
import { geminiService } from '../services/geminiService';

const PERSONAS: Record<ChatPersona, { name: string; description: string }> = {
  root: { name: 'Root', description: 'The core orchestrator. Direct, concise, and authoritative.' },
  engineer: { name: 'Engineer', description: 'Technical, analytical, focuses on code quality and architecture.' },
  sales: { name: 'Sales', description: 'Persuasive, customer-focused, emphasizes value proposition.' },
  hacker: { name: 'Hacker', description: 'Unconventional, security-focused, finds workarounds and exploits.' },
  architect: { name: 'Architect', description: 'High-level thinker, focuses on scalability, patterns, and system design.' },
  hr: { name: 'HR Manager', description: 'Handles payroll, stock management, team morale, and organizational structure.' },
  secretary: { name: 'Secretary', description: 'Personal assistant. Organizes tasks, schedules, and manages daily operations.' },
  legal: { name: 'Legal Counsel', description: 'Expert in global law. Focuses on compliance, risk mitigation, and staying under the radar.' },
  tax: { name: 'Tax Agent', description: 'Superstar accountant. Knows global tax codes, maximizes offsets, and minimizes liabilities.' }
};

interface ChatPanelProps {
  messages: Message[];
  setMessages: (m: Message[]) => void;
  persona: ChatPersona;
  setPersona: (p: ChatPersona) => void;
  mode: string;
  setMode: (m: string) => void;
  isThinking: boolean;
  setIsThinking: (t: boolean) => void;
  input: string;
  setInput: (i: string) => void;
  projectFiles: File[];
  onApplyCode: (code: string) => void;
}

export default function ChatPanel({ messages, setMessages, input, setInput, setIsThinking, isThinking, persona, setPersona, projectFiles, onApplyCode }: ChatPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [isLiveSessionActive, setIsLiveSessionActive] = useState(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  useEffect(() => {
    return () => {
      if (isLiveSessionActive) {
        geminiService.stopLiveSession();
      }
    };
  }, [isLiveSessionActive]);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const newMessage: Message = { 
      role: 'user', 
      content: input, 
      timestamp: Date.now(), 
      id: Date.now().toString() 
    };
    
    setMessages([...messages, newMessage]);
    const currentInput = input;
    setInput('');
    setIsThinking(true);
    
    try {
      const response = await geminiService.generateContent(currentInput, persona, projectFiles);
      
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: response, 
        timestamp: Date.now(), 
        id: Date.now().toString() 
      }]);
    } catch (error) {
      console.error("Error generating content:", error);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "I encountered an error while processing your request.", 
        timestamp: Date.now(), 
        id: Date.now().toString() 
      }]);
    } finally {
      setIsThinking(false);
    }
  };

  const toggleLiveSession = async () => {
    if (isLiveSessionActive) {
      geminiService.stopLiveSession();
      setIsLiveSessionActive(false);
    } else {
      try {
        setIsLiveSessionActive(true);
        await geminiService.startLiveSession(
          persona,
          (msg) => {
            setMessages(prev => {
              // Append to the last message if it's from the assistant and within a short timeframe, otherwise create new
              const lastMessage = prev[prev.length - 1];
              if (lastMessage && lastMessage.role === 'assistant' && Date.now() - lastMessage.timestamp < 5000) {
                const newMessages = [...prev];
                newMessages[newMessages.length - 1] = {
                  ...lastMessage,
                  content: lastMessage.content + " " + msg,
                  timestamp: Date.now()
                };
                return newMessages;
              } else {
                return [...prev, {
                  role: 'assistant',
                  content: msg,
                  timestamp: Date.now(),
                  id: Date.now().toString()
                }];
              }
            });
          },
          (err) => {
            console.error("Live session error:", err);
            setIsLiveSessionActive(false);
          },
          () => {
            setIsLiveSessionActive(false);
          }
        );
      } catch (error) {
        console.error("Failed to start live session:", error);
        setIsLiveSessionActive(false);
        setMessages(prev => [...prev, { 
          role: 'assistant', 
          content: "Failed to start voice session. Please check your microphone permissions and API key.", 
          timestamp: Date.now(), 
          id: Date.now().toString() 
        }]);
      }
    }
  };

  const CodeBlock = ({ inline, className, children, ...props }: React.HTMLAttributes<HTMLElement> & { inline?: boolean }) => {
    const match = /language-(\w+)/.exec(className || '');
    const codeString = String(children).replace(/\n$/, '');
    
    if (!inline && match) {
      return (
        <div className="relative group mt-4 mb-4 rounded-md overflow-hidden border border-[#3e3e42]">
          <div className="flex items-center justify-between px-3 py-1.5 bg-[#1e1e1e] border-b border-[#3e3e42]">
            <span className="text-xs text-gray-400 font-mono">{match[1]}</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigator.clipboard.writeText(codeString)}
                className="p-1 text-gray-400 hover:text-white hover:bg-[#2b2b2b] rounded transition-colors"
                title="Copy code"
              >
                <Copy size={14} />
              </button>
              <button
                onClick={() => onApplyCode(codeString)}
                className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 hover:text-blue-300 rounded transition-colors"
                title="Apply to current file"
              >
                <Play size={12} />
                <span>Apply</span>
              </button>
            </div>
          </div>
          <div className="p-3 bg-[#0d0d0d] overflow-x-auto">
            <code className={className} {...props}>
              {children}
            </code>
          </div>
        </div>
      );
    }
    return <code className="bg-[#1e1e1e] px-1.5 py-0.5 rounded text-blue-300 text-[0.9em]" {...props}>{children}</code>;
  };

  return (
    <div className="h-full flex flex-col bg-[#1e1e1e] text-[#cccccc] relative">
      <div className="p-3 border-b border-[#2b2b2b] flex items-center justify-between bg-[#252526]">
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <Bot size={16} className="text-purple-400" />
            <select
              value={persona}
              onChange={(e) => setPersona(e.target.value as ChatPersona)}
              className="bg-transparent text-sm font-semibold text-white focus:outline-none appearance-none cursor-pointer"
            >
              {Object.entries(PERSONAS).map(([key, p]) => (
                <option key={key} value={key} className="bg-[#1e1e1e] text-white">
                  {p.name} Persona
                </option>
              ))}
            </select>
            <ChevronDown size={14} className="text-gray-500 pointer-events-none -ml-1" />
          </div>
          <p className="text-[10px] text-gray-400 mt-1">{PERSONAS[persona].description}</p>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-blue-600' : 'bg-purple-600'}`}>
              {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
            </div>
            <div className={`max-w-[85%] p-3 rounded-lg text-sm leading-relaxed shadow-md ${
              msg.role === 'user' 
                ? 'bg-[#2b2d31] text-white border border-[#3e3e42]' 
                : 'bg-[#252526] text-gray-200 border border-[#3e3e42]'
            }`}>
              <div className="markdown-body">
                <Markdown 
                  remarkPlugins={[remarkGfm]}
                  components={{ code: CodeBlock as React.ElementType }}
                >
                  {msg.content}
                </Markdown>
              </div>
            </div>
          </div>
        ))}
        
        {isThinking && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-purple-600/50 flex items-center justify-center flex-shrink-0 animate-pulse">
              <BrainCircuit size={16} className="text-white" />
            </div>
            <div className="bg-[#252526] border border-[#3e3e42] p-3 rounded-lg flex items-center gap-2">
              <Sparkles size={14} className="text-purple-400 animate-spin-slow" />
              <span className="text-xs text-gray-400 italic">Thinking...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      
      <div className="p-4 bg-[#1e1e1e] border-t border-[#2b2b2b]">
        <div className="relative">
          <textarea 
            value={input} 
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            className="w-full bg-[#2b2b2b] border border-[#3e3e42] rounded-lg p-3 pr-20 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none custom-scrollbar"
            placeholder="Ask Gemini..." 
            rows={3}
          />
          <div className="absolute right-2 bottom-2 flex items-center gap-1">
            <button
              onClick={toggleLiveSession}
              className={`p-2 rounded-md transition-colors ${
                isLiveSessionActive 
                  ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse' 
                  : 'bg-[#3e3e42] hover:bg-[#4e4e52] text-gray-300'
              }`}
              title={isLiveSessionActive ? "Stop Voice Session" : "Start Voice Session"}
            >
              {isLiveSessionActive ? <MicOff size={16} /> : <Mic size={16} />}
            </button>
            <button 
              onClick={handleSend}
              disabled={!input.trim() || isThinking}
              className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
        <div className="mt-2 flex justify-between items-center text-[10px] text-gray-500">
          <span>Gemini 3.1 Pro Preview</span>
          <span>Markdown Supported</span>
        </div>
      </div>
    </div>
  );
}
