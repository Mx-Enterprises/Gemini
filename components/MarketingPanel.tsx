
import React, { useState } from 'react';
import { Megaphone, Video, Play, Loader2, Download, Sparkles, Send, Target, TrendingUp, History, Film, Rocket, MessageSquare, ThumbsUp, Search } from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { MarketingAsset } from '../types';

const MarketingPanel: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [assets, setAssets] = useState<MarketingAsset[]>([]);
  const [activeVideo, setActiveVideo] = useState<string | null>(null);
  const [launchFeedback, setLaunchFeedback] = useState<{ user: string; comment: string; sentiment: 'pos' | 'neg' | 'neutral' }[] | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;
    setIsGenerating(true);
    try {
      const videoUrl = await geminiService.generateVideo(prompt);
      const newAsset: MarketingAsset = {
        id: Date.now().toString(),
        type: 'video',
        url: videoUrl,
        prompt: prompt,
        timestamp: Date.now()
      };
      setAssets(prev => [newAsset, ...prev]);
      setActiveVideo(videoUrl);
      setPrompt('');
    } catch (e) {
      console.error("Video generation failed", e);
    } finally {
      setIsGenerating(false);
    }
  };

  const simulateLaunch = async () => {
    setIsSimulating(true);
    setLaunchFeedback(null);
    try {
        // Simulate a Product Hunt / HN launch feedback via Gemini
        const result = await geminiService.fastResponse("Simulate 5 typical user comments on a Product Hunt launch for a '1-Man Army AI Studio' app. Return as a JSON list of objects with {user, comment, sentiment}.");
        const json = JSON.parse(result.replace(/```json|```/g, '').trim());
        setLaunchFeedback(json);
    } catch (e) {
        console.error("Simulation failed", e);
    } finally {
        setIsSimulating(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#252526] border-l border-gray-200 dark:border-[#333] w-full max-w-lg p-4 overflow-hidden">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-[#969696] flex items-center gap-2 select-none">
            <Megaphone size={14} className="text-pink-400" /> GROWTH ENGINE
        </h2>
        <button 
            onClick={simulateLaunch}
            disabled={isSimulating}
            className="text-[10px] font-bold bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg flex items-center gap-2 transition-all disabled:opacity-50"
        >
            {isSimulating ? <Loader2 size={12} className="animate-spin" /> : <Rocket size={12} />}
            SIMULATE LAUNCH
        </button>
      </div>

      <div className="flex-grow overflow-y-auto custom-scrollbar pr-2 space-y-6">
        
        {/* Launch Simulator Results */}
        {launchFeedback && (
            <div className="bg-indigo-100 dark:bg-indigo-900/10 border border-indigo-200 dark:border-indigo-500/20 rounded-xl p-4 animate-in slide-in-from-top-4">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-[10px] font-bold text-indigo-400 uppercase flex items-center gap-2">
                        <MessageSquare size={12} /> Neural Market Sentiment
                    </h3>
                    <div className="flex items-center gap-1 text-[10px] text-indigo-400 font-bold">
                        <ThumbsUp size={10} /> 423 Upvotes
                    </div>
                </div>
                <div className="space-y-3">
                    {launchFeedback.map((f, i) => (
                        <div key={i} className="bg-white dark:bg-[#1e1e1e] p-3 rounded-lg border border-gray-200 dark:border-[#333] text-[11px] relative overflow-hidden">
                            <div className={`absolute left-0 top-0 bottom-0 w-1 ${f.sentiment === 'pos' ? 'bg-emerald-500' : f.sentiment === 'neg' ? 'bg-rose-500' : 'bg-blue-500'}`} />
                            <div className="font-bold text-gray-800 dark:text-[#e1e1e1] mb-1 flex items-center gap-2">
                                <span className="opacity-50">@{f.user}</span>
                                {f.sentiment === 'pos' && <Sparkles size={10} className="text-yellow-400" />}
                            </div>
                            <p className="text-gray-500 dark:text-[#858585] italic leading-relaxed">"{f.comment}"</p>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {/* Video Generator */}
        <div className="bg-white dark:bg-[#1e1e1e] p-4 rounded-xl border border-gray-200 dark:border-[#333] space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-gray-500 dark:text-[#858585] uppercase flex items-center gap-2">
                    <Film size={12} className="text-pink-400" /> VEO VIDEO GENERATOR
                </label>
                <span className="text-[8px] text-pink-500 font-bold bg-pink-500/10 px-2 py-0.5 rounded">v3.1 FAST</span>
            </div>
            
            <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe your ad: 'A sleek cinematic shot of a laptop showing high-performance code, neon blue lights...'"
            className="w-full bg-gray-200 dark:bg-[#3c3c3c] text-gray-800 dark:text-white text-xs p-3 rounded-lg h-24 outline-none border border-gray-300 dark:border-[#444] resize-none focus:border-pink-500"
            />
            
            <button
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
            className="w-full py-2.5 bg-pink-600 hover:bg-pink-500 text-white rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-pink-900/20 disabled:opacity-50"
            >
            {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            {isGenerating ? 'RENDERING...' : 'GENERATE CINEMATIC AD'}
            </button>
        </div>

        {/* Assets Section */}
        <div className="bg-white dark:bg-[#1e1e1e] rounded-xl border border-gray-200 dark:border-[#333] overflow-hidden min-h-[300px] flex flex-col">
            <div className="p-2 bg-gray-200 dark:bg-[#252526] border-b border-gray-300 dark:border-[#333] text-[10px] font-bold text-gray-500 dark:text-[#858585] uppercase tracking-widest flex justify-between items-center px-4">
                <span>Asset Repository</span>
                <History size={12} />
            </div>
            
            <div className="flex-grow p-4 space-y-4">
            {activeVideo && (
                <div className="bg-black rounded-lg overflow-hidden border border-gray-300 dark:border-[#333] shadow-2xl animate-in zoom-in-95">
                    <video src={activeVideo} controls autoPlay className="w-full aspect-video" />
                    <div className="p-2 flex justify-between items-center bg-gray-200 dark:bg-[#252526]">
                        <span className="text-[9px] text-gray-500 dark:text-[#858585] font-mono">RENDER_ID: VEO_{Date.now().toString().slice(-4)}</span>
                        <a href={activeVideo} download="ad.mp4" className="text-white bg-pink-600 px-3 py-1 rounded text-[9px] font-bold flex items-center gap-1 hover:bg-pink-500">
                            <Download size={10} /> EXPORT
                        </a>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-2 gap-3">
                {assets.map(asset => (
                <div key={asset.id} onClick={() => setActiveVideo(asset.url)} className={`group relative aspect-video bg-black rounded-lg border border-gray-300 dark:border-[#333] cursor-pointer hover:border-pink-500 transition-all overflow-hidden ${activeVideo === asset.url ? 'ring-1 ring-pink-500' : ''}`}>
                    <video src={asset.url} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Play size={24} className="text-white drop-shadow-lg" />
                    </div>
                </div>
                ))}
            </div>

            {assets.length === 0 && !isGenerating && (
                <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-[#444] opacity-40 italic text-center px-8 mt-12">
                <TrendingUp size={32} className="mb-2" />
                <p className="text-[10px] uppercase tracking-widest">Awaiting Campaign Data</p>
                </div>
            )}
            </div>
        </div>
      </div>
    </div>
  );
};

export default MarketingPanel;
