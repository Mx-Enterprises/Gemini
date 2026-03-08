import { GoogleGenAI, Type } from "@google/genai";

let apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || "";
if (apiKey === "undefined") apiKey = "";
const ai = new GoogleGenAI({ apiKey });

export interface CompletionSuggestion {
  text: string;
  description: string;
}

export const aiService = {
  async getCompletions(code: string, cursorOffset: number, fileName: string): Promise<CompletionSuggestion[]> {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        You are an AI code completion engine. 
        Current file: ${fileName}
        Code context:
        ${code.substring(0, cursorOffset)}<CURSOR>${code.substring(cursorOffset)}
        
        Provide 3-5 relevant code completion suggestions for the position marked <CURSOR>.
        Return only the suggestions as a JSON array of objects with 'text' and 'description' properties.
        'text' is the code to insert.
        'description' is a short label for the suggestion.
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              description: { type: Type.STRING }
            },
            required: ["text", "description"]
          }
        }
      }
    });

    try {
      return JSON.parse(response.text || "[]");
    } catch (e) {
      console.error("Failed to parse completions", e);
      return [];
    }
  },

  async explainCode(code: string): Promise<string> {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        Explain the following code block in natural language. 
        Focus on its functionality, purpose, and potential side effects.
        Use markdown for formatting.
        
        Code:
        \`\`\`
        ${code}
        \`\`\`
      `
    });
    return response.text || "No explanation generated.";
  },

  async suggestRefactoring(code: string): Promise<string> {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        Analyze the following code for potential refactoring opportunities. 
        Suggest improvements such as:
        - Simplifying complex logic
        - Extracting functions
        - Applying design patterns
        - Enhancing readability and efficiency
        
        Provide the suggestions in markdown format, including code examples of the refactored version.
        
        Code:
        \`\`\`
        ${code}
        \`\`\`
      `
    });
    return response.text || "No refactoring suggestions generated.";
  }
};
