import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, BookOpen, AlertTriangle, Check, Scale, Lock, Globe, Cpu } from 'lucide-react';

interface TermsOfServiceProps {
  onAccept: () => void;
}

export const TermsOfService: React.FC<TermsOfServiceProps> = ({ onAccept }) => {
  const [hasRead, setHasRead] = useState(false);
  const [canAccept, setCanAccept] = useState(false);

  // Simulate reading time or force scroll (simplified for now)
  useEffect(() => {
    const timer = setTimeout(() => setCanAccept(true), 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-zinc-900 border border-red-900/50 rounded-xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-6 border-b border-zinc-800 bg-zinc-900/50 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center text-red-500">
            <Scale size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white uppercase tracking-wider">End User License Agreement & Liability Waiver</h1>
            <p className="text-sm text-red-400 font-mono mt-1">CRITICAL: READ BEFORE INITIALIZING NEURAL SWARM PROTOCOL</p>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-zinc-300 text-sm leading-relaxed custom-scrollbar">
          
          <div className="p-4 bg-red-950/30 border border-red-900/50 rounded-lg text-red-200">
            <p className="font-bold mb-2 flex items-center gap-2">
              <AlertTriangle size={16} className="text-red-500" />
              WARNING: AUTONOMOUS AGENT DEPLOYMENT
            </p>
            <p className="text-xs">
              You are about to initialize an autonomous, multi-agent AI swarm ("Neural Swarm Protocol"). By proceeding, you acknowledge that this architecture presents significant operational, legal, and financial exposure. You hereby take ANY AND ALL responsibility for the use of this product at your sole discretion.
            </p>
          </div>

          <section>
            <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
              <ShieldCheck size={16} className="text-emerald-500" />
              1. Autonomous Agent Liability & "As-Is" Clause
            </h3>
            <p>
              The agents within this system are defined strictly as <strong>tools operating under your ultimate direction</strong>. The creators, developers, and affiliated entities of this software are granted an ironclad <strong>Limitation of Liability</strong>. 
            </p>
            <ul className="list-disc pl-5 space-y-1 mt-2 text-zinc-400 text-xs">
              <li>You are solely responsible for any financial loss, copyright infringement, or security breach resulting from agent decisions.</li>
              <li>The burden of supervision shifts entirely to you, the user.</li>
              <li>The "Root Override" mechanism exists to prove that the human operator always retains final say and ultimate liability.</li>
              <li>The software is provided strictly "AS-IS" without warranties of any kind.</li>
            </ul>
          </section>

          <section>
            <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
              <Lock size={16} className="text-blue-500" />
              2. Global Blackboard & Data Privacy (GDPR/CCPA)
            </h3>
            <p>
              This protocol utilizes a "Global Blackboard" where high-level state is posted and readable by all agents. 
            </p>
            <ul className="list-disc pl-5 space-y-1 mt-2 text-zinc-400 text-xs">
              <li><strong>Data Sanitization:</strong> You are responsible for ensuring no Personally Identifiable Information (PII), proprietary source code, or sensitive financial data is placed on the Global Blackboard without strict sanitization.</li>
              <li><strong>Explicit Consent:</strong> By using this system, you grant explicit consent for agent sub-routines to process data and transmit it to external APIs as required to complete your tasks.</li>
              <li>You agree to indemnify the creators against any GDPR, CCPA, or other privacy law violations resulting from your data inputs.</li>
            </ul>
          </section>

          <section>
            <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
              <Globe size={16} className="text-amber-500" />
              3. Financial Authorization Waiver (Contract Net Protocol)
            </h3>
            <p>
              The system utilizes a bidding system based on confidence scores. If you utilize this OS to manage external financial transactions, marketing spends, or resource allocation:
            </p>
            <ul className="list-disc pl-5 space-y-1 mt-2 text-zinc-400 text-xs">
              <li>You acknowledge that hallucinations in the scoring algorithm could lead to misallocated funds.</li>
              <li>You agree to implement hard, un-overrideable spending limits at the Root Kernel level.</li>
              <li><strong>Waiver:</strong> You acknowledge that the entity/creators are NOT responsible for misallocated funds, overbidding, or financial damages due to agent behaviors.</li>
            </ul>
          </section>

          <section>
            <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
              <Cpu size={16} className="text-purple-500" />
              4. Service Level Agreement (SLA) Exclusion
            </h3>
            <p>
              Conflict resolution relies on a "Jury Cluster" of agents. 
            </p>
            <ul className="list-disc pl-5 space-y-1 mt-2 text-zinc-400 text-xs">
              <li>We do <strong>NOT</strong> guarantee uptime or operational continuity for complex agent consensus.</li>
              <li>This is experimental technology. If jury agents hallucinate or enter a cyclical logic loop causing a system stall, we are not liable for any resulting measurable damages (loss of revenue, missed deadlines).</li>
            </ul>
          </section>

          <section>
            <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
              <BookOpen size={16} className="text-cyan-500" />
              5. Third-Party IP Infringement Indemnification
            </h3>
            <p>
              Agents may pass code ASTs and large datasets via direct peer-to-peer mesh and pull from external sources.
            </p>
            <ul className="list-disc pl-5 space-y-1 mt-2 text-zinc-400 text-xs">
              <li>You are mandated to perform internal compliance checks. Before any task is marked RESOLVED, you must ensure the output is scrubbed against known open-source licenses.</li>
              <li><strong>Indemnification:</strong> You explicitly indemnify and hold harmless the entity/creators against any and all copyright claims, GPL-infections, or IP infringement arising from user-directed agent outputs.</li>
            </ul>
          </section>
          
          <div className="p-4 bg-zinc-800/50 rounded-lg border border-zinc-700/50 mt-4">
            <p className="text-xs text-zinc-400 italic">
              By checking the box below and clicking "I Accept Full Liability", you legally bind yourself to these terms, acknowledging the experimental nature of the Neural Swarm Protocol and shifting all liability of output and operation to yourself as the end-user.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-zinc-800 bg-zinc-900/50 flex flex-col sm:flex-row items-center justify-between gap-4">
          <label className="flex items-center gap-3 cursor-pointer group">
            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${hasRead ? 'bg-red-600 border-red-600 text-white' : 'border-zinc-600 group-hover:border-zinc-500'}`}>
              {hasRead && <Check size={12} />}
            </div>
            <input 
              type="checkbox" 
              className="hidden" 
              checked={hasRead} 
              onChange={(e) => setHasRead(e.target.checked)} 
            />
            <span className="text-sm font-bold text-zinc-300 group-hover:text-white transition-colors">
              I have read the EULA and accept FULL liability.
            </span>
          </label>

          <button
            onClick={onAccept}
            disabled={!hasRead || !canAccept}
            className={`px-6 py-2.5 rounded-lg font-bold text-sm transition-all flex items-center gap-2 uppercase tracking-wider
              ${hasRead && canAccept 
                ? 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-500/20' 
                : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
              }`}
          >
            Initialize Swarm
          </button>
        </div>
      </motion.div>
    </div>
  );
};
