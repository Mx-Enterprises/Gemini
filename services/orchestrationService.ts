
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
        
        AVAILABLE PERSONAS & SPECIALIZATIONS:
        - engineer (Weight: 10 for Code, 5 for Logic): Implementation, debugging, algorithms.
        - architect (Weight: 10 for Design, 8 for Logic): System structure, high-level planning.
        - hacker (Weight: 10 for Security, 7 for Optimization): Penetration testing, performance.
        - designer (Weight: 10 for UI/UX, 6 for CSS): Visuals, user experience.
        - tester (Weight: 10 for QA, 5 for Edge Cases): Unit tests, integration testing.
        - devops (Weight: 10 for Infrastructure, 6 for CI/CD): Deployment, automation.
        - product (Weight: 10 for Requirements, 7 for Strategy): User stories, feature roadmap.
        - cfo (Weight: 10 for Finance, 5 for Resources): Cost analysis, budgeting.
        - legal (Weight: 10 for Compliance, 4 for Privacy): Licensing, regulatory.
        - secretary (Weight: 10 for Admin, 3 for Docs): Documentation, organization.
        
        INSTRUCTIONS:
        1. Return a JSON array of tasks.
        2. Each task must have: id, title, description, assignedPersona, and dependencies (array of task IDs).
        3. Use the weights to assign the most suitable persona.
        4. Ensure dependencies form a logical Directed Acyclic Graph (DAG).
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
      model: 'gemini-3-pro-preview',
      contents: `
        ORIGINAL REQUEST: "${request}"
        
        TASKS COMPLETED:
        ${resultsSummary}
        
        GOAL: Synthesize the results of all sub-tasks into a final, comprehensive response for the user.
        Ensure all parts of the original request are addressed.
        Use markdown for formatting.
      `,
      config: {
        safetySettings: SAFETY_SETTINGS
      }
    });

    return response.text || "Failed to aggregate results.";
  }
};
