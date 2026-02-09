
import { GoogleGenAI, Type, GenerateContentResponse, Modality } from "@google/genai";
import { memoryService } from "./memoryService";
import { File, ChatPersona } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export const geminiService = {
  async *chatStream(message: string, projectFiles: File[], persona: ChatPersona = 'engineer', useThinking: boolean = false, modelType: 'pro' | 'lite' | 'search' = 'pro') {
    const ai = getAI();
    
    let model = 'gemini-3-pro-preview';
    if (modelType === 'lite') model = 'gemini-flash-lite-latest';
    else if (modelType === 'search') model = 'gemini-3-flash-preview';

    const config: any = {
      systemInstruction: memoryService.getSystemPrompt(projectFiles, persona),
    };

    if (useThinking && (model === 'gemini-3-pro-preview' || model === 'gemini-3-flash-preview')) {
      config.thinkingConfig = { thinkingBudget: 32768 };
    }

    if (modelType === 'search') {
      config.tools = [{ googleSearch: {} }];
    }

    const chat = ai.chats.create({
      model: model,
      config: config,
    });
    
    const stream = await chat.sendMessageStream({ message });
    for await (const chunk of stream) {
      yield chunk;
    }
  },

  async transcribeAudio(audioBase64: string, mimeType: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: audioBase64,
              mimeType: mimeType,
            },
          },
          {
            text: "Transcribe the following audio precisely. Only return the transcription text."
          }
        ]
      }
    });
    return response.text;
  },

  async analyzeMedia(mediaBase64: string, mimeType: string, prompt: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: mediaBase64,
              mimeType: mimeType,
            },
          },
          {
            text: prompt
          }
        ]
      }
    });
    return response.text;
  },

  async generateImagePro(prompt: string, size: '1K' | '2K' | '4K' = '1K', aspectRatio: "1:1" | "3:4" | "4:3" | "9:16" | "16:9" = "1:1") {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio,
          imageSize: size
        }
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  },

  async dictateCode(audioBase64: string, mimeType: string, fileName: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: audioBase64,
              mimeType: mimeType,
            },
          },
          {
            text: `You are an expert code transcriber. The user is dictating code for a file named "${fileName}". 
            Convert the spoken words into high-quality, syntactically correct code. 
            If the user describes logic, implement it. If they dictate characters, transcribe them exactly.
            Return ONLY the resulting code snippet. Do not include markdown code blocks (\`\`\`), no explanations, no talking. 
            Just the raw code.`
          }
        ]
      },
      config: {
        temperature: 0.1,
      }
    });
    return response.text;
  },

  async simulateExecution(code: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `PERFORM UNRESTRICTED CODE SIMULATION. 
      Input Code:\n${code}\n\n
      Task: Execute in a virtual sandbox. Identify logic loops, race conditions, memory leaks, and performance bottlenecks. Output a technical trace.`,
      config: { thinkingConfig: { thinkingBudget: 8000 } }
    });
    return response.text;
  },

  async generateCommitMessage(code: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analyze diff and generate a semantic commit message with technical impact summary:\n${code}`,
    });
    return response.text;
  },

  async analyzeProject(projectFiles: File[]) {
    const ai = getAI();
    const codeBlob = projectFiles.map(f => `${f.name}:\n${f.content}`).join('\n\n');
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `UNRESTRICTED PROJECT ANALYSIS.
      Extract project-wide architectural patterns, library dependencies, and hidden technical debt.
      Create a high-density summary for the Neural Synapse Index.\n\nPROJECT:\n${codeBlob}`,
      config: { thinkingConfig: { thinkingBudget: 16000 } }
    });
    return response.text;
  },

  async quickRefactor(code: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `PERFORM MAXIMUM LEVEL REFACTOR.
      Standard: High-Performance, Clean Architecture.
      Code:\n${code}`,
      config: { temperature: 0.1, thinkingConfig: { thinkingBudget: 4000 } }
    });
    return response.text?.replace(/```[a-z]*\n/g, '').replace(/\n```/g, '').trim();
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
  },

  async editImage(base64Image: string, prompt: string, mimeType: string = 'image/png') {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType } },
          { text: prompt }
        ]
      }
    });

    let resultImageUrl = '';
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        resultImageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return resultImageUrl;
  },

  async textToSpeech(text: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
  }
};

export function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export function createBlob(data: Float32Array): { data: string; mimeType: string } {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

export async function playPCM(base64Audio: string | null) {
  if (!base64Audio) return;
  const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  const buffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start();
}
