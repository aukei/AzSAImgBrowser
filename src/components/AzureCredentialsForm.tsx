import React, { useState, useEffect } from 'react';
import { ConnectionConfig, AzureError } from '../types';
import { parseAzureInput } from '../utils/azure';
import { Database, Key, HelpCircle, Eye, EyeOff, RefreshCw, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';

interface AzureCredentialsFormProps {
  onConnect: (config: ConnectionConfig, isDemo: boolean) => void;
  onDisconnect: () => void;
  isLoading: boolean;
  connectedConfig: ConnectionConfig | null;
  error: AzureError | null;
  isDemo: boolean;
}

export default function AzureCredentialsForm({
  onConnect,
  onDisconnect,
  isLoading,
  connectedConfig,
  error,
  isDemo
}: AzureCredentialsFormProps) {
  const [urlInput, setUrlInput] = useState('');
  const [sasInput, setSasInput] = useState('');
  const [storageType, setStorageType] = useState<'blob' | 'file'>('blob');
  const [showSas, setShowSas] = useState(false);

  // Sync inputs with state if connected or in demo mode
  useEffect(() => {
    if (isDemo) {
      setUrlInput(storageType === 'blob' 
        ? 'https://acmeprodstorage.blob.core.windows.net/media'
        : 'https://acmeprodstorage.file.core.windows.net/shares'
      );
      setSasInput('sv=2021-08-06&ss=bf&srt=co&sp=r&se=2030-01-01T00:00:00Z&sig=DEMO_ONLY_SAS_TOKEN_FOR_BROWSING_ASSETS_READ_ONLY');
    } else if (connectedConfig) {
      setUrlInput(connectedConfig.url);
      setSasInput(connectedConfig.sas);
      setStorageType(connectedConfig.type);
    }
  }, [connectedConfig, isDemo, storageType]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;

    // Parse URL input automatically to see if the user pasted a combined URL with SAS
    const parsed = parseAzureInput(urlInput, storageType);
    
    // Use the parsed SAS if the input SAS is empty, otherwise use the explicitly provided SAS
    const finalSas = parsed.sas || sasInput.trim();
    
    onConnect({
      url: parsed.url,
      sas: finalSas,
      type: storageType
    }, false);
  };

  const handleStartDemo = () => {
    onConnect({
      url: storageType === 'blob' 
        ? 'https://acmeprodstorage.blob.core.windows.net/media'
        : 'https://acmeprodstorage.file.core.windows.net/shares',
      sas: 'sv=2021-08-06&ss=bf&srt=co&sp=r&se=2030-01-01T00:00:00Z&sig=DEMO_ONLY_SAS_TOKEN_FOR_BROWSING_ASSETS_READ_ONLY',
      type: storageType
    }, true);
  };

  const handleClear = () => {
    setUrlInput('');
    setSasInput('');
    onDisconnect();
  };

  const isConnected = !!connectedConfig || isDemo;

  return (
    <div id="azure-credentials-form" className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-[#0078d4]" />
          <h2 className="font-semibold text-slate-800 text-base font-sans">Azure Connection</h2>
        </div>
        
        {isConnected && (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
            isDemo ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-green-50 text-green-700 border border-green-200'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isDemo ? 'bg-amber-500' : 'bg-green-500'} animate-pulse`} />
            {isDemo ? 'Demo Mode Active' : 'Connected'}
          </span>
        )}
      </div>

      {/* Storage Type Selector */}
      <div className="mb-5">
        <label className="text-xs font-medium text-slate-500 uppercase tracking-wider block mb-2">
          Destination Service Type
        </label>
        <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            disabled={isConnected && !isDemo}
            onClick={() => setStorageType('blob')}
            className={`py-2 px-3 text-xs font-medium rounded-lg transition-all duration-150 ${
              storageType === 'blob'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            } disabled:opacity-70`}
          >
            Azure Blob Container
          </button>
          <button
            type="button"
            disabled={isConnected && !isDemo}
            onClick={() => setStorageType('file')}
            className={`py-2 px-3 text-xs font-medium rounded-lg transition-all duration-150 ${
              storageType === 'file'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            } disabled:opacity-70`}
          >
            Azure File Share
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Endpoint Input */}
        <div>
          <label className="text-xs font-medium text-slate-700 block mb-1.5">
            {storageType === 'blob' ? 'Blob Container URL' : 'File Share URL'}
          </label>
          <div className="relative">
            <input
              type="url"
              required
              disabled={isConnected}
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder={
                storageType === 'blob'
                  ? 'https://mystorageaccount.blob.core.windows.net/mycontainer'
                  : 'https://mystorageaccount.file.core.windows.net/myshare'
              }
              className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0078d4]/20 focus:border-[#0078d4] transition-all disabled:opacity-75 disabled:bg-slate-50"
            />
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Tip: You can paste the full Azure URL including the SAS token key directly!
          </p>
        </div>

        {/* SAS Token Input */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-slate-700">
              Shared Access Signature (SAS) Token
            </label>
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Key className="w-3 h-3 text-slate-300" /> Read-only SAS required
            </span>
          </div>
          <div className="relative">
            <input
              type={showSas ? 'text' : 'password'}
              disabled={isConnected}
              value={sasInput}
              onChange={(e) => setSasInput(e.target.value)}
              placeholder="sv=2021-08-06&ss=bf&srt=co&sp=r..."
              className="w-full text-sm border border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0078d4]/20 focus:border-[#0078d4] transition-all font-mono disabled:opacity-75 disabled:bg-slate-50"
            />
            {sasInput && (
              <button
                type="button"
                onClick={() => setShowSas(!showSas)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
              >
                {showSas ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row gap-2">
          {!isConnected ? (
            <>
              <button
                type="submit"
                disabled={isLoading || !urlInput.trim()}
                className="flex-1 bg-[#0078d4] hover:bg-[#006cc1] active:bg-[#005ea5] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm py-2.5 px-4 rounded-xl shadow-sm hover:shadow transition-all flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <span>Connect Storage</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleStartDemo}
                className="bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-semibold text-sm py-2.5 px-4 rounded-xl shadow-sm hover:shadow transition-all flex items-center justify-center gap-1.5"
                title="Explore the file browser using high-fidelity mock Azure contents instantly!"
              >
                <Sparkles className="w-4 h-4" />
                <span>Try Demo</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleClear}
              className="w-full bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 font-semibold text-sm py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              <span>Disconnect & Reset</span>
            </button>
          )}
        </div>
      </form>

      {/* Error Panel */}
      {error && (
        <div className="mt-5 p-4 bg-rose-50 border border-rose-100 rounded-xl flex gap-3">
          <AlertCircle className="w-5 h-5 text-rose-500 flex-none mt-0.5" />
          <div className="text-xs text-rose-800 space-y-1.5">
            <p className="font-semibold">Connection Failed</p>
            <p className="leading-relaxed">{error.message}</p>
            {error.isCorsPossible && (
              <p className="text-[11px] text-rose-600 leading-relaxed font-medium">
                💡 Is CORS configured? Azure rejects direct browser requests unless your Storage Account CORS settings explicitly permit your origin. Follow the guide below to configure CORS.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
