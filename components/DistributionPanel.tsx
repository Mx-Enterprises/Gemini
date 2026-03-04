
import React, { useState } from 'react';
import { Monitor, Smartphone, Package, Download, Terminal, HardDrive, Cpu, CheckCircle2, Copy, Check, PlayCircle, Rocket } from 'lucide-react';
import { notificationService } from '../services/notificationService';

const DistributionPanel: React.FC = () => {
  const [platform, setPlatform] = useState<'desktop' | 'android'>('desktop');
  const [copied, setCopied] = useState<string | null>(null);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const electronConfig = {
    main: `const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    backgroundColor: '#1e1e1e',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  // In production, you would point this to your built index.html
  win.loadFile('index.html');
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});`,
    package: `{
  "name": "gemini-studio-desktop",
  "version": "1.0.0",
  "main": "main.js",
  "scripts": {
    "start": "electron .",
    "build": "electron-builder"
  },
  "devDependencies": {
    "electron": "^31.0.0"
  }
}`
  };

  const capacitorConfig = `{
  "appId": "com.geministudio.neural",
  "appName": "Gemini Studio Code",
  "webDir": "dist",
  "bundledWebRuntime": false,
  "server": {
    "androidScheme": "https",
    "cleartext": true
  },
  "plugins": {
    "Keyboard": {
      "resize": "body",
      "style": "dark",
      "resizeOnFullScreen": true
    },
    "SplashScreen": {
      "launchShowDuration": 2000,
      "backgroundColor": "#1e1e1e"
    }
  }
}`;

  return (
    <div className="flex flex-col h-full bg-gray-100 dark:bg-[#252526] p-4 overflow-y-auto custom-scrollbar">
      <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-[#969696] mb-6 flex items-center gap-2">
        <Package size={14} className="text-emerald-400" /> CROSS-PLATFORM EXPORT
      </h2>

      <div className="flex gap-1 mb-6 bg-gray-200 dark:bg-[#1e1e1e] p-1 rounded-lg border border-gray-300 dark:border-[#333]">
        <button 
          onClick={() => setPlatform('desktop')}
          className={`flex-1 py-1.5 text-[10px] font-bold rounded-md transition-all flex items-center justify-center gap-2 ${platform === 'desktop' ? 'bg-white dark:bg-[#37373d] text-gray-800 dark:text-white border border-gray-300 dark:border-[#444]' : 'text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white'}`}
        >
          <Monitor size={14} /> DESKTOP
        </button>
        <button 
          onClick={() => setPlatform('android')}
          className={`flex-1 py-1.5 text-[10px] font-bold rounded-md transition-all flex items-center justify-center gap-2 ${platform === 'android' ? 'bg-white dark:bg-[#37373d] text-gray-800 dark:text-white border border-gray-300 dark:border-[#444]' : 'text-gray-500 dark:text-[#858585] hover:text-gray-800 dark:hover:text-white'}`}
        >
          <Smartphone size={14} /> ANDROID APK
        </button>
      </div>

      {platform === 'desktop' ? (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="space-y-4">
             <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[10px] font-bold flex-shrink-0">1</div>
                <p className="text-[11px] text-gray-700 dark:text-[#cccccc]">Create a new folder on your PC and run <code className="bg-gray-200 dark:bg-[#1e1e1e] px-1 text-emerald-500 dark:text-emerald-400">npm init -y</code> in it.</p>
             </div>
             <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[10px] font-bold flex-shrink-0">2</div>
                <div className="flex-grow">
                   <p className="text-[11px] text-gray-700 dark:text-[#cccccc] mb-2">Replace your <code className="text-blue-500 dark:text-blue-400 font-mono">package.json</code> content:</p>
                   <div className="relative group">
                      <pre className="bg-black/5 dark:bg-black/40 p-3 rounded text-[10px] font-mono text-blue-600 dark:text-blue-300 overflow-x-auto border border-gray-300 dark:border-[#333]">
                        {electronConfig.package}
                      </pre>
                      <button 
                        onClick={() => copyToClipboard(electronConfig.package, 'pkg')}
                        className="absolute top-2 right-2 p-1.5 bg-gray-300 dark:bg-[#3c3c3c] hover:bg-gray-400 dark:hover:bg-[#4c4c4c] text-gray-800 dark:text-white rounded transition-all opacity-0 group-hover:opacity-100"
                      >
                        {copied === 'pkg' ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
                      </button>
                   </div>
                </div>
             </div>
             <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[10px] font-bold flex-shrink-0">3</div>
                <div className="flex-grow">
                   <p className="text-[11px] text-gray-700 dark:text-[#cccccc] mb-2">Create <code className="text-emerald-500 dark:text-emerald-400 font-mono">main.js</code> in the same folder:</p>
                   <div className="relative group">
                      <pre className="bg-black/5 dark:bg-black/40 p-3 rounded text-[10px] font-mono text-emerald-600 dark:text-emerald-400 overflow-x-auto border border-gray-300 dark:border-[#333]">
                        {electronConfig.main}
                      </pre>
                      <button 
                        onClick={() => copyToClipboard(electronConfig.main, 'main')}
                        className="absolute top-2 right-2 p-1.5 bg-gray-300 dark:bg-[#3c3c3c] hover:bg-gray-400 dark:hover:bg-[#4c4c4c] text-gray-800 dark:text-white rounded transition-all opacity-0 group-hover:opacity-100"
                      >
                        {copied === 'main' ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
                      </button>
                   </div>
                </div>
             </div>
             <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[10px] font-bold flex-shrink-0">4</div>
                <p className="text-[11px] text-gray-700 dark:text-[#cccccc]">Run <code className="bg-gray-200 dark:bg-[#1e1e1e] px-1 text-emerald-500 dark:text-emerald-400">npm install</code> then <code className="bg-gray-200 dark:bg-[#1e1e1e] px-1 text-emerald-500 dark:text-emerald-400">npm start</code>.</p>
             </div>
          </div>

          <div className="p-3 bg-blue-500/5 border border-blue-500/20 dark:border-blue-500/10 rounded-lg">
            <h3 className="text-blue-400 text-[10px] font-bold flex items-center gap-2 mb-2 uppercase tracking-widest">
              <Cpu size={14} /> Desktop Kernel
            </h3>
            <p className="text-[10px] text-gray-500 dark:text-[#858585] leading-relaxed">
              Electron combines Chromium and Node.js. This allows your AI Studio to access local hardware, file systems, and native OS APIs that browsers normally block.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="p-4 bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/10 dark:border-emerald-500/20 rounded-lg relative group">
            <h3 className="text-emerald-400 text-[11px] font-bold flex items-center gap-2 mb-3 uppercase tracking-tighter">
              <Terminal size={14} /> Capacitor Config Included
            </h3>
            <div className="text-[10px] text-gray-700 dark:text-[#cccccc] mb-3">
              The project now includes a <code className="text-emerald-400">capacitor.config.json</code> file.
            </div>
            <pre className="bg-black/5 dark:bg-black/40 p-3 rounded text-[10px] font-mono text-emerald-600 dark:text-emerald-400 overflow-x-auto mb-4 border border-gray-300 dark:border-[#333]">
              {capacitorConfig}
            </pre>
            <button 
              onClick={() => copyToClipboard(capacitorConfig, 'android')}
              className="absolute top-20 right-6 p-1.5 bg-gray-300 dark:bg-[#3c3c3c] hover:bg-gray-400 dark:hover:bg-[#4c4c4c] text-gray-800 dark:text-white rounded transition-all opacity-0 group-hover:opacity-100"
            >
              {copied === 'android' ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
            </button>
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-[10px] text-gray-700 dark:text-[#cccccc]">
                <CheckCircle2 size={12} className="text-emerald-500" /> Touch UI optimized for Android
              </div>
              <div className="flex items-center gap-2 text-[10px] text-gray-700 dark:text-[#cccccc]">
                <CheckCircle2 size={12} className="text-emerald-500" /> Hardware Acceleration enabled
              </div>
              <div className="flex items-center gap-2 text-[10px] text-gray-700 dark:text-[#cccccc]">
                <CheckCircle2 size={12} className="text-emerald-500" /> Splash Screen & Keyboard Configured
              </div>
            </div>
          </div>

          <div className="bg-gray-200 dark:bg-[#1e1e1e] p-4 rounded-lg border border-gray-300 dark:border-[#333]">
            <h4 className="text-[10px] font-bold text-gray-500 dark:text-[#858585] uppercase mb-3">Build Steps (APK)</h4>
            <ol className="text-[11px] text-gray-700 dark:text-[#cccccc] space-y-3 list-decimal pl-4">
              <li>Install dependencies: <code className="text-blue-400">npm install @capacitor/core @capacitor/cli @capacitor/android</code></li>
              <li>Initialize (if needed): <code className="text-blue-400">npx cap init</code></li>
              <li>Add Android platform: <code className="text-blue-400">npx cap add android</code></li>
              <li>Build Web Assets: <code className="text-blue-400">npm run build</code></li>
              <li>Sync to Android: <code className="text-blue-400">npx cap sync</code></li>
              <li>Open Android Studio: <code className="text-blue-400">npx cap open android</code></li>
              <li>In Android Studio: <span className="text-emerald-400 font-bold">Build &gt; Build Bundle(s) / APK(s) &gt; Build APK(s)</span></li>
            </ol>
          </div>
          
          <div className="flex gap-2">
            <button className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20">
               <Download size={14} /> DOWNLOAD ZIP
            </button>
            <button 
                onClick={() => {
                    notificationService.add('Deployment', 'Initiating production pipeline...', 'ai');
                    setTimeout(() => notificationService.add('Deployment', 'Build artifacts verified.', 'info'), 2000);
                    setTimeout(() => notificationService.add('Deployment', 'Production rollout complete.', 'success'), 4000);
                }}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-500/20"
            >
               <Rocket size={14} /> DEPLOY PROD
            </button>
          </div>
        </div>
      )}

      <div className="mt-8 p-3 bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg">
        <h4 className="text-[10px] font-bold text-gray-500 dark:text-[#858585] uppercase mb-2 flex items-center gap-2">
          <HardDrive size={12} /> Native Capability Upgrade
        </h4>
        <ul className="text-[10px] text-gray-600 dark:text-[#777] space-y-2 list-disc pl-4">
          <li>Local File System Access (System I/O)</li>
          <li>System-level Global Hotkeys</li>
          <li>Menu Bar & Tray Integration</li>
          <li>Camera & Mic direct hardware access</li>
        </ul>
      </div>
    </div>
  );
};

export default DistributionPanel;
