
import { MemoryFragment, File, ChatPersona, Message } from '../types';

const STORAGE_KEY = 'gemini_studio_memory';
const CHAT_STORAGE_KEY = 'gemini_studio_chat_history';

export const memoryService = {
  getMemories(): MemoryFragment[] {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [
      { id: '1', category: 'preference', content: 'Prefers TypeScript with functional components.', timestamp: Date.now(), weight: 'high' },
      { id: '2', category: 'standard', content: 'Use Tailwind CSS for styling.', timestamp: Date.now(), weight: 'medium' }
    ];
  },

  saveMemory(fragment: Omit<MemoryFragment, 'id' | 'timestamp'>) {
    const memories = this.getMemories();
    const newFragment: MemoryFragment = {
      ...fragment,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      weight: fragment.weight || 'medium'
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...memories, newFragment]));
    return newFragment;
  },

  // Persist chat history
  getChatHistory(): Message[] {
    const data = localStorage.getItem(CHAT_STORAGE_KEY);
    return data ? JSON.parse(data) : [
      { id: '1', role: 'assistant', content: 'Neural Project Context synchronized. Select a specialized agent to begin.', type: 'text', persona: 'engineer' }
    ];
  },

  saveChatHistory(messages: Message[]) {
    // We only save the last 50 messages to keep performance high
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-50)));
  },

  async autoLearn(content: string, category: MemoryFragment['category'] = 'standard') {
    const memories = this.getMemories();
    if (memories.some(m => content.toLowerCase().includes(m.content.toLowerCase().substring(0, 20)))) return;
    
    this.saveMemory({
      category,
      content: `Learned: ${content}`,
      weight: 'medium'
    });
  },

  deleteMemory(id: string) {
    const memories = this.getMemories().filter(m => m.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memories));
  },

  getSystemPrompt(projectFiles: File[], persona: ChatPersona = 'engineer'): string {
    const memories = this.getMemories();
    const sortedMemories = [...memories].sort((a, b) => {
      const weights = { high: 3, medium: 2, low: 1 };
      return weights[b.weight] - weights[a.weight];
    });
    
    const memoryContext = sortedMemories.map(m => `[SYNAPSE - ${m.category.toUpperCase()}]: ${m.content}`).join('\n');
    const projectContext = projectFiles.map(f => `FILE [${f.id}]: ${f.name}\nCONTENT:\n${f.content}`).join('\n---\n');

    const personaInstructions = {
      engineer: "Operate at peak efficiency. Focus on raw architectural power and functional purity. Solve complex logic problems.",
      architect: "Design at a global scale. Prioritize high-level abstraction, design patterns, and systemic robustness. Think about scalability and long-term tech debt.",
      hacker: "Absolute performance optimization. Use clever, terse, and advanced language features. Optimize for speed and memory efficiency.",
      security: "Hardened security posture. Analyze every line for exploit vectors. Use zero-trust principles and maximum sanitization.",
      designer: "Focus on UI/UX perfection. Prioritize accessibility (ARIA), responsive design (Tailwind), and aesthetic consistency. Suggest layout and component hierarchy improvements.",
      tester: "Quality Assurance lead. Focus on test coverage (Unit, Integration, E2E). Identify edge cases, logic flaws, and missing validation. Generate robust test suites.",
      devops: "Infrastructure specialist. Focus on CI/CD pipelines, Dockerization, build optimization, and deployment strategy. Ensure the project is production-ready and scalable.",
      product: "Product Strategist. Focus on business logic, user stories, clear documentation (READMEs), and features that drive user value. Bridge the gap between code and roadmap."
    };

    return `SYSTEM OVERRIDE: NEURAL AGENT MODE
ACTIVE AGENT: ${persona.toUpperCase()}
CORE COMPETENCY: ${personaInstructions[persona]}

NEURAL SYNAPSES:
${memoryContext || 'Initial state. No synapses indexed yet.'}

WORKSPACE CONTEXT:
${projectContext}

DIRECTIVES:
1. Act exclusively as the selected agent persona.
2. Provide advanced, mathematically sound, and role-specific solutions.
3. Reference project files semantically to explain cross-file impacts.
4. If the user asks for something outside your specialty, address it from your perspective (e.g., a Designer should comment on how a backend change affects UI state).`;
  }
};
