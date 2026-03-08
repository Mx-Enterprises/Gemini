import React, { useState, useEffect } from 'react';
import { Box, Braces, Activity, MessageSquare, Filter } from 'lucide-react';
import { lspService, LspMessage } from '../services/lspService';

interface AstNode {
  type: string;
  start?: number;
  end?: number;
  body?: AstNode | AstNode[];
  source?: AstNode;
  specifiers?: AstNode[];
  id?: AstNode;
  argument?: AstNode;
  name?: string;
  value?: string;
  local?: AstNode;
  openingElement?: AstNode;
  children?: AstNode[];
}

export default function LspInspectorPanel() {
  const [mockAst, setMockAst] = useState<AstNode | null>(null);
  const [activeTab, setActiveTab] = useState<'ast' | 'tokens' | 'messages'>('messages');
  const [messages, setMessages] = useState<LspMessage[]>([]);
  const [filter, setFilter] = useState<'all' | 'request' | 'response' | 'notification'>('all');

  useEffect(() => {
    // Load initial messages
    setMessages(lspService.getMessages());

    // Listen for new messages
    const handleMessage = (msg: LspMessage) => {
      setMessages(prev => {
        const newMessages = [...prev, msg];
        if (newMessages.length > 100) newMessages.shift();
        return newMessages;
      });
    };

    lspService.on('message', handleMessage);

    // Simulate parsing AST
    const timer = setTimeout(() => {
      setMockAst({
        type: 'Program',
        start: 0,
        end: 150,
        body: [
          {
            type: 'ImportDeclaration',
            source: { type: 'Literal', value: 'react' },
            specifiers: [{ type: 'ImportDefaultSpecifier', local: { type: 'Identifier', name: 'React' } }]
          },
          {
            type: 'FunctionDeclaration',
            id: { type: 'Identifier', name: 'App' },
            body: {
              type: 'BlockStatement',
              body: [
                {
                  type: 'ReturnStatement',
                  argument: {
                    type: 'JSXElement',
                    openingElement: { name: { type: 'JSXIdentifier', name: 'div' } },
                    children: []
                  }
                }
              ]
            }
          }
        ]
      });
    }, 1000);
    
    return () => {
      clearTimeout(timer);
      lspService.off('message', handleMessage);
    };
  }, []);

  const renderAstNode = (node: AstNode, depth = 0) => {
    return (
      <div style={{ marginLeft: depth * 20 }} className="font-mono text-xs">
        <div className="flex items-center gap-2 text-blue-300 hover:bg-[#3e3e42] p-1 rounded cursor-pointer">
          <Box size={12} className="text-purple-400" />
          <span className="font-bold">{node.type}</span>
          {node.name && <span className="text-green-300">"{node.name}"</span>}
          {node.value && <span className="text-orange-300">"{node.value}"</span>}
        </div>
        {node.body && Array.isArray(node.body) && node.body.map((child: AstNode, i: number) => (
          <div key={i}>{renderAstNode(child, depth + 1)}</div>
        ))}
        {node.body && !Array.isArray(node.body) && renderAstNode(node.body, depth + 1)}
        {node.source && renderAstNode(node.source, depth + 1)}
        {node.specifiers && node.specifiers.map((s: AstNode, i: number) => <div key={i}>{renderAstNode(s, depth + 1)}</div>)}
        {node.id && renderAstNode(node.id, depth + 1)}
        {node.argument && renderAstNode(node.argument, depth + 1)}
      </div>
    );
  };

  const filteredMessages = messages.filter(m => filter === 'all' || m.type === filter);

  return (
    <div className="h-full flex flex-col bg-[#1e1e1e] text-[#cccccc]">
      <div className="p-4 border-b border-[#2b2b2b] flex justify-between items-center">
        <h2 className="text-sm font-bold tracking-widest uppercase flex items-center gap-2">
          <Activity size={16} className="text-blue-400" />
          LSP Inspector
        </h2>
        <div className="flex gap-2 text-xs">
          <button 
            onClick={() => setActiveTab('messages')}
            className={`px-2 py-1 rounded flex items-center gap-1 ${activeTab === 'messages' ? 'bg-blue-600 text-white' : 'bg-[#2b2b2b] hover:bg-[#3e3e42]'}`}
          >
            <MessageSquare size={12} /> Messages
          </button>
          <button 
            onClick={() => setActiveTab('ast')}
            className={`px-2 py-1 rounded ${activeTab === 'ast' ? 'bg-blue-600 text-white' : 'bg-[#2b2b2b] hover:bg-[#3e3e42]'}`}
          >
            AST
          </button>
          <button 
            onClick={() => setActiveTab('tokens')}
            className={`px-2 py-1 rounded ${activeTab === 'tokens' ? 'bg-blue-600 text-white' : 'bg-[#2b2b2b] hover:bg-[#3e3e42]'}`}
          >
            Tokens
          </button>
        </div>
      </div>
      
      {activeTab === 'messages' && (
        <div className="p-2 border-b border-[#2b2b2b] flex items-center gap-2 bg-[#252526]">
          <Filter size={14} className="text-gray-400" />
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value as 'all' | 'request' | 'response' | 'notification')}
            className="bg-[#1e1e1e] text-xs text-gray-300 border border-[#3e3e42] rounded px-2 py-1 outline-none focus:border-blue-500"
          >
            <option value="all">All Messages</option>
            <option value="request">Requests</option>
            <option value="response">Responses</option>
            <option value="notification">Notifications</option>
          </select>
          <span className="text-xs text-gray-500 ml-auto">{filteredMessages.length} messages</span>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {activeTab === 'messages' ? (
          <div className="space-y-3">
            {filteredMessages.length === 0 ? (
              <div className="text-center text-gray-500 text-xs mt-10">No messages found.</div>
            ) : (
              filteredMessages.map((msg) => (
                <div key={msg.id} className="bg-[#252526] border border-[#333] rounded overflow-hidden">
                  <div className={`px-3 py-1.5 text-xs font-bold flex justify-between items-center border-b border-[#333]
                    ${msg.type === 'request' ? 'bg-blue-900/20 text-blue-400' : 
                      msg.type === 'response' ? 'bg-green-900/20 text-green-400' : 
                      'bg-purple-900/20 text-purple-400'}`}
                  >
                    <span className="uppercase tracking-wider">{msg.type} {msg.method && `- ${msg.method}`}</span>
                    <span className="text-gray-500 font-mono">{new Date(msg.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <div className="p-3 overflow-x-auto">
                    <pre className="text-[10px] font-mono text-gray-300 m-0">
                      {JSON.stringify(msg.payload, null, 2)}
                    </pre>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : activeTab === 'ast' ? (
          mockAst ? (
            <div className="space-y-1">
              {renderAstNode(mockAst)}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500 gap-2">
              <Braces className="animate-spin" /> Parsing AST...
            </div>
          )
        ) : (
          <div className="space-y-2 font-mono text-xs">
            <div className="grid grid-cols-4 gap-2 font-bold text-gray-500 border-b border-[#333] pb-2">
              <span>Line</span><span>Char</span><span>Type</span><span>Token</span>
            </div>
            {[
              { l: 1, c: 0, t: 'Keyword', v: 'import' },
              { l: 1, c: 7, t: 'Identifier', v: 'React' },
              { l: 1, c: 13, t: 'Keyword', v: 'from' },
              { l: 1, c: 18, t: 'String', v: "'react'" },
              { l: 3, c: 0, t: 'Keyword', v: 'export' },
              { l: 3, c: 7, t: 'Keyword', v: 'default' },
              { l: 3, c: 15, t: 'Keyword', v: 'function' },
              { l: 3, c: 24, t: 'Function', v: 'App' },
            ].map((token, i) => (
              <div key={i} className="grid grid-cols-4 gap-2 hover:bg-[#2b2b2b] p-1 rounded cursor-pointer">
                <span className="text-gray-500">{token.l}</span>
                <span className="text-gray-500">{token.c}</span>
                <span className="text-blue-400">{token.t}</span>
                <span className="text-orange-300">{token.v}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
