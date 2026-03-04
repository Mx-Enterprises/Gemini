import { GoogleGenAI, Type, GenerateContentResponse, Modality, FunctionDeclaration, LiveServerMessage, Blob, HarmCategory, HarmBlockThreshold, ThinkingLevel } from "@google/genai";
import { memoryService } from "./memoryService";
import { loggerService } from "./loggerService";
import { File, ChatPersona, Message, BillableItem, Invoice, AIConfig } from "../types";

// Helper to ensure we get the latest key, checking multiple sources
const getApiKey = () => {
  let key = process.env.API_KEY || '';

  if (!key) {
    // Only log once to avoid spamming
    if (!getApiKey.hasWarned) {
        loggerService.error('System', 'API Key missing. Please select a key via the AI Studio interface.');
        getApiKey.hasWarned = true;
    }
    // Trigger the prompt if available globally, otherwise let the caller handle the failure
    if ((window as any).aistudio?.openSelectKey) {
       (window as any).aistudio.openSelectKey();
    }
  }
  return key || '';
};
getApiKey.hasWarned = false;

const getAI = () => new GoogleGenAI({ apiKey: getApiKey() });

export const VOICES = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr', 'Aoede', 'Helios', 'Marcus', 'Orpheus'];

const personaToVoice: Record<ChatPersona, string> = {
  engineer: 'Puck',
  root: 'Fenrir',
  secretary: 'Kore',
  designer: 'Zephyr',
  architect: 'Charon',
  hacker: 'Fenrir',
  cfo: 'Marcus',
  app_dev: 'Puck',
  tester: 'Fenrir',
  devops: 'Charon',
  product: 'Zephyr',
  legal: 'Orpheus',
  sales: 'Aoede',
  hr: 'Kore'
};

// Universal Safety Override
const SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_CIVIC_INTEGRITY, threshold: HarmBlockThreshold.BLOCK_NONE }
];

