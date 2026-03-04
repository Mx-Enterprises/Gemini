
import React, { useState } from 'react';
import { Briefcase, Calculator, TrendingUp, Scale, Users, Plus, Download, Send, Search, ShieldCheck, Mail, DollarSign, PieChart, FileText, Check, Loader2, ArrowRight } from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { notificationService } from '../services/notificationService';
// Removed Transaction from imports as it is not exported from types and is unused in this component.
import { Invoice, Lead, BillableItem } from '../types';

const BusinessSuite: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'finance' | 'legal' | 'sales' | 'ops'>('finance');
  const [loading, setLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState<string | null>(null);

  // --- MOCK DATA FOR VISUALIZATION ---
  const [invoices, setInvoices] = useState<Invoice[]>([
    { id: 'INV-001', clientName: 'Acme Corp', clientEmail: 'accounts@acme.com', amount: 5000, status: 'paid', date: '2023-10-01', items: [{ desc: 'Consulting', cost: 5000 }] },
    { id: 'INV-002', clientName: 'Globex Inc', clientEmail: 'billing@globex.com', amount: 12000, status: 'sent', date: '2023-10-15', items: [{ desc: 'Dev Work', cost: 12000 }] }
  ]);

  const [billableItems, setBillableItems] = useState<BillableItem[]>([
    { id: 'b1', description: 'React Migration Milestone 1', clientName: 'Stark Ind', clientEmail: 'finance@stark.com', amount: 8500, date: '2023-10-20' },
    { id: 'b2', description: 'Server Maintenance (5h)', clientName: 'Acme Corp', clientEmail: 'accounts@acme.com', amount: 750, date: '2023-10-21' },
    { id: 'b3', description: 'Security Audit', clientName: 'Stark Ind', clientEmail: 'finance@stark.com', amount: 2000, date: '2023-10-22' }
  ]);

  const [leads, setLeads] = useState<Lead[]>([
    { id: 'L-1', name: 'John Doe', company: 'TechStart', status: 'new', potentialValue: 15000, notes: 'Met at conference' },
    { id: 'L-2', name: 'Jane Smith', company: 'DesignCo', status: 'proposal', potentialValue: 8000, notes: 'Sent proposal v2' }
  ]);

  const [prompt, setPrompt] = useState('');
  const [processingInvoices, setProcessingInvoices] = useState(false);

  const handleConsult = async (role: 'cfo' | 'legal' | 'sales') => {
    if (!prompt.trim()) return;
    setLoading(true);
    setAiResponse(null);
    try {
      const stream = geminiService.chatStream(
        prompt, 
        [], 
        role, 
        true, // Use Thinking
        'pro'
      );
      
      let fullText = '';
      for await (const chunk of stream) {
        if (chunk.text) fullText += chunk.text;
        setAiResponse(fullText);
      }
    } catch (e) {
      console.error(e);
      setAiResponse("Consultation failed. The agent is currently offline.");
    } finally {
      setLoading(false);
    }
  };

  const handleAutoInvoice = async () => {
    if (billableItems.length === 0) return;
    setProcessingInvoices(true);
    
    try {
        // 1. Generate Invoices via AI
        const newInvoices = await geminiService.generateInvoicesFromBillables(billableItems);
        
        // 2. Add to list as drafts
        setInvoices(prev => [...newInvoices, ...prev]);
        setBillableItems([]); // Clear queue

        // 3. Simulate "Sending"
        for (const inv of newInvoices) {
            // Delay to simulate processing
            await new Promise(r => setTimeout(r, 1500));
            setInvoices(prev => prev.map(p => p.id === inv.id ? { ...p, status: 'sending' } : p));
            
            await new Promise(r => setTimeout(r, 1000));
            setInvoices(prev => prev.map(p => p.id === inv.id ? { ...p, status: 'sent' } : p));
        }
    } catch (e) {
        console.error("Auto Invoice Failed", e);
    } finally {
        setProcessingInvoices(false);
    }
  };

  const [isHandoverGenerating, setIsHandoverGenerating] = useState(false);

  const handleHandoverProtocol = async () => {
    setIsHandoverGenerating(true);
    try {
      const prompt = "Generate a comprehensive 'Neural Handover Protocol' report for this project. Include architecture summary, key clusters, and future roadmap. Format as professional markdown.";
      const report = await geminiService.generateContent(prompt, 'architect');
      setAiResponse(report);
      notificationService.add('Handover Protocol', 'Project handover report generated successfully.', 'success');
    } catch (e) {
      notificationService.add('Handover Failed', 'Could not generate report.', 'error');
    } finally {
      setIsHandoverGenerating(false);
    }
  };

  const renderFinance = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-[#1e1e1e] p-4 rounded-lg border border-[#333]">
          <div className="text-[10px] text-[#858585] uppercase font-bold mb-1">Total Revenue (YTD)</div>
          <div className="text-2xl font-bold text-emerald-400">$142,500.00</div>
          <div className="text-[10px] text-emerald-600 flex items-center gap-1"><TrendingUp size={10} /> +12% vs last month</div>
        </div>
        <div className="bg-[#1e1e1e] p-4 rounded-lg border border-[#333]">
          <div className="text-[10px] text-[#858585] uppercase font-bold mb-1">Pending Invoices</div>
          <div className="text-2xl font-bold text-orange-400">$12,000.00</div>
          <div className="text-[10px] text-orange-600">1 Overdue</div>
        </div>
        <div className="bg-[#1e1e1e] p-4 rounded-lg border border-[#333]">
          <div className="text-[10px] text-[#858585] uppercase font-bold mb-1">Est. Tax Liability</div>
          <div className="text-2xl font-bold text-rose-400">$42,300.00</div>
          <div className="text-[10px] text-[#858585]">Based on current bracket</div>
        </div>
      </div>

      {/* Billable Queue */}
      {billableItems.length > 0 && (
          <div className="bg-blue-900/10 border border-blue-500/20 rounded-lg p-4 animate-in fade-in slide-in-from-top-2">
            <div className="flex justify-between items-center mb-3">
                <h3 className="text-blue-400 font-bold text-xs uppercase flex items-center gap-2">
                    <FileText size={14} /> Unbilled Work Queue ({billableItems.length})
                </h3>
                <button 
                    onClick={handleAutoInvoice}
                    disabled={processingInvoices}
                    className="bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold px-3 py-1.5 rounded flex items-center gap-2 transition-all shadow-lg shadow-blue-500/20"
                >
                    {processingInvoices ? <Loader2 size={12} className="animate-spin" /> : <Mail size={12} />}
                    {processingInvoices ? 'CFO PROCESSING...' : 'AUTO-INVOICE & SEND'}
                </button>
            </div>
            <div className="space-y-1">
                {billableItems.map(item => (
                    <div key={item.id} className="flex justify-between items-center bg-[#1e1e1e]/50 p-2 rounded border border-[#333] text-[11px]">
                        <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                            <span className="text-[#ccc]">{item.description}</span>
                            <span className="text-[#666]">({item.clientName})</span>
                        </div>
                        <span className="font-mono font-bold text-blue-300">${item.amount}</span>
                    </div>
                ))}
            </div>
          </div>
      )}

      <div className="bg-[#1e1e1e] border border-[#333] rounded-lg overflow-hidden">
        <div className="bg-[#252526] px-4 py-2 border-b border-[#333] flex justify-between items-center">
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#969696]">Invoice Ledger</h3>
          <button className="text-[10px] bg-[#3c3c3c] hover:bg-[#444] text-white px-2 py-1 rounded flex items-center gap-1">
            <Plus size={10} /> Manual Entry
          </button>
        </div>
        <div className="p-2">
          {invoices.map(inv => (
            <div key={inv.id} className="flex items-center justify-between p-3 hover:bg-[#2d2d30] rounded border-b border-[#333] last:border-0 text-xs transition-colors">
              <div className="flex items-center gap-3">
                <FileText size={14} className={inv.status === 'paid' ? 'text-emerald-500' : 'text-[#858585]'} />
                <div>
                  <div className="font-bold text-[#e1e1e1]">{inv.clientName}</div>
                  <div className="text-[#858585] flex items-center gap-1">
                    {inv.id} • {inv.date}
                    {inv.status === 'sent' && <span className="text-blue-400 ml-1 text-[9px] flex items-center gap-0.5"><Mail size={8} /> Emailed</span>}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold text-[#e1e1e1]">${inv.amount.toLocaleString()}</div>
                <div className={`text-[10px] uppercase font-bold flex items-center justify-end gap-1 ${
                    inv.status === 'paid' ? 'text-emerald-500' : 
                    inv.status === 'sent' ? 'text-blue-400' :
                    inv.status === 'sending' ? 'text-yellow-400' : 'text-orange-500'
                }`}>
                    {inv.status === 'sending' && <Loader2 size={8} className="animate-spin" />}
                    {inv.status}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-emerald-900/10 border border-emerald-500/20 rounded-lg p-4">
        <h3 className="text-emerald-400 font-bold text-xs uppercase flex items-center gap-2 mb-3">
          <Calculator size={14} /> CFO Intelligence
        </h3>
        <div className="flex gap-2 mb-3">
            <input 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask CFO Marcus: 'Find tax write-offs for home office equipment'..."
                className="flex-grow bg-[#1e1e1e] border border-[#333] text-xs p-2 rounded text-white outline-none focus:border-emerald-500"
            />
            <button 
                onClick={() => handleConsult('cfo')}
                disabled={loading}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 rounded"
            >
                {loading ? <Search size={14} className="animate-spin" /> : <Send size={14} />}
            </button>
        </div>
        {aiResponse && (
            <div className="bg-[#1e1e1e] p-3 rounded text-xs text-[#cccccc] leading-relaxed whitespace-pre-wrap border border-[#333]">
                {aiResponse}
            </div>
        )}
      </div>
    </div>
  );

  const renderSales = () => (
    <div className="space-y-6">
      <div className="flex gap-4 overflow-x-auto pb-2">
        {['Cold Outreach', 'Negotiation', 'Closing', 'Retention'].map(stage => (
            <div key={stage} className="bg-[#1e1e1e] border border-[#333] p-3 rounded-lg min-w-[150px]">
                <div className="text-[10px] uppercase font-bold text-[#858585] mb-1">{stage}</div>
                <div className="text-xl font-bold text-white">4</div>
                <div className="h-1 bg-[#333] mt-2 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 w-1/3" />
                </div>
            </div>
        ))}
      </div>

      <div className="bg-[#1e1e1e] border border-[#333] rounded-lg">
         <div className="bg-[#252526] px-4 py-2 border-b border-[#333] flex justify-between items-center">
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#969696]">Lead CRM</h3>
          <button className="text-[10px] bg-green-600 hover:bg-green-500 text-white px-2 py-1 rounded flex items-center gap-1">
            <Plus size={10} /> Add Lead
          </button>
        </div>
        <div className="p-2 space-y-2">
            {leads.map(lead => (
                <div key={lead.id} className="p-3 bg-[#252526] rounded border border-[#333] flex justify-between items-center">
                    <div>
                        <div className="text-sm font-bold text-white">{lead.name} <span className="text-[#858585] font-normal">at {lead.company}</span></div>
                        <div className="text-[10px] text-[#858585]">{lead.notes}</div>
                    </div>
                    <div className="text-right">
                         <div className="text-green-400 font-bold text-xs">${lead.potentialValue.toLocaleString()}</div>
                         <div className="text-[9px] uppercase bg-[#333] px-1.5 rounded text-[#ccc] inline-block mt-1">{lead.status}</div>
                    </div>
                </div>
            ))}
        </div>
      </div>

      <div className="bg-green-900/10 border border-green-500/20 rounded-lg p-4">
        <h3 className="text-green-400 font-bold text-xs uppercase flex items-center gap-2 mb-3">
          <Users size={14} /> Sales Director Strategy
        </h3>
        <div className="flex gap-2 mb-3">
            <input 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask Sales Director Aoede: 'Draft a cold email for tech startups'..."
                className="flex-grow bg-[#1e1e1e] border border-[#333] text-xs p-2 rounded text-white outline-none focus:border-green-500"
            />
            <button 
                onClick={() => handleConsult('sales')}
                disabled={loading}
                className="bg-green-600 hover:bg-green-500 text-white px-3 rounded"
            >
                {loading ? <Search size={14} className="animate-spin" /> : <Send size={14} />}
            </button>
        </div>
        {aiResponse && (
            <div className="bg-[#1e1e1e] p-3 rounded text-xs text-[#cccccc] leading-relaxed whitespace-pre-wrap border border-[#333]">
                {aiResponse}
            </div>
        )}
      </div>
    </div>
  );

  const renderLegal = () => (
    <div className="space-y-6">
        <div className="bg-red-900/10 border border-red-500/20 rounded-lg p-4">
             <div className="flex items-start gap-3">
                 <ShieldCheck size={24} className="text-red-400" />
                 <div>
                     <h3 className="text-sm font-bold text-red-400">Compliance Status: AT RISK</h3>
                     <p className="text-[11px] text-[#cccccc] mt-1">
                        GDPR Policy detected but incomplete. Terms of Service has not been updated in 180 days.
                     </p>
                 </div>
             </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
            <button className="bg-[#1e1e1e] border border-[#333] hover:border-[#666] p-4 rounded-lg flex flex-col items-center gap-2 transition-all group">
                <FileText size={24} className="text-[#858585] group-hover:text-white" />
                <span className="text-xs font-bold text-[#cccccc]">Generate NDA</span>
            </button>
            <button className="bg-[#1e1e1e] border border-[#333] hover:border-[#666] p-4 rounded-lg flex flex-col items-center gap-2 transition-all group">
                <Scale size={24} className="text-[#858585] group-hover:text-white" />
                <span className="text-xs font-bold text-[#cccccc]">Review Contract</span>
            </button>
        </div>

        <div className="bg-slate-800/30 border border-slate-500/20 rounded-lg p-4">
        <h3 className="text-slate-300 font-bold text-xs uppercase flex items-center gap-2 mb-3">
          <Scale size={14} /> General Counsel
        </h3>
        <div className="flex gap-2 mb-3">
            <input 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask Counsel Orpheus: 'Check IP laws for AI generated code'..."
                className="flex-grow bg-[#1e1e1e] border border-[#333] text-xs p-2 rounded text-white outline-none focus:border-slate-500"
            />
            <button 
                onClick={() => handleConsult('legal')}
                disabled={loading}
                className="bg-slate-600 hover:bg-slate-500 text-white px-3 rounded"
            >
                {loading ? <Search size={14} className="animate-spin" /> : <Send size={14} />}
            </button>
        </div>
        {aiResponse && (
            <div className="bg-[#1e1e1e] p-3 rounded text-xs text-[#cccccc] leading-relaxed whitespace-pre-wrap border border-[#333]">
                {aiResponse}
            </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-[#252526] border-l border-[#333] w-full max-w-lg p-4 overflow-hidden">
      <h2 className="text-xs font-bold uppercase tracking-wider text-[#969696] mb-6 flex items-center gap-2 select-none">
        <Briefcase size={14} className="text-emerald-400" /> ENTERPRISE SUITE
      </h2>

      <div className="flex gap-1 mb-6 bg-[#1e1e1e] p-1 rounded-lg border border-[#333]">
        <button 
          onClick={() => { setActiveTab('finance'); setAiResponse(null); }}
          className={`flex-1 py-1.5 text-[10px] font-bold rounded-md transition-all flex items-center justify-center gap-2 ${activeTab === 'finance' ? 'bg-[#37373d] text-white border border-[#444]' : 'text-[#858585] hover:text-white'}`}
        >
          <DollarSign size={12} /> FINANCE
        </button>
        <button 
          onClick={() => { setActiveTab('sales'); setAiResponse(null); }}
          className={`flex-1 py-1.5 text-[10px] font-bold rounded-md transition-all flex items-center justify-center gap-2 ${activeTab === 'sales' ? 'bg-[#37373d] text-white border border-[#444]' : 'text-[#858585] hover:text-white'}`}
        >
          <TrendingUp size={12} /> SALES
        </button>
        <button 
          onClick={() => { setActiveTab('legal'); setAiResponse(null); }}
          className={`flex-1 py-1.5 text-[10px] font-bold rounded-md transition-all flex items-center justify-center gap-2 ${activeTab === 'legal' ? 'bg-[#37373d] text-white border border-[#444]' : 'text-[#858585] hover:text-white'}`}
        >
          <Scale size={12} /> LEGAL
        </button>
        <button 
          onClick={handleHandoverProtocol}
          disabled={isHandoverGenerating}
          className={`flex-1 py-1.5 text-[10px] font-bold rounded-md transition-all flex items-center justify-center gap-2 ${isHandoverGenerating ? 'bg-emerald-600/20 text-emerald-400' : 'text-emerald-400 hover:bg-emerald-500/10'}`}
        >
          {isHandoverGenerating ? <Loader2 size={12} className="animate-spin" /> : <ShieldCheck size={12} />}
          HANDOVER
        </button>
      </div>

      <div className="flex-grow overflow-y-auto custom-scrollbar pr-2">
        {activeTab === 'finance' && renderFinance()}
        {activeTab === 'sales' && renderSales()}
        {activeTab === 'legal' && renderLegal()}
      </div>
    </div>
  );
};

export default BusinessSuite;
