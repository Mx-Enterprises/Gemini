import { GoogleGenAI } from '@google/genai';
import { File } from '../types';
import { PERSONA_PROMPTS } from '../config/personas';

export class GeminiService {
  private ai: GoogleGenAI | null = null;

  constructor() {
    // Check for API key in environment variables (for server-side) or window object (for client-side)
    let apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
    if (apiKey === "undefined") apiKey = undefined;
    if (apiKey) {
      this.ai = new GoogleGenAI({ apiKey });
    }
  }

  async generateContent(prompt: string, persona?: string, files?: File[], useGoogleSearch: boolean = false) {
    // Re-check for API key if not initialized (e.g. if set later via UI)
    if (!this.ai && (process.env.GEMINI_API_KEY || process.env.API_KEY)) {
       let apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
       if (apiKey === "undefined") apiKey = undefined;
       if (apiKey) {
         this.ai = new GoogleGenAI({ apiKey });
       }
    }

    if (!this.ai) {
      console.warn('Gemini API Key not configured, returning mock response.');
      return "Gemini API Key is missing. Please configure it to get real responses.";
    }

    let systemInstruction = "You are a helpful AI assistant.";
    if (persona && PERSONA_PROMPTS[persona as keyof typeof PERSONA_PROMPTS]) {
      systemInstruction = PERSONA_PROMPTS[persona as keyof typeof PERSONA_PROMPTS];
    }

    let context = "";
    if (files && files.length > 0) {
      context += "\n\nContext Files:\n" + files.map(f => `--- ${f.name} ---\n${f.content}\n`).join("\n");
    }

    const fullPrompt = `${prompt}${context}`;

    try {
      const config: { systemInstruction: string; tools?: { googleSearch: Record<string, never> }[] } = {
        systemInstruction: systemInstruction,
      };
      if (useGoogleSearch) {
        config.tools = [{ googleSearch: {} }];
      }
      
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: fullPrompt,
        config: config
      });
      return response.text || '';
    } catch (error: unknown) {
      console.error("Gemini API Error:", error);
      throw new Error(error instanceof Error ? error.message : "Error communicating with Gemini API.", { cause: error });
    }
  }
}

export const geminiService = new GeminiService();
