
import React, { useState } from 'react';
import { Upload, Wand2, Download, AlertCircle, Loader2, ImagePlus, Layers, Maximize, X, Frame } from 'lucide-react';
import { geminiService } from '../services/geminiService';

const ImageEditorPanel: React.FC = () => {
  const [image, setImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'edit' | 'generate'>('edit');
  const [size, setSize] = useState<'1K' | '2K' | '4K'>('1K');
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "3:4" | "4:3" | "9:16" | "16:9">("1:1");

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleProcess = async () => {
    if (!prompt.trim() || loading) return;
    if (mode === 'edit' && !image) return;

    setLoading(true);
    setError(null);
    try {
      if (mode === 'generate') {
        const result = await geminiService.generateImagePro(prompt, size, aspectRatio);
        if (result) {
          setImage(result);
          setPrompt('');
        }
      } else {
        const base64 = image!.split(',')[1];
        const result = await geminiService.editImage(base64, prompt);
        if (result) {
          setImage(result);
          setPrompt('');
        }
      }
    } catch (err: any) {
      if (err.message?.includes('Requested entity was not found.')) {
        await (window as any).aistudio.openSelectKey();
      }
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const aspectRatios: { label: string; value: typeof aspectRatio }[] = [
    { label: '1:1', value: '1:1' },
    { label: '16:9', value: '16:9' },
    { label: '9:16', value: '9:16' },
    { label: '4:3', value: '4:3' },
    { label: '3:4', value: '3:4' },
  ];

  return (
    <div className="flex flex-col h-full bg-[#252526] border-l border-[#333] w-full max-w-md p-4 overflow-y-auto custom-scrollbar">
      <h2 className="text-xs font-bold uppercase tracking-wider text-[#969696] mb-4 flex items-center gap-2 select-none">
        <Wand2 size={14} className="text-purple-400" /> VISION CORE & IMAGING
      </h2>

      <div className="flex gap-1 mb-4 bg-[#1e1e1e] p-1 rounded-lg border border-[#333] select-none">
        <button 
          onClick={() => setMode('edit')}
          className={`flex-1 py-1.5 text-[9px] font-bold rounded-md transition-all flex items-center justify-center gap-1.5 ${mode === 'edit' ? 'bg-[#37373d] text-white border border-[#444]' : 'text-[#858585] hover:text-white'}`}
        >
          <Layers size={12} /> EDIT (NANO)
        </button>
        <button 
          onClick={() => setMode('generate')}
          className={`flex-1 py-1.5 text-[9px] font-bold rounded-md transition-all flex items-center justify-center gap-1.5 ${mode === 'generate' ? 'bg-[#37373d] text-white border border-[#444]' : 'text-[#858585] hover:text-white'}`}
        >
          <ImagePlus size={12} /> GENERATE (PRO)
        </button>
      </div>

      <div className="bg-[#1e1e1e] rounded-lg border border-[#333] p-4 flex flex-col items-center justify-center min-h-[240px] mb-4 relative group select-none">
        {image ? (
          <div className="relative w-full h-full flex items-center justify-center">
            <img src={image} alt="Workspace" className="max-w-full max-h-[400px] object-contain rounded shadow-lg" />
            <div className="absolute top-2 right-2 flex gap-2">
              <a 
                href={image} 
                download={`gemini-gen-${Date.now()}.png`}
                className="bg-black/50 hover:bg-[#007acc] p-1.5 rounded-full text-white transition-colors"
              >
                <Download size={16} />
              </a>
              <button 
                onClick={() => setImage(null)}
                className="bg-black/50 hover:bg-red-600/50 p-1.5 rounded-full text-white transition-colors"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        ) : mode === 'edit' ? (
          <label className="flex flex-col items-center gap-3 cursor-pointer text-[#858585] hover:text-[#cccccc] transition-colors">
            <Upload size={48} className="opacity-20" />
            <span className="text-sm font-medium">Upload Image to start editing</span>
            <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
          </label>
        ) : (
          <div className="flex flex-col items-center gap-3 text-[#858585] opacity-20">
             <ImagePlus size={48} />
             <span className="text-sm font-medium">Enter prompt to generate Pro image</span>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {mode === 'generate' && (
          <>
            <div className="select-none">
              <label className="text-[10px] font-bold text-[#858585] uppercase mb-1.5 block flex items-center gap-1.5">
                <Maximize size={10} className="text-blue-400" /> Target Resolution
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['1K', '2K', '4K'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    className={`py-1.5 rounded text-[10px] font-bold border transition-all ${
                      size === s 
                        ? 'bg-blue-600/20 border-blue-500 text-white' 
                        : 'bg-[#3c3c3c] border-transparent text-[#858585] hover:text-white'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="select-none">
              <label className="text-[10px] font-bold text-[#858585] uppercase mb-1.5 block flex items-center gap-1.5">
                <Frame size={10} className="text-blue-400" /> Aspect Ratio
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {aspectRatios.map((ratio) => (
                  <button
                    key={ratio.value}
                    onClick={() => setAspectRatio(ratio.value)}
                    className={`py-1.5 rounded text-[9px] font-bold border transition-all ${
                      aspectRatio === ratio.value 
                        ? 'bg-blue-600/20 border-blue-500 text-white' 
                        : 'bg-[#3c3c3c] border-transparent text-[#858585] hover:text-white'
                    }`}
                  >
                    {ratio.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <div className="select-none">
          <label className="text-[10px] font-bold text-[#858585] uppercase mb-1 block">
            {mode === 'edit' ? 'Edit Instructions' : 'Generation Prompt'}
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={mode === 'edit' ? "e.g. 'Add a neon sunset background'" : "e.g. 'A futuristic cyberpunk cityscape at night, hyper-detailed 4k'"}
            disabled={loading}
            className="w-full bg-[#3c3c3c] text-white rounded p-3 text-sm outline-none focus:ring-1 focus:ring-purple-500 resize-none min-h-[100px] disabled:opacity-50 border border-[#444] select-text"
          />
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-200 text-xs flex items-start gap-2 select-none animate-in fade-in slide-in-from-top-1 relative group">
            <AlertCircle size={14} className="mt-0.5 shrink-0 text-red-400" /> 
            <div className="flex-grow">
                <span className="font-bold block text-red-400 mb-0.5">Error Encountered</span>
                {error}
            </div>
            <button 
                onClick={() => setError(null)}
                className="text-red-400/50 hover:text-red-400 transition-colors"
                title="Dismiss Error"
            >
                <X size={14} />
            </button>
          </div>
        )}

        <button
          onClick={handleProcess}
          disabled={!prompt.trim() || (mode === 'edit' && !image) || loading}
          className={`w-full py-3 rounded font-bold text-sm transition-all flex items-center justify-center gap-2 select-none ${
            mode === 'generate' 
              ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/10' 
              : 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-500/10'
          } disabled:bg-[#3c3c3c] disabled:opacity-50`}
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : mode === 'generate' ? <ImagePlus size={16} /> : <Wand2 size={16} />}
          {loading ? 'Processing with Gemini...' : mode === 'generate' ? `Generate ${size} Image` : 'Apply Neural Edit'}
        </button>

        <div className="text-[10px] text-[#858585] italic leading-tight p-3 bg-[#1e1e1e] rounded border border-[#333] flex items-start gap-2 select-none">
          <Frame size={12} className="flex-shrink-0 mt-0.5" />
          <span>
            {mode === 'generate' 
              ? `Gemini 3 Pro Image supports high-fidelity generation with custom dimensions. Higher resolutions may take longer.` 
              : `Nano Banana (Gemini 2.5 Flash Image) provides fast, context-aware visual edits using localized neural context.`}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ImageEditorPanel;
