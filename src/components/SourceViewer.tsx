import React, { useState } from "react";
import { extensionFiles } from "../data/extensionFiles";
import { Folder, FileCode, Copy, Check, Info, Download, Terminal } from "lucide-react";

export const SourceViewer: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState(extensionFiles[0]);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  return (
    <div className="space-y-6">
      {/* Alert Tips */}
      <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/30 text-blue-800 dark:text-blue-400 rounded-xl p-4 flex gap-3">
        <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed space-y-1">
          <strong className="font-bold">Direct Workspace Integration Active</strong>
          <p className="opacity-90">
            These source files are fully populated and saved in the <code className="bg-blue-100/50 dark:bg-blue-950 px-1 py-0.5 rounded font-mono">/extension/</code> folder of this project's workspace. To download them directly and load them as an unpacked extension in Google Chrome, select the <strong className="font-semibold">Export to ZIP</strong> option from the AI Studio settings menu!
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* FILES SIDEBAR (4 Cols) */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-4 transition-colors duration-300">
          <div className="flex items-center gap-1.5 px-2">
            <Folder className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Chrome Extension Files</span>
          </div>

          <div className="space-y-1">
            {extensionFiles.map((file) => (
              <button
                key={file.name}
                onClick={() => {
                  setSelectedFile(file);
                  setCopied(false);
                }}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-left text-xs transition-all cursor-pointer ${
                  selectedFile.name === file.name
                    ? "bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-bold border-l-4 border-l-blue-500 pl-2"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                }`}
              >
                <span className="flex items-center gap-2">
                  <FileCode className={`w-4 h-4 ${selectedFile.name === file.name ? "text-blue-500" : "text-slate-400"}`} />
                  {file.name}
                </span>
                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded uppercase">
                  {file.language}
                </span>
              </button>
            ))}
          </div>

          {/* Quick installation instructions */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5 px-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">How to Load in Chrome</span>
            <ol className="text-[10px] text-slate-500 dark:text-slate-400 space-y-1.5 list-decimal pl-3.5 leading-normal">
              <li>Export this project workspace as a <strong className="font-semibold">ZIP</strong> or export to <strong className="font-semibold">GitHub</strong>.</li>
              <li>Unzip the files to locate the <code className="font-mono">/extension</code> directory.</li>
              <li>Navigate to <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">chrome://extensions</code> in Chrome.</li>
              <li>Toggle on <strong className="font-semibold">Developer mode</strong> in the top-right corner.</li>
              <li>Click <strong className="font-semibold">Load unpacked</strong> and select the extension directory.</li>
            </ol>
          </div>
        </div>

        {/* CODE VIEWER (8 Cols) */}
        <div className="lg:col-span-8 bg-slate-950 rounded-2xl shadow-lg border border-slate-900 overflow-hidden flex flex-col h-[540px]">
          
          {/* Header toolbar */}
          <div className="bg-slate-900 border-b border-slate-950 px-4 py-3 flex items-center justify-between flex-shrink-0">
            <div className="space-y-0.5">
              <span className="text-[10px] font-mono text-blue-400 font-semibold flex items-center gap-1.5">
                <Terminal className="w-3 h-3" /> extension/{selectedFile.path}
              </span>
              <p className="text-[11px] text-slate-400">
                {selectedFile.description}
              </p>
            </div>
            
            <button
              onClick={handleCopy}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer flex items-center gap-1"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy Code
                </>
              )}
            </button>
          </div>

          {/* Code display */}
          <div className="flex-1 overflow-auto p-4 font-mono text-xs text-slate-300 leading-relaxed bg-[#0d1117] selection:bg-blue-900/40">
            <pre className="whitespace-pre">
              <code>{selectedFile.content}</code>
            </pre>
          </div>

        </div>

      </div>
    </div>
  );
};
