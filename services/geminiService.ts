
import { GoogleGenAI, Type, GenerateContentResponse, Modality, FunctionDeclaration, LiveServerMessage, Blob } from "@google/genai";
import { memoryService } from "./memoryService";
import { loggerService } from "./loggerService";
import { File, ChatPersona, Message, BillableItem, Invoice } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY as string });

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

export const geminiService = {
  async generateVideo(prompt: string): Promise<string> {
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
    const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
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

    if (useThinking) config.thinkingConfig = { thinkingBudget: 32768 };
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
    const ai = getAI();
    const prompt = `Group these billable items by client and generate formal invoice objects: ${JSON.stringify(items)}`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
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
    const ai = getAI();
    const system = `You are presiding over a Neural Boardroom with ${personas.join(', ')}. Reach consensus on: ${prompt}`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: { systemInstruction: system }
    });
    return response.text || '';
  },

  async multiSpeakerSpeech(text: string, speakers: { name: string; persona: ChatPersona }[]) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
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
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ inlineData: { data: audioBase64, mimeType } }, { text: "Transcribe accurately." }] }
    });
    return response.text;
  },

  async textToSpeech(text: string, persona: ChatPersona = 'engineer', voiceOverride?: string) {
    const ai = getAI();
    const voiceName = voiceOverride || personaToVoice[persona] || 'Kore';
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
      },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) await playPCM(base64Audio);
  },

  async dictateCode(audioBase64: string, mimeType: string, fileName: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ inlineData: { data: audioBase64, mimeType } }, { text: `Return raw code for ${fileName}.` }] }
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
    const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
    if (!part) throw new Error(`Generation failed.`);
    return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
  },

  async editImage(imageData: string, prompt: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ inlineData: { data: imageData, mimeType: 'image/png' } }, { text: prompt }] }
    });
    const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
    if (!part) throw new Error(`Edit failed.`);
    return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
  },

  async quickRefactor(code: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Refactor for peak performance. Return ONLY code:\n\n${code}`,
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
      contents: `Generate a semantic commit message for:\n\n${code}`,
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