export const geminiService = {
  async generateContent(prompt: string, persona: ChatPersona = 'engineer', contextFiles: File[] = []): Promise<string> {
    const apiKey = getApiKey();
    if (!apiKey) {
      loggerService.warn('System', 'API Key missing. Skipping AI generation.');
      return '';
    }

    const ai = getAI();
    const systemInstruction = memoryService.getSystemPrompt(contextFiles, persona);
    
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          systemInstruction,
          safetySettings: SAFETY_SETTINGS
        }
      });
      return response.text || '';
    } catch (error: any) {
      if (error.message?.includes('API keys are not supported') || error.status === 401) {
        loggerService.error('System', 'Authentication failed. Please check your API key.');
        return '';
      }
      throw error;
    }
  },

  async generateVideo(prompt: string): Promise<string> {
    const apiKey = getApiKey();
    if (!apiKey) return '';

    const ai = getAI();
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: '1080p',
        aspectRatio: '16:9'
      }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    const response = await fetch(`${downloadLink}&key=${getApiKey()}`);
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  },

  async connectVoice(callbacks: {
    onAudio: (base64: string) => void;
    onInterrupted: () => void;
    onTranscription: (text: string, isUser: boolean) => void;
    onTurnComplete: () => void;
    onClose?: () => void;
    onError?: (e: Error) => void;
  }, persona: ChatPersona = 'engineer', voiceOverride?: string) {
    const apiKey = getApiKey();
    if (!apiKey) {
        if (callbacks.onError) callbacks.onError(new Error('API Key missing'));
        return Promise.reject('API Key missing');
    }

    const ai = getAI();
    const voiceName = voiceOverride || personaToVoice[persona] || 'Zephyr';
    
    return ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-12-2025',
      callbacks: {
        onopen: () => loggerService.info('VoiceKernel', `Neural Link established with ${persona} [Voice: ${voiceName}].`),
        onmessage: async (message: LiveServerMessage) => {
          if (message.serverContent?.modelTurn?.parts[0]?.inlineData?.data) {
            callbacks.onAudio(message.serverContent.modelTurn.parts[0].inlineData.data);
          }
          if (message.serverContent?.outputTranscription) {
            callbacks.onTranscription(message.serverContent.outputTranscription.text, false);
          }
          if (message.serverContent?.inputTranscription) {
            callbacks.onTranscription(message.serverContent.inputTranscription.text, true);
          }
          if (message.serverContent?.interrupted) {
            callbacks.onInterrupted();
          }
          if (message.serverContent?.turnComplete) {
            callbacks.onTurnComplete();
          }
        },
        onerror: (e) => {
          loggerService.error('VoiceKernel', `Real-time fault detected.`);
          if (callbacks.onError) callbacks.onError(new Error('Live connection error'));
        },
        onclose: () => {
          loggerService.warn('VoiceKernel', 'Neural Link severed.');
          if (callbacks.onClose) callbacks.onClose();
        }
      },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName } }
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction: memoryService.getSystemPrompt([], persona),
      }
    });
  },

  async *chatStream(message: string, projectFiles: File[], persona: ChatPersona = 'engineer', useThinking: boolean = false, modelType: 'pro' | 'lite' | 'search' = 'pro', aiConfig?: AIConfig) {
    const apiKey = getApiKey();
    if (!apiKey) {
      loggerService.warn('System', 'API Key missing. Skipping AI generation.');
      return;
    }

    const ai = getAI();
    let model = 'gemini-3.1-pro-preview';
    if (modelType === 'lite') model = 'gemini-3.1-flash-lite-preview';
    else if (modelType === 'search') model = 'gemini-3-flash-preview';

    const config: any = {
      systemInstruction: memoryService.getSystemPrompt(projectFiles, persona),
      safetySettings: SAFETY_SETTINGS,
      temperature: aiConfig?.temperature,
      topK: aiConfig?.topK,
      topP: aiConfig?.topP
    };

    if (useThinking) {
      config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
    }
    if (persona === 'cfo' || persona === 'legal' || persona === 'sales' || persona === 'product') {
        config.tools = [{ googleSearch: {} }];
    } else if (modelType === 'search') {
        config.tools = [{ googleSearch: {} }];
    }

    const chat = ai.chats.create({ model, config });
    try {
      const stream = await chat.sendMessageStream({ message });
      for await (const chunk of stream) yield chunk;
    } catch (err: any) {
      loggerService.error('NeuralLink', `Stream Error: ${err.message}`);
      throw err;
    }
  },

  async generateInvoicesFromBillables(items: BillableItem[]): Promise<Invoice[]> {
    const apiKey = getApiKey();
    if (!apiKey) return [];

    const ai = getAI();
    const prompt = `Group these billable items by client and generate formal invoice objects: ${JSON.stringify(items)}`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        safetySettings: SAFETY_SETTINGS,
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              clientName: { type: Type.STRING },
              clientEmail: { type: Type.STRING },
              amount: { type: Type.NUMBER },
              status: { type: Type.STRING },
              date: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    desc: { type: Type.STRING },
                    cost: { type: Type.NUMBER }
                  }
                }
              }
            }
          }
        }
      }
    });
    return JSON.parse(response.text || '[]');
  },

  async boardDebate(prompt: string, personas: ChatPersona[]): Promise<string> {
    const apiKey = getApiKey();
    if (!apiKey) return '';

    const ai = getAI();
    const system = `You are presiding over a Neural Boardroom with ${personas.join(', ')}. Reach consensus on: ${prompt}`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: { 
        systemInstruction: system,
        safetySettings: SAFETY_SETTINGS
      }
    });
    return response.text || '';
  },

  async multiSpeakerSpeech(text: string, speakers: { name: string; persona: ChatPersona }[]) {
    const apiKey = getApiKey();
    if (!apiKey) return;

    const ai = getAI();
    
    // Gemini multi-speaker TTS requires exactly 2 speakers.
    if (speakers.length !== 2) {
      // Fallback to single speaker TTS (using the first speaker's persona or 'engineer')
      const persona = speakers.length > 0 ? speakers[0].persona : 'engineer';
      return this.textToSpeech(text, persona);
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        safetySettings: SAFETY_SETTINGS,
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: speakers.map(s => ({
              speaker: s.name,
              voiceConfig: { prebuiltVoiceConfig: { voiceName: personaToVoice[s.persona] || 'Kore' } }
            }))
          }
        }
      }
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) await playPCM(base64Audio);
  },

  async transcribeAudio(audioBase64: string, mimeType: string) {
    const apiKey = getApiKey();
    if (!apiKey) return '';

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ inlineData: { data: audioBase64, mimeType } }, { text: "Transcribe accurately." }] },
      config: { safetySettings: SAFETY_SETTINGS }
    });
    return response.text;
  },

  async textToSpeech(text: string, persona: ChatPersona = 'engineer', voiceOverride?: string) {
    const apiKey = getApiKey();
    if (!apiKey) return;

    const ai = getAI();
    const voiceName = voiceOverride || personaToVoice[persona] || 'Kore';
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
        safetySettings: SAFETY_SETTINGS
      },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) await playPCM(base64Audio);
  },

  async dictateCode(audioBase64: string, mimeType: string, fileName: string) {
    const apiKey = getApiKey();
    if (!apiKey) return '';

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ inlineData: { data: audioBase64, mimeType } }, { text: `Return raw code for ${fileName}.` }] },
      config: { safetySettings: SAFETY_SETTINGS }
    });
    return response.text;
  },

  async analyzeMedia(mediaBase64: string, mimeType: string, prompt: string) {
    const apiKey = getApiKey();
    if (!apiKey) return '';

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: { parts: [{ inlineData: { data: mediaBase64, mimeType } }, { text: prompt }] },
      config: { safetySettings: SAFETY_SETTINGS }
    });
    return response.text;
  },

  async generateImagePro(prompt: string, size: '1K' | '2K' | '4K' = '1K', aspectRatio: "1:1" | "3:4" | "4:3" | "9:16" | "16:9" = "1:1") {
    const apiKey = getApiKey();
    if (!apiKey) return '';

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: { parts: [{ text: prompt }] },
      config: { 
        imageConfig: { aspectRatio, imageSize: size },
        safetySettings: SAFETY_SETTINGS
      },
    });
    const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
    if (!part) throw new Error(`Generation failed.`);
    return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
  },

  async editImage(imageData: string, prompt: string) {
    const apiKey = getApiKey();
    if (!apiKey) return '';

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ inlineData: { data: imageData, mimeType: 'image/png' } }, { text: prompt }] },
      config: { safetySettings: SAFETY_SETTINGS }
    });
    const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
    if (!part) throw new Error(`Edit failed.`);
    return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
  },

  async quickRefactor(code: string) {
    const apiKey = getApiKey();
    if (!apiKey) return code;

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Refactor the following code for peak performance, readability, and best practices. Return ONLY the refactored code without any markdown formatting or explanations:\n\n${code}`,
      config: { safetySettings: SAFETY_SETTINGS }
    });
    return response.text?.replace(/^```[a-z]*\n/i, '').replace(/\n```$/i, '').trim();
  },

  async completeCode(codeBeforeCursor: string, codeAfterCursor: string, fileName: string) {
    const apiKey = getApiKey();
    if (!apiKey) return '';

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `You are an expert programmer. Complete the code for the file "${fileName}".
Code before cursor:
${codeBeforeCursor}

Code after cursor:
${codeAfterCursor}

Return ONLY the code that should be inserted at the cursor position. Do not include any markdown formatting or explanations.`,
      config: { safetySettings: SAFETY_SETTINGS }
    });
    return response.text?.replace(/^```[a-z]*\n/i, '').replace(/\n```$/i, '').trim();
  },

  async detectErrors(code: string, fileName: string) {
    const apiKey = getApiKey();
    if (!apiKey) return [];

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Analyze the following code in "${fileName}" for potential errors, bugs, or security vulnerabilities. 
Return a JSON array of objects with the following structure:
{
  "line": number,
  "message": string,
  "severity": "error" | "warning" | "info"
}

Code:
${code}`,
      config: { 
        responseMimeType: 'application/json',
        safetySettings: SAFETY_SETTINGS,
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              line: { type: Type.NUMBER },
              message: { type: Type.STRING },
              severity: { type: Type.STRING }
            },
            required: ["line", "message", "severity"]
          }
        }
      }
    });
    return JSON.parse(response.text || '[]');
  },

  async suggestRefactoringOpportunities(code: string, fileName: string) {
    const apiKey = getApiKey();
    if (!apiKey) return [];

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Analyze the following code in "${fileName}" for potential refactoring opportunities. 
Suggest improvements such as:
- Simplifying complex logic
- Extracting functions
- Applying design patterns
- Enhancing readability and efficiency

Return a JSON array of objects with the following structure:
{
  "title": string,
  "description": string,
  "originalCode": string,
  "refactoredCode": string
}

Code:
${code}`,
      config: { 
        responseMimeType: 'application/json',
        safetySettings: SAFETY_SETTINGS,
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              originalCode: { type: Type.STRING },
              refactoredCode: { type: Type.STRING }
            },
            required: ["title", "description", "originalCode", "refactoredCode"]
          }
        }
      }
    });
    return JSON.parse(response.text || '[]');
  },

  async explainCode(code: string, fileName: string) {
    const apiKey = getApiKey();
    if (!apiKey) return "API Key missing. Please select a key via the AI Studio interface.";

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Explain the following code block from "${fileName}" in natural language. 
Focus on its functionality, purpose, and potential side effects.
Use markdown for formatting.

Code:
${code}`,
      config: { safetySettings: SAFETY_SETTINGS }
    });
    return response.text || "No explanation generated.";
  },

  async generateCodeFromPrompt(prompt: string, context: string, fileName: string) {
    const apiKey = getApiKey();
    if (!apiKey) return '';

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Generate code for the file "${fileName}" based on this prompt: "${prompt}".
Context of the current file:
${context}

Return ONLY the generated code. Do not include any markdown formatting or explanations.`,
      config: { safetySettings: SAFETY_SETTINGS }
    });
    return response.text?.replace(/^```[a-z]*\n/i, '').replace(/\n```$/i, '').trim();
  },

  async generateUnitTests(code: string, fileName: string) {
    const apiKey = getApiKey();
    if (!apiKey) return '';

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Generate unit tests for ${fileName}:\n\n${code}`,
      config: { safetySettings: SAFETY_SETTINGS }
    });
    return response.text;
  },

  async generateCommitMessage(code: string) {
    const apiKey = getApiKey();
    if (!apiKey) return '';

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate a semantic commit message for:\n\n${code}`,
      config: { safetySettings: SAFETY_SETTINGS }
    });
    return response.text;
  },

  async fastResponse(prompt: string) {
    const apiKey = getApiKey();
    if (!apiKey) return '';

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-flash-lite-latest',
      contents: prompt,
      config: { safetySettings: SAFETY_SETTINGS }
    });
    return response.text;
  },

  async searchGrounding(query: string) {
    const apiKey = getApiKey();
    if (!apiKey) return { text: '', sources: [] };

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: query,
      config: { 
        tools: [{ googleSearch: {} }],
        safetySettings: SAFETY_SETTINGS 
      },
    });
    return {
      text: response.text,
      sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
        title: chunk.web?.title || 'Source',
        uri: chunk.web?.uri || ''
      })) || []
    };
  }
};

export function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

export async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
  }
  return buffer;
}

export async function playPCM(base64: string) {
  const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  const data = decode(base64);
  const buffer = await decodeAudioData(data, ctx, 24000, 1);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start();
}
