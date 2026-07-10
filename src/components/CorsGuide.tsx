import React, { useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp, Copy, Check, ShieldCheck } from 'lucide-react';

export default function CorsGuide() {
  const [isOpen, setIsOpen] = useState(false);
  const [copiedText, setCopiedText] = useState<'origins' | 'headers' | 'xml' | null>(null);

  const handleCopy = (text: string, type: 'origins' | 'headers' | 'xml') => {
    navigator.clipboard.writeText(text);
    setCopiedText(type);
    setTimeout(() => setCopiedText(null), 2000);
  };

  return (
    <div id="azure-cors-guide" className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden shadow-sm transition-all duration-200">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-slate-100/60 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-sm">Facing CORS connection errors?</h3>
            <p className="text-xs text-slate-500 mt-0.5">Learn how to easily enable CORS in the Azure Portal.</p>
          </div>
        </div>
        <div>
          {isOpen ? (
            <ChevronUp className="w-5 h-5 text-slate-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-400" />
          )}
        </div>
      </button>

      {isOpen && (
        <div className="p-5 border-t border-slate-200 bg-white text-sm text-slate-600 space-y-4">
          <p className="leading-relaxed">
            By default, Azure Storage accounts block browsers from reading data directly due to <strong>CORS (Cross-Origin Resource Sharing)</strong> security policies. To allow this browser application to list and preview your files directly, configure CORS in your Azure Portal with these settings:
          </p>

          <div className="space-y-3">
            {/* Step 1 */}
            <div className="flex gap-3">
              <span className="flex-none flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-xs font-semibold text-slate-700">1</span>
              <div>
                <p className="font-medium text-slate-800">Navigate to CORS Settings</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Go to your Storage Account in the Azure Portal. In the left menu sidebar under <strong>Settings</strong>, select <strong>Resource sharing (CORS)</strong>.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex gap-3">
              <span className="flex-none flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-xs font-semibold text-slate-700">2</span>
              <div className="w-full space-y-2">
                <p className="font-medium text-slate-800">Add CORS Rules</p>
                <p className="text-xs text-slate-500">
                  Fill in a rule for <strong>Blob service</strong> (and/or <strong>File service</strong>) as follows:
                </p>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                  <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg flex flex-col justify-between col-span-1 md:col-span-2">
                    <div>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Allowed Origins</span>
                      <div className="space-y-2 mt-1.5">
                        <div className="p-2.5 bg-green-50/50 border border-green-200 rounded-lg">
                          <p className="text-xs font-bold text-green-800 flex items-center gap-1">
                            🛡️ Option A (Recommended - Strategy 2)
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">Restrict access strictly to this hosted explorer app:</p>
                          <div className="flex items-center justify-between gap-2 mt-1.5">
                            <code className="text-xs font-mono bg-white px-2 py-1 rounded border text-blue-700 font-semibold truncate select-all">
                              {typeof window !== 'undefined' ? window.location.origin : 'https://ais-pre-plsyvsu6ebztu2lborinvi-391986284676.asia-southeast1.run.app'}
                            </code>
                            <button
                              onClick={() => handleCopy(typeof window !== 'undefined' ? window.location.origin : 'https://ais-pre-plsyvsu6ebztu2lborinvi-391986284676.asia-southeast1.run.app', 'origins')}
                              className="text-xs flex items-center gap-1.5 text-slate-500 hover:text-slate-800 font-medium shrink-0"
                            >
                              {copiedText === 'origins' ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-green-500" />
                                  <span className="text-green-600 font-semibold">Copied!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="p-2 bg-slate-100/60 border border-slate-200 rounded-lg">
                          <p className="text-xs font-semibold text-slate-700">⚙️ Option B (Wildcard)</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">Allow any web domain to access (good for quick debugging):</p>
                          <div className="flex items-center justify-between gap-2 mt-1.5">
                            <code className="text-xs font-mono bg-white px-2 py-1 rounded border text-slate-600 font-semibold font-mono">*</code>
                            <button
                              onClick={() => handleCopy('*', 'xml')}
                              className="text-xs flex items-center gap-1.5 text-slate-500 hover:text-slate-800 font-medium shrink-0"
                            >
                              {copiedText === 'xml' ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-green-500" />
                                  <span className="text-green-600 font-semibold">Copied!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Allowed Methods</span>
                      <div className="flex flex-wrap gap-1">
                        {['GET', 'OPTIONS', 'HEAD'].map(m => (
                          <span key={m} className="text-[10px] font-mono bg-white px-1.5 py-0.5 rounded border font-semibold text-slate-700">{m}</span>
                        ))}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-2">Required methods to list folders, download, and render file contents.</p>
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Allowed & Exposed Headers</span>
                      <code className="text-xs font-mono bg-white px-2 py-1 rounded border text-blue-600 font-semibold">*</code>
                      <p className="text-[11px] text-slate-400 mt-1.5">Allows critical headers (like custom azure tags, lengths, and MIME-types).</p>
                    </div>
                    <button
                      onClick={() => handleCopy('*', 'headers')}
                      className="mt-3 text-xs flex items-center gap-1.5 text-slate-500 hover:text-slate-800 font-medium self-start"
                    >
                      {copiedText === 'headers' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-green-500" />
                          <span className="text-green-600 font-semibold">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Value</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Max Age</span>
                      <code className="text-xs font-mono bg-white px-2 py-1 rounded border text-slate-700 font-semibold">86400</code>
                      <p className="text-[11px] text-slate-400 mt-1.5">Instructs browsers to cache CORS authorization results for 24 hours.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex gap-3 pt-1">
              <span className="flex-none flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-xs font-semibold text-slate-700">3</span>
              <div>
                <p className="font-medium text-slate-800">Save</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click <strong>Save</strong> at the top of the CORS panel. Changes usually take effect within a few seconds!
                </p>
              </div>
            </div>
          </div>

          <div className="bg-green-50/50 border border-green-200/60 p-3 rounded-lg flex items-start gap-2.5 mt-2">
            <ShieldCheck className="w-5 h-5 text-green-600 flex-none mt-0.5" />
            <p className="text-xs text-green-800 leading-relaxed">
              <strong>Security Assurance:</strong> Since this application runs 100% locally inside your browser, your SAS Token and storage accounts are never transmitted to any external servers. Your credentials stay secure.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
