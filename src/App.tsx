import React, { useState, useEffect, useCallback } from 'react';
import { ConnectionConfig, FileItem, AzureError } from './types';
import { listAzureStorage, getMockStorageData } from './utils/azure';
import AzureCredentialsForm from './components/AzureCredentialsForm';
import FileExplorer from './components/FileExplorer';
import FilePreviewPanel from './components/FilePreviewPanel';
import CorsGuide from './components/CorsGuide';
import { 
  Cloud, 
  Layers, 
  HelpCircle, 
  CheckCircle2, 
  Info, 
  FolderSearch,
  Sparkles,
  ShieldCheck,
  Compass,
  ArrowRight
} from 'lucide-react';

export default function App() {
  // Connection states
  const [connectedConfig, setConnectedConfig] = useState<ConnectionConfig | null>(null);
  const [isDemo, setIsDemo] = useState<boolean>(false);
  
  // Browsing states
  const [currentPath, setCurrentPath] = useState<string>('');
  const [files, setFiles] = useState<FileItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);
  
  // Utility states
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<AzureError | null>(null);

  // Fetch or list storage files
  const fetchDirectoryItems = useCallback(async (config: ConnectionConfig, path: string, demoMode: boolean) => {
    setIsLoading(true);
    setError(null);
    
    try {
      if (demoMode) {
        // Load offline demo data
        // Small synthetic timeout to feel authentic and display loaders elegantly
        await new Promise(resolve => setTimeout(resolve, 500));
        const mockItems = getMockStorageData(config.type, path);
        setFiles(mockItems);
      } else {
        // Query live Azure API
        const items = await listAzureStorage(config, path);
        setFiles(items);
      }
    } catch (err: any) {
      console.error('Azure Fetch Error:', err);
      setError({
        message: err.message || 'An unexpected error occurred while listing the storage resource.',
        code: err.code,
        isCorsPossible: err.isCorsPossible || false
      });
      // Rollback config to trigger setup page
      if (path === '') {
        setConnectedConfig(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Handle connection trigger from form
  const handleConnect = (config: ConnectionConfig, triggerDemo: boolean) => {
    setCurrentPath('');
    setSelectedFile(null);
    setFiles([]);
    setIsDemo(triggerDemo);
    setConnectedConfig(config);
    
    fetchDirectoryItems(config, '', triggerDemo);
  };

  // Disconnect & Reset forms
  const handleDisconnect = () => {
    setConnectedConfig(null);
    setIsDemo(false);
    setCurrentPath('');
    setFiles([]);
    setSelectedFile(null);
    setError(null);
  };

  // Trigger manual refresh for the current working directory
  const handleRefresh = () => {
    if (connectedConfig) {
      fetchDirectoryItems(connectedConfig, currentPath, isDemo);
    }
  };

  // Traverses into subfolder paths
  const handleNavigatePath = (newPath: string) => {
    setCurrentPath(newPath);
    setSelectedFile(null); // Clear selected preview on folder change
    if (connectedConfig) {
      fetchDirectoryItems(connectedConfig, newPath, isDemo);
    }
  };

  const isConnected = !!connectedConfig || isDemo;

  // Extract storage account name from URL for display in status bar
  const storageAccountName = connectedConfig?.url 
    ? (new URL(connectedConfig.url).hostname.split('.')[0])
    : 'mystorageaccount';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col antialiased selection:bg-blue-100 selection:text-blue-900">
      {/* Top Professional Header Navigation with Azure Blue #0078d4 theme color */}
      <header className="sticky top-0 z-40 bg-[#0078d4] text-white px-6 py-3.5 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-white/20 rounded flex items-center justify-center font-bold text-lg select-none">
            A
          </div>
          <div>
            <h1 className="font-semibold text-white text-base tracking-tight leading-none flex items-center gap-1.5">
              Azure Storage Explorer
            </h1>
            <p className="text-[10px] text-white/80 font-medium uppercase tracking-wider mt-1">
              Cloud Assets MIME Visualizer & SAS Portal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="hidden md:inline-flex items-center gap-1.5 text-white/95 font-medium bg-white/10 px-2.5 py-1 rounded">
            <ShieldCheck className="w-3.5 h-3.5 text-white" />
            Direct Secure Link (CORS Client)
          </span>
          <span className="text-white/30">|</span>
          <div className="text-[11px] font-semibold text-white/90 font-mono">
            UTC {new Date().toISOString().substring(0, 10)}
          </div>
        </div>
      </header>

      {/* Main Container Layout */}
      <main className="flex-1 max-w-[1536px] w-full mx-auto p-4 md:p-6 lg:p-8 space-y-6">
        
        {!isConnected ? (
          /* PRE-CONNECTED ENTRY SCREEN */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Setup Form */}
            <div className="lg:col-span-5 space-y-6">
              <AzureCredentialsForm
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                isLoading={isLoading}
                connectedConfig={connectedConfig}
                error={error}
                isDemo={isDemo}
              />
              
              <CorsGuide />
            </div>

            {/* Aesthetic Onboarding Dashboard Information */}
            <div className="lg:col-span-7 bg-white border border-slate-300 rounded-xl p-8 shadow-xs space-y-6 self-stretch flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold text-[#0078d4] uppercase tracking-widest bg-blue-50/80 px-2.5 py-1 rounded border border-blue-100">
                  Storage Management
                </span>
                <h2 className="text-xl md:text-2xl font-bold text-slate-800 tracking-tight mt-3">
                  Direct client-side browsing for Azure containers
                </h2>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                  Browse, review, and view files hosted on your Azure Blob Storage or Azure File Shares. By using standard browser-native Azure REST pipelines, this client bypasses third-party servers entirely. Your credentials stay purely local.
                </p>

                {/* Grid features list */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 pt-6 border-t border-slate-100 text-sm">
                  <div className="flex gap-3">
                    <div className="p-1.5 bg-blue-50 text-[#0078d4] rounded h-8 w-8 flex items-center justify-center flex-none font-bold">
                      📁
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-800">Unified S3/Azure Tree Navigation</h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Seamlessly navigate virtual hierarchies for Blobs (delimiter folders) and true directories for Azure Files.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded h-8 w-8 flex items-center justify-center flex-none font-bold">
                      🖼️
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-800">Visual Image Canvas</h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Interactive zoom, rotate, download, and copy properties for browser-supported images (WebP, PNG, SVG, JPG, etc).
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <div className="p-1.5 bg-teal-50 text-teal-600 rounded h-8 w-8 flex items-center justify-center flex-none font-bold">
                      📄
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-800">Full Code & Text Viewer</h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        In-browser viewing with line numbers and structured scrolling for markdown notes, configs, logs, and codes.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <div className="p-1.5 bg-amber-50 text-amber-600 rounded h-8 w-8 flex items-center justify-center flex-none font-bold">
                      🔒
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-800">Secure Read-Only Scope</h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Engineered purely for listing, searching, and previewing. No upload, update, or destructive deletion calls.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Instant Try Demo callout */}
              <div className="bg-gradient-to-r from-slate-50 to-blue-50/20 border border-slate-200/80 rounded-lg p-4 flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
                <div className="space-y-1 text-center sm:text-left">
                  <p className="text-xs font-bold text-slate-700">Don't have a Storage SAS token ready?</p>
                  <p className="text-[11px] text-slate-400">Click the Try Demo button to explore a high-fidelity workspace with mock files immediately.</p>
                </div>
                <button
                  onClick={() => handleConnect({
                    url: 'https://acmeprodstorage.blob.core.windows.net/media',
                    sas: 'sv=2021-08-06&ss=bf&srt=co&sp=r&se=2030-01-01T00:00:00Z&sig=DEMO_ONLY_SAS_TOKEN_FOR_BROWSING_ASSETS_READ_ONLY',
                    type: 'blob'
                  }, true)}
                  className="flex-none bg-[#0078d4] hover:bg-[#006cc1] text-white font-bold text-xs px-4 py-2 rounded flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  <span>Launch Interactive Demo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* WORKSPACE VIEW (CONNECTED STATE) */
          <div className="space-y-6">
            
            {/* Quick collapsible credential drawer / header */}
            <div className="bg-white border border-slate-300 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
              <div className="flex flex-col md:flex-row md:items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${isDemo ? 'bg-amber-500' : 'bg-green-500'} animate-pulse`} />
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    {connectedConfig?.type === 'blob' ? 'Azure Blob Container' : 'Azure File Share'}
                  </span>
                </div>
                <span className="hidden md:inline text-slate-300">|</span>
                <span className="text-xs text-slate-500 font-mono truncate max-w-sm md:max-w-md lg:max-w-lg" title={connectedConfig?.url}>
                  URL: {connectedConfig?.url}
                </span>
                {isDemo && (
                  <span className="bg-amber-100/60 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded border border-amber-200 flex items-center gap-1 font-sans">
                    <Sparkles className="w-3 h-3" /> DEMO STORAGE
                  </span>
                )}
              </div>
              
              <button
                onClick={handleDisconnect}
                className="self-start md:self-auto text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded border border-rose-200/50 transition-colors"
              >
                Disconnect
              </button>
            </div>

            {/* Explorer + Preview bento block */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Explorer Panel (7 columns) */}
              <div className="lg:col-span-7">
                <FileExplorer
                  files={files}
                  currentPath={currentPath}
                  onNavigatePath={handleNavigatePath}
                  onSelectFile={setSelectedFile}
                  selectedFile={selectedFile}
                  onRefresh={handleRefresh}
                  isLoading={isLoading}
                  storageType={connectedConfig?.type || 'blob'}
                />
              </div>

              {/* Right Preview Panel (5 columns) */}
              <div className="lg:col-span-5 h-full">
                <FilePreviewPanel
                  file={selectedFile}
                  onClose={() => setSelectedFile(null)}
                  isDemo={isDemo}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Azure Telemetry Status Bar Footer */}
      <footer className="h-9 bg-slate-800 text-white flex items-center px-6 text-[10px] justify-between shrink-0 select-none mt-auto">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 font-medium">
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-slate-400'}`}></span>
            {isConnected 
              ? `CONNECTED: "${storageAccountName}" Storage Service`
              : 'STATE: Disconnected (Awaiting Setup)'
            }
          </span>
          {isConnected && (
            <>
              <span className="text-slate-600">|</span>
              <span className="text-slate-300">SAS SCOPE: READ ONLY</span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-300">{isDemo ? 'SAS LIFETIME: INFINITE (DEMO)' : 'SAS LIFETIME: VALID'}</span>
            </>
          )}
        </div>
        <div className="font-mono text-slate-400 text-[9px] uppercase tracking-wider">
          Azure REST API: 2022-11-02
        </div>
      </footer>
    </div>
  );
}

