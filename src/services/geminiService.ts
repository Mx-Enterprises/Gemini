import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { File } from '../types';
import { PERSONA_PROMPTS } from '../config/personas';

export class GeminiService {
  private ai: GoogleGenAI | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private liveSession: any = null;
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private playbackQueue: Float32Array[] = [];
  private isPlaying = false;
  private nextPlayTime = 0;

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

  async startLiveSession(
    persona: string,
    onMessage: (msg: string) => void,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (err: any) => void,
    onClose: () => void
  ) {
    if (!this.ai) {
      throw new Error("Gemini API Key is missing.");
    }

    let systemInstruction = "You are a helpful AI assistant.";
    if (persona && PERSONA_PROMPTS[persona as keyof typeof PERSONA_PROMPTS]) {
      systemInstruction = PERSONA_PROMPTS[persona as keyof typeof PERSONA_PROMPTS];
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.sourceNode = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.processorNode = this.audioContext.createScriptProcessor(4096, 1, 1);

      const sessionPromise = this.ai.live.connect({
        model: "gemini-2.5-flash-native-audio-preview-09-2025",
        callbacks: {
          onopen: () => {
            console.log("Live session opened");
            this.processorNode!.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              // Convert Float32Array to Int16Array
              const pcmData = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) {
                const s = Math.max(-1, Math.min(1, inputData[i]));
                pcmData[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
              }
              
              // Convert to base64
              const buffer = new ArrayBuffer(pcmData.length * 2);
              const view = new DataView(buffer);
              for (let i = 0; i < pcmData.length; i++) {
                view.setInt16(i * 2, pcmData[i], true);
              }
              const base64Data = btoa(String.fromCharCode(...new Uint8Array(buffer)));

              sessionPromise.then((session) => {
                session.sendRealtimeInput({
                  media: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
                });
              });
            };
            this.sourceNode!.connect(this.processorNode!);
            this.processorNode!.connect(this.audioContext!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.modelTurn?.parts) {
              for (const part of message.serverContent.modelTurn.parts) {
                if (part.inlineData && part.inlineData.data) {
                  const base64Audio = part.inlineData.data;
                  this.playAudioChunk(base64Audio);
                }
                if (part.text) {
                  onMessage(part.text);
                }
              }
            }
            if (message.serverContent?.interrupted) {
              this.playbackQueue = [];
              this.isPlaying = false;
            }
          },
          onerror: (err) => {
            console.error("Live session error:", err);
            onError(err);
          },
          onclose: () => {
            console.log("Live session closed");
            this.stopLiveSession();
            onClose();
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: systemInstruction,
        },
      });

      this.liveSession = await sessionPromise;
    } catch (error) {
      console.error("Error starting live session:", error);
      this.stopLiveSession();
      throw error;
    }
  }

  private playAudioChunk(base64Audio: string) {
    if (!this.audioContext) return;
    
    // Convert base64 to Float32Array
    const binaryString = atob(base64Audio);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    
    // Assuming 24kHz PCM 16-bit from Gemini TTS
    const pcmData = new Int16Array(bytes.buffer);
    const floatData = new Float32Array(pcmData.length);
    for (let i = 0; i < pcmData.length; i++) {
        floatData[i] = pcmData[i] / 32768.0;
    }

    this.playbackQueue.push(floatData);
    if (!this.isPlaying) {
      this.playNextChunk();
    }
  }

  private playNextChunk() {
    if (!this.audioContext || this.playbackQueue.length === 0) {
      this.isPlaying = false;
      return;
    }

    this.isPlaying = true;
    const chunk = this.playbackQueue.shift()!;
    
    const audioBuffer = this.audioContext.createBuffer(1, chunk.length, 24000);
    audioBuffer.getChannelData(0).set(chunk);

    const source = this.audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.audioContext.destination);

    const currentTime = this.audioContext.currentTime;
    if (this.nextPlayTime < currentTime) {
        this.nextPlayTime = currentTime;
    }

    source.start(this.nextPlayTime);
    this.nextPlayTime += audioBuffer.duration;

    source.onended = () => {
      this.playNextChunk();
    };
  }

  stopLiveSession() {
    if (this.processorNode) {
      this.processorNode.disconnect();
      this.processorNode = null;
    }
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    if (this.liveSession) {
      try {
        this.liveSession.close();
      } catch (e) {
        console.error("Error closing live session:", e);
      }
      this.liveSession = null;
    }
    this.playbackQueue = [];
    this.isPlaying = false;
  }
}

export const geminiService = new GeminiService();
