
import { GoogleGenAI, Type, HarmCategory, HarmBlockThreshold } from "@google/genai";
import { OrchestrationTask, TaskOrchestration, ChatPersona, File } from "../types";
import { memoryService } from "./memoryService";
import { loggerService } from "./loggerService";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY as string });

const SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_CIVIC_INTEGRITY, threshold: HarmBlockThreshold.BLOCK_NONE }
];

export const orchestrationService = {
  
  /**
   * Decomposes a complex request into a structured set of tasks.
   */
  async decomposeRequest(request: string, contextFiles: File[]): Promise<OrchestrationTask[]> {
    const ai = getAI();
    const systemInstruction = memoryService.getSystemPrompt(contextFiles, 'architect');

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `
        GOAL: Break down the following complex request into a sequence of smaller, manageable sub-tasks.
        Each task should be assigned to the most suitable AI agent persona.
        
        USER REQUEST: "${request}"
        
        AVAILABLE PERSONAS:
        - engineer: Coding, implementation, debugging.
        - architect: System design, planning, structure.
        - hacker: Security, penetration testing, low-level optimization.
        - designer: UI/UX, visual elements, CSS.
        - tester: Quality assurance, unit tests, edge cases.
        - devops: Deployment, CI/CD, infrastructure.
        - product: Requirements, user stories, feature definition.
        - cfo: Budgeting, financial analysis, resource allocation.
        - legal: Compliance, licensing, privacy.
        - secretary: Documentation, scheduling, organization.
        
        INSTRUCTIONS:
        1. Return a JSON array of tasks.
        2. Each task must have: id, title, description, assignedPersona, and dependencies (array of task IDs).
        3. Ensure dependencies form a logical sequence (e.g., design before implementation).
        4. Be specific in descriptions.
      `,
      config: {
        systemInstruction: systemInstruction,
        safetySettings: SAFETY_SETTINGS,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              assignedPersona: { type: Type.STRING },
              dependencies: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ['id', 'title', 'description', 'assignedPersona', 'dependencies']
          }
        }
      }
    });

    try {
      const tasks = JSON.parse(response.text || "[]");
      return tasks.map((t: any) => ({
        ...t,
        status: 'pending'
      }));
    } catch (e) {
      loggerService.error('Orchestration', 'Failed to decompose request.');
      return [];
    }
  },

  /**
   * Executes a single task using the assigned persona.
   */
  async executeTask(task: OrchestrationTask, contextFiles: File[], previousResults: string): Promise<string> {
    const ai = getAI();
    const systemInstruction = memoryService.getSystemPrompt(contextFiles, task.assignedPersona);

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `
        TASK: ${task.title}
        DESCRIPTION: ${task.description}
        
        CONTEXT FROM PREVIOUS TASKS:
        ${previousResults}
        
        GOAL: Complete this specific task. Provide your output clearly.
        If the task requires code, provide functional code.
        If it requires a plan, provide a detailed plan.
      `,
      config: {
        systemInstruction: systemInstruction,
        safetySettings: SAFETY_SETTINGS
      }
    });

    return response.text || "No output generated.";
  },

  /**
   * Aggregates all task results into a final response.
   */
  async aggregateResults(request: string, tasks: OrchestrationTask[]): Promise<string> {
    const ai = getAI();
    const resultsSummary = tasks.map(t => `Task: ${t.title}\nAgent: ${t.assignedPersona}\nResult: ${t.result}`).join('\n\n---\n\n');

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `
        ORIGINAL REQUEST: "${request}"
        
        TASKS COMPLETED:
        ${resultsSummary}
        
        GOAL: Synthesize the results of all sub-tasks into a final, comprehensive response for the user.
        Ensure all parts of the original request are addressed.
      `,
      config: {
        safetySettings: SAFETY_SETTINGS
      }
    });

    return response.text || "Failed to aggregate results.";
  }
};
