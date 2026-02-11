
import { GoogleGenAI, Type } from "@google/genai";
import { loggerService } from "./loggerService";
import { ArmyStep, File } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export const armyService = {
  
  /**
   * Step 1: Architect Plan
   * Generates a JSON list of files needed to solve the prompt.
   */
  async generatePlan(prompt: string, contextFiles: File[]): Promise<{ fileName: string; description: string; type: 'file' | 'folder' }[]> {
    const ai = getAI();
    const contextStr = contextFiles.map(f => `Existing File: ${f.name}`).join('\n');
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `
        ROLE: Senior System Architect.
        GOAL: Break down the user's request into a precise file structure.
        CONTEXT: 
        ${contextStr}
        
        USER REQUEST: "${prompt}"
        
        INSTRUCTIONS:
        1. Return ONLY a valid JSON array.
        2. Format: { "fileName": "path/to/file.ext", "description": "Technical requirements for this file", "type": "file" | "folder" }
        3. Do not include markdown code blocks. Just the raw JSON.
        4. Be comprehensive. Include necessary config files if needed.
      `,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              fileName: { type: Type.STRING },
              description: { type: Type.STRING },
              type: { type: Type.STRING }
            },
            required: ['fileName', 'description', 'type']
          }
        }
      }
    });

    try {
      const text = response.text || "[]";
      return JSON.parse(text);
    } catch (e) {
      loggerService.error('ArmyArchitect', 'Failed to parse architect plan.');
      return [];
    }
  },

  /**
   * Step 2: Engineer Implementation
   * Generates the code for a specific file based on the Architect's description.
   */
  async generateFileContent(
    fileName: string, 
    description: string, 
    originalPrompt: string, 
    contextFiles: File[]
  ): Promise<string> {
    const ai = getAI();
    
    // We send a lightweight context to the engineer to save tokens, 
    // focusing on structure rather than full content of other files unless critical.
    const fileStructure = contextFiles.map(f => f.name).join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview', // Speed over raw power for individual files, can upgrade to Pro if needed
      contents: `
        ROLE: Senior Full Stack Engineer.
        TASK: Write the code for "${fileName}".
        REQ: ${description}
        OVERALL GOAL: ${originalPrompt}
        PROJECT STRUCTURE:
        ${fileStructure}

        INSTRUCTIONS:
        1. Return ONLY the code for the file.
        2. Do not use markdown code blocks. Return raw text.
        3. Include imports based on standard practices.
        4. Ensure code is complete and functional.
      `
    });

    let code = response.text || "";
    // Clean up markdown if the model disregarded instructions
    if (code.startsWith('```')) {
      code = code.replace(/^```[a-z]*\n/, '').replace(/\n```$/, '');
    }
    return code;
  }
};
