import React, { useState, useEffect } from 'react';
import { FileItem } from '../types';
import { formatBytes, fetchTextContent, getMockTextContent } from '../utils/azure';
import { 
  X, 
  Download, 
  Copy, 
  Check, 
  ZoomIn, 
  ZoomOut, 
  RotateCw, 
  FileText, 
  File, 
  HardDrive, 
  Calendar, 
  Tag, 
  Globe, 
  Search,
  Sparkles,
  Maximize,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

interface FilePreviewPanelProps {
  file: FileItem | null;
  onClose: () => void;
  isDemo: boolean;
}

export default function FilePreviewPanel({
  file,
  onClose,
  isDemo
}: FilePreviewPanelProps) {
  const [textContent, setTextContent] = useState<string>('');
  const [textLoading, setTextLoading] = useState<boolean>(false);
  const [textError, setTextError] = useState<string>('');
  
  // Image interactive states
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  
  // Copy indicators
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const [copiedContent, setCopiedContent] = useState<boolean>(false);

  // Load text content when a text file is selected
  useEffect(() => {
    // Reset states when file changes
    setTextContent('');
    setTextError('');
    setZoom(1);
    setRotation(0);

    if (!file) return;

    if (file.type === 'text') {
      if (isDemo) {
        // Load mock text from demo dictionary
        setTextContent(getMockTextContent(file.url));
      } else {
        // Fetch live text from actual Azure storage
        setTextLoading(true);
        fetchTextContent(file.url)
          .then(content => {
            setTextContent(content);
            setTextLoading(false);
          })
          .catch(err => {
            setTextError(err.message || 'Failed to fetch file content. This could be due to CORS configuration or SAS permissions.');
            setTextLoading(false);
          });
      }
    }
  }, [file, isDemo]);

  const handleCopyUrl = () => {
    if (!file) return;
    // Copy URL (excluding SAS if they want, but copying full URL makes it immediately usable elsewhere)
    navigator.clipboard.writeText(file.url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleCopyContent = () => {
    if (!textContent) return;
    navigator.clipboard.writeText(textContent);
    setCopiedContent(true);
    setTimeout(() => setCopiedContent(false), 2000);
  };

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.25, 0.5));
  const handleResetImage = () => {
    setZoom(1);
    setRotation(0);
  };
  const handleRotate = () => setRotation(prev => (prev + 90) % 360);

  if (!file) {
    return (
      <div id="azure-file-preview-empty" className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm flex flex-col items-center justify-center text-center h-full min-h-[500px]">
        <div className="w-16 h-16 rounded-full bg-[#0078d4]/10 text-[#0078d4] flex items-center justify-center mb-4 border border-[#0078d4]/20 animate-pulse">
          <Globe className="w-7 h-7" />
        </div>
        <h3 className="font-semibold text-slate-800 text-base">No file selected</h3>
        <p className="text-xs text-slate-400 mt-2 max-w-[280px] leading-relaxed">
          Select any file inside the explorer to view comprehensive metadata and render instant visual previews.
        </p>
        <div className="mt-5 grid grid-cols-3 gap-2 w-full max-w-sm">
          <div className="border border-slate-100 p-2.5 rounded-xl bg-slate-50/50">
            <span className="text-[10px] font-semibold text-slate-400 uppercase block mb-1">Images</span>
            <p className="text-[11px] text-slate-600 font-medium font-sans">Full Zoom</p>
          </div>
          <div className="border border-slate-100 p-2.5 rounded-xl bg-slate-50/50">
            <span className="text-[10px] font-semibold text-slate-400 uppercase block mb-1">Text</span>
            <p className="text-[11px] text-slate-600 font-medium font-sans">Code Editor</p>
          </div>
          <div className="border border-slate-100 p-2.5 rounded-xl bg-slate-50/50">
            <span className="text-[10px] font-semibold text-slate-400 uppercase block mb-1">Binaries</span>
            <p className="text-[11px] text-slate-600 font-medium font-sans">Direct DL</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="azure-file-preview" className="bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col overflow-hidden h-full min-h-[500px]">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`p-2 rounded-lg ${
            file.type === 'image' ? 'bg-indigo-50 text-indigo-600' :
            file.type === 'text' ? 'bg-teal-50 text-teal-600' : 'bg-slate-100 text-slate-600'
          }`}>
            {file.type === 'image' && <Globe className="w-4.5 h-4.5" />}
            {file.type === 'text' && <FileText className="w-4.5 h-4.5" />}
            {file.type === 'binary' && <File className="w-4.5 h-4.5" />}
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-slate-800 text-sm truncate font-mono" title={file.displayName}>
              {file.displayName}
            </h3>
            <p className="text-[10px] text-slate-400 font-medium font-sans capitalize mt-0.5">
              Type: {file.type} {file.contentType ? `• ${file.contentType}` : ''}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Preview Screen */}
      <div className="flex-1 min-h-0 bg-slate-100/50 relative overflow-hidden flex flex-col">
        {/* Render Image */}
        {file.type === 'image' && (
          <div className="flex-1 relative overflow-hidden flex items-center justify-center p-4">
            <div 
              className="transition-transform duration-200 ease-out flex items-center justify-center max-h-[380px] max-w-[100%]"
              style={{ 
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
              }}
            >
              <img
                src={file.url}
                alt={file.displayName}
                referrerPolicy="no-referrer"
                className="max-h-[340px] max-w-full rounded-lg shadow-md object-contain select-none bg-white border border-slate-200/50"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  const fallback = document.getElementById('image-error-fallback');
                  if (fallback) fallback.classList.remove('hidden');
                }}
              />
            </div>

            {/* Error fallback within Image Area */}
            <div id="image-error-fallback" className="hidden absolute inset-0 bg-white flex flex-col items-center justify-center text-center p-6">
              <AlertTriangle className="w-10 h-10 text-amber-500 mb-2" />
              <p className="text-xs font-semibold text-slate-700">Image Rendering Blocked</p>
              <p className="text-[11px] text-slate-400 mt-1 max-w-[240px]">
                Unable to render. This typically occurs when credentials lack read rights or the Azure CORS policy blocks client-side requests.
              </p>
              <a
                href={file.url === '#' ? undefined : file.url}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
              >
                <span>Open Direct Link</span>
                <Maximize className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* Image Canvas Floating HUD Controls */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-xs px-3 py-1.5 rounded-full shadow-md border border-slate-200/50 flex items-center gap-2">
              <button
                onClick={handleZoomOut}
                disabled={zoom <= 0.5}
                className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-40 transition-colors"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-slate-700 w-12 text-center font-mono select-none">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={handleZoomIn}
                disabled={zoom >= 3}
                className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-40 transition-colors"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <div className="h-4 w-[1px] bg-slate-200" />
              <button
                onClick={handleRotate}
                className="p-1.5 text-slate-600 hover:text-slate-900 transition-colors"
                title="Rotate 90°"
              >
                <RotateCw className="w-4 h-4" />
              </button>
              <button
                onClick={handleResetImage}
                className="p-1 text-slate-400 hover:text-slate-700 text-[10px] font-bold px-1.5 hover:bg-slate-100 rounded"
                title="Reset Fit"
              >
                RESET
              </button>
            </div>
          </div>
        )}

        {/* Render Text */}
        {file.type === 'text' && (
          <div className="flex-1 flex flex-col min-h-0 bg-slate-900 text-slate-300 relative">
            {/* Copy Content bar */}
            <div className="flex items-center justify-between px-4 py-2 bg-slate-800 text-slate-400 border-b border-slate-950 text-xs select-none">
              <span className="font-mono text-[10px]">Document Viewer</span>
              <button
                onClick={handleCopyContent}
                disabled={!textContent || textLoading}
                className="flex items-center gap-1.5 hover:text-slate-100 font-semibold transition-colors disabled:opacity-50"
              >
                {copiedContent ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-green-400" />
                    <span className="text-green-400 font-bold">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>
            </div>

            {/* Editor Text Block */}
            <div className="flex-1 overflow-auto font-mono text-xs p-4 leading-relaxed scrollbar-thin">
              {textLoading ? (
                <div className="h-full flex flex-col items-center justify-center gap-2">
                  <ZoomIn className="w-5 h-5 animate-spin text-slate-500" />
                  <span className="text-slate-500">Streaming text document...</span>
                </div>
              ) : textError ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-4">
                  <AlertTriangle className="w-8 h-8 text-rose-500 mb-2" />
                  <p className="text-xs font-semibold text-rose-400">Unable to Fetch content</p>
                  <p className="text-[11px] text-slate-500 mt-1 max-w-[240px] leading-relaxed">
                    {textError}
                  </p>
                </div>
              ) : (
                <pre className="whitespace-pre overflow-x-auto">
                  {textContent.split('\n').map((line, idx) => (
                    <div key={idx} className="table-row">
                      <span className="table-cell text-right pr-4 text-slate-600 select-none w-8 border-r border-slate-800 mr-4">
                        {idx + 1}
                      </span>
                      <span className="table-cell pl-4 whitespace-pre">
                        {line || ' '}
                      </span>
                    </div>
                  ))}
                </pre>
              )}
            </div>
          </div>
        )}

        {/* Render Binary */}
        {file.type === 'binary' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-slate-50/50">
            <div className="p-4 bg-slate-100 rounded-2xl text-slate-400 mb-4 border border-slate-200/50">
              <File className="w-12 h-12 text-slate-400" />
            </div>
            <h4 className="font-bold text-slate-800 text-sm">Binary Content Preview</h4>
            <p className="text-xs text-slate-400 mt-2 max-w-[260px] leading-relaxed">
              Previews are not available directly in browser for binary files (e.g. zip packages, executables, installers).
            </p>
            
            {file.url !== '#' && (
              <a
                href={file.url}
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center gap-2 bg-[#0078d4] hover:bg-[#006cc1] active:bg-[#005ea5] text-white font-semibold text-xs px-5 py-2.5 rounded-xl shadow-xs transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download {file.displayName}</span>
              </a>
            )}
          </div>
        )}
      </div>

      {/* Property Drawer (Metadata information) */}
      <div className="p-5 border-t border-slate-100 bg-white">
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Object Properties
        </h4>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs text-slate-600 font-sans">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-slate-400" />
            <div>
              <span className="text-[10px] text-slate-400 block font-medium uppercase">File Size</span>
              <span className="font-semibold text-slate-700 font-mono">{formatBytes(file.size)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <div>
              <span className="text-[10px] text-slate-400 block font-medium uppercase">Modified</span>
              <span className="font-semibold text-slate-700 font-mono">
                {file.lastModified ? new Date(file.lastModified).toLocaleDateString() : 'Unknown'}
              </span>
            </div>
          </div>

          <div className="col-span-2 flex items-center gap-2 pt-1 border-t border-slate-100">
            <Tag className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <div className="min-w-0 flex-1">
              <span className="text-[10px] text-slate-400 block font-medium uppercase">Virtual Path</span>
              <span className="font-semibold text-slate-700 font-mono truncate block" title={file.name}>
                /{file.name}
              </span>
            </div>
          </div>
        </div>

        {/* Copy Shareable URL with SAS */}
        <div className="mt-4 flex gap-2">
          <button
            onClick={handleCopyUrl}
            disabled={file.url === '#'}
            className="flex-1 border border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-700 font-semibold text-xs py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5"
          >
            {copiedUrl ? (
              <>
                <Check className="w-3.5 h-3.5 text-green-500" />
                <span className="text-green-600 font-bold">SAS URL Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Shareable SAS URL</span>
              </>
            )}
          </button>
          
          {file.url !== '#' && (
            <a
              href={file.url}
              download={file.displayName}
              target="_blank"
              rel="noreferrer"
              className="px-3 border border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-600 rounded-lg transition-colors flex items-center justify-center"
              title="Download File"
            >
              <Download className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
