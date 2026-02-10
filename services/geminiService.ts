
import { GoogleGenAI, Type, GenerateContentResponse, Modality, FunctionDeclaration, LiveServerMessage, Blob } from "@google/genai";
import { memoryService } from "./memoryService";
import { loggerService } from "./loggerService";
import { File, ChatPersona, Message } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY as string });

const OFFICE_LADY_TOOLS: FunctionDeclaration[] = [
  {
    name: 'manage_calendar',
    parameters: {
      type: Type.OBJECT,
      description: 'Create, read, or update calendar events and reminders.',
      properties: {
        action: { type: Type.STRING, description: 'The action: create, update, list, or delete.' },
        title: { type: Type.STRING, description: 'The event title.' },
        time: { type: Type.STRING, description: 'Date and time of the event.' },
        details: { type: Type.STRING, description: 'Additional description or location.' }
      },
      required: ['action']
    }
  }
];

export const geminiService = {
  async connectVoice(callbacks: {
    onAudio: (base64: string) => void;
    onInterrupted: () => void;
    onTranscription: (text: string, isUser: boolean) => void;
    onTurnComplete: () => void;
  }, persona: ChatPersona = 'engineer') {
    const ai = getAI();
    
    return ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-12-2025',
      callbacks: {
        onopen: () => loggerService.info('VoiceKernel', 'Neural Voice Link Established.'),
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
        onerror: (e) => loggerService.error('VoiceKernel', `Link Fault: ${e}`),
        onclose: () => loggerService.warn('VoiceKernel', 'Neural Voice Link Purged.')
      },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction: memoryService.getSystemPrompt([], persona)
      }
    });
  },

  async *chatStream(message: string, projectFiles: File[], persona: ChatPersona = 'engineer', useThinking: boolean = false, modelType: 'pro' | 'lite' | 'search' = 'pro') {
    const ai = getAI();
    let model = 'gemini-3-pro-preview';
    if (modelType === 'lite') model = 'gemini-flash-lite-latest';
    else if (modelType === 'search') model = 'gemini-3-flash-preview';

    const config: any = {
      systemInstruction: memoryService.getSystemPrompt(projectFiles, persona),
    };

    if (persona === 'secretary') config.tools = [{ functionDeclarations: OFFICE_LADY_TOOLS }];
    if (useThinking) config.thinkingConfig = { thinkingBudget: 32768 };
    if (modelType === 'search') config.tools = [{ googleSearch: {} }];

    const chat = ai.chats.create({ model, config });
    try {
      const stream = await chat.sendMessageStream({ message });
      for await (const chunk of stream) yield chunk;
    } catch (err: any) {
      loggerService.error('NeuralLink', `Stream Error: ${err.message}`);
      throw err;
    }
  },

  async summarizeConversation(messages: Message[]) {
    const ai = getAI();
    const chatText = messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n');
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Summarize the following chat conversation concisely, capturing key points and context for a long-term memory system:\n\n${chatText}`,
    });
    return response.text;
  },

  async transcribeAudio(audioBase64: string, mimeType: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [{ inlineData: { data: audioBase64, mimeType } }, { text: "Transcribe precisely." }]
      }
    });
    return response.text;
  },

  async textToSpeech(text: string, persona: ChatPersona = 'engineer') {
    const ai = getAI();
    
    // Vocal mapping for personas
    const voiceMap: Record<string, string> = {
      engineer: 'Puck',
      root: 'Fenrir',
      secretary: 'Kore',
      designer: 'Zephyr',
      architect: 'Charon',
      hacker: 'Fenrir',
      ato: 'Kore',
      app_dev: 'Puck'
    };
    
    const voiceName = voiceMap[persona] || 'Kore';

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        await playPCM(base64Audio);
      }
    } catch (error) {
      loggerService.error('TTS', 'Neural vocal synthesis failed.');
      throw error;
    }
  },

  async dictateCode(audioBase64: string, mimeType: string, fileName: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { inlineData: { data: audioBase64, mimeType } },
          { text: `The user is providing voice instructions for the file ${fileName}. Transcribe the instructions into valid code snippets or refactor the existing code accordingly. Return ONLY the code, no explanation.` }
        ]
      }
    });
    return response.text;
  },

  async analyzeMedia(mediaBase64: string, mimeType: string, prompt: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: { parts: [{ inlineData: { data: mediaBase64, mimeType } }, { text: prompt }] }
    });
    return response.text;
  },

  async generateImagePro(prompt: string, size: '1K' | '2K' | '4K' = '1K', aspectRatio: "1:1" | "3:4" | "4:3" | "9:16" | "16:9" = "1:1") {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: { parts: [{ text: prompt }] },
      config: { imageConfig: { aspectRatio, imageSize: size } },
    });
    const part = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
    return part ? `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` : null;
  },

  async editImage(imageData: string, prompt: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: imageData, mimeType: 'image/png' } },
          { text: prompt }
        ]
      }
    });
    const part = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
    return part ? `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` : null;
  },

  async quickRefactor(code: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Refactor this code. Return ONLY the refactored code:\n\n${code}`,
    });
    return response.text;
  },

  async generateUnitTests(code: string, fileName: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Generate unit tests for ${fileName}:\n\n${code}`,
    });
    return response.text;
  },

  async generateCommitMessage(code: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate a concise, professional semantic commit message (e.g., feat: ..., fix: ...) based on these code changes:\n\n${code}`,
    });
    return response.text;
  },

  async fastResponse(prompt: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-flash-lite-latest',
      contents: prompt,
    });
    return response.text;
  },

  async searchGrounding(query: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: query,
      config: { tools: [{ googleSearch: {} }] },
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
