import React, { useState, useMemo } from 'react';
import { FileItem, Breadcrumb, StorageType } from '../types';
import { formatBytes } from '../utils/azure';
import { 
  Folder, 
  FolderOpen, 
  FileText, 
  FileCode, 
  File, 
  Grid, 
  List, 
  Search, 
  RefreshCw, 
  ChevronRight, 
  ArrowLeft, 
  ImageIcon, 
  Info,
  ExternalLink
} from 'lucide-react';

interface FileExplorerProps {
  files: FileItem[];
  currentPath: string;
  onNavigatePath: (path: string) => void;
  onSelectFile: (file: FileItem) => void;
  selectedFile: FileItem | null;
  onRefresh: () => void;
  isLoading: boolean;
  storageType: StorageType;
}

export default function FileExplorer({
  files,
  currentPath,
  onNavigatePath,
  onSelectFile,
  selectedFile,
  onRefresh,
  isLoading,
  storageType
}: FileExplorerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | 'image' | 'text' | 'binary'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Parse path into breadcrumbs
  const breadcrumbs = useMemo<Breadcrumb[]>(() => {
    const list: Breadcrumb[] = [{ name: 'Root', path: '' }];
    if (!currentPath) return list;

    const parts = currentPath.split('/').filter(Boolean);
    let accumPath = '';
    
    parts.forEach(part => {
      accumPath += part + '/';
      list.push({
        name: part,
        path: accumPath
      });
    });

    return list;
  }, [currentPath]);

  // Handle folder double click or click
  const handleFolderClick = (dirName: string) => {
    onNavigatePath(dirName);
    setSearchQuery(''); // Clear search on navigation
  };

  // Move up one directory level
  const handleGoUp = () => {
    if (!currentPath) return;
    const parts = currentPath.split('/').filter(Boolean);
    if (parts.length <= 1) {
      onNavigatePath('');
    } else {
      parts.pop();
      onNavigatePath(parts.join('/') + '/');
    }
  };

  // Filter and Search Logic
  const filteredItems = useMemo(() => {
    return files.filter(item => {
      // 1. Filter by search query (case insensitive)
      const matchesSearch = item.displayName.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;

      // 2. Filter by category (directories always match so they remain visible for traversal)
      if (item.type === 'directory') return true;

      if (activeCategory === 'all') return true;
      return item.type === activeCategory;
    });
  }, [files, searchQuery, activeCategory]);

  // Segregate folder items and file items to keep directories at the top (extremely natural!)
  const sortedItems = useMemo(() => {
    const dirs = filteredItems.filter(i => i.type === 'directory');
    const nonDirs = filteredItems.filter(i => i.type !== 'directory');
    
    // Sort directories alphabetically
    dirs.sort((a, b) => a.displayName.localeCompare(b.displayName));
    // Sort files alphabetically
    nonDirs.sort((a, b) => a.displayName.localeCompare(b.displayName));

    return [...dirs, ...nonDirs];
  }, [filteredItems]);

  // Statistics for footer/status
  const stats = useMemo(() => {
    const images = files.filter(f => f.type === 'image');
    const texts = files.filter(f => f.type === 'text');
    const binaries = files.filter(f => f.type === 'binary');
    const folders = files.filter(f => f.type === 'directory');
    
    return {
      images: images.length,
      texts: texts.length,
      binaries: binaries.length,
      folders: folders.length,
      totalFiles: images.length + texts.length + binaries.length
    };
  }, [files]);

  return (
    <div id="azure-file-explorer" className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col h-[700px]">
      {/* Search, Filter & Controls Bar */}
      <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col gap-3">
        {/* Breadcrumb line */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1 text-xs font-medium text-slate-500 overflow-x-auto pb-1 max-w-[80%] whitespace-nowrap scrollbar-thin">
            {breadcrumbs.map((bc, index) => (
              <React.Fragment key={bc.path}>
                {index > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" />}
                <button
                  type="button"
                  onClick={() => onNavigatePath(bc.path)}
                  className={`hover:text-blue-600 transition-colors font-mono py-1 px-1.5 rounded-md hover:bg-slate-100 ${
                    index === breadcrumbs.length - 1 ? 'text-slate-800 font-semibold bg-slate-100/80' : ''
                  }`}
                >
                  {bc.name}
                </button>
              </React.Fragment>
            ))}
          </div>

          <div className="flex items-center gap-1.5 self-end">
            {currentPath && (
              <button
                type="button"
                onClick={handleGoUp}
                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200"
                title="Go Up One Directory"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200 disabled:opacity-50"
              title="Refresh Current Folder"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-blue-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Search Input & Filtering Toggles */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search current directory..."
              className="w-full text-xs border border-slate-200 pl-9 pr-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 bg-white transition-all"
            />
          </div>

          <div className="flex gap-1.5 self-stretch">
            {/* Grid vs List view buttons */}
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/40">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-all ${
                  viewMode === 'grid' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-400 hover:text-slate-600'
                }`}
                title="Grid View (thumbnails)"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg transition-all ${
                  viewMode === 'list' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-400 hover:text-slate-600'
                }`}
                title="List View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Category filtering tags */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-thin">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-all border ${
              activeCategory === 'all'
                ? 'bg-[#0078d4]/10 text-[#0078d4] border-[#0078d4]/20 shadow-2xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            All Items ({sortedItems.length})
          </button>
          <button
            onClick={() => setActiveCategory('image')}
            className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-all border flex items-center gap-1 ${
              activeCategory === 'image'
                ? 'bg-[#0078d4]/10 text-[#0078d4] border-[#0078d4]/20 shadow-2xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <ImageIcon className="w-3 h-3" />
            Images ({stats.images})
          </button>
          <button
            onClick={() => setActiveCategory('text')}
            className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-all border flex items-center gap-1 ${
              activeCategory === 'text'
                ? 'bg-[#0078d4]/10 text-[#0078d4] border-[#0078d4]/20 shadow-2xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-3 h-3" />
            Text ({stats.texts})
          </button>
          <button
            onClick={() => setActiveCategory('binary')}
            className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-all border flex items-center gap-1 ${
              activeCategory === 'binary'
                ? 'bg-slate-100 text-slate-800 border-slate-200 shadow-2xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <File className="w-3 h-3" />
            Binaries ({stats.binaries})
          </button>
        </div>
      </div>

      {/* Main Files Display Panel */}
      <div className="flex-1 overflow-y-auto p-4 bg-slate-50/20">
        {isLoading ? (
          <div className="h-full flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
            <p className="text-sm font-medium text-slate-500">Querying Azure Storage...</p>
          </div>
        ) : sortedItems.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-200 rounded-xl bg-white m-2">
            <div className="p-3 bg-slate-100 rounded-full text-slate-400 mb-3">
              <FolderOpen className="w-8 h-8" />
            </div>
            <p className="text-sm font-semibold text-slate-800">No objects found</p>
            <p className="text-xs text-slate-500 mt-1 max-w-[280px]">
              This folder is empty, or there are no files matching your active search/category filter.
            </p>
            {searchQuery && (
              <button
                onClick={() => { setSearchQuery(''); setActiveCategory('all'); }}
                className="mt-4 text-xs font-semibold text-blue-600 hover:text-blue-700 px-3 py-1.5 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
              >
                Clear Search & Filters
              </button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          /* GRID VIEW CONFIGURATION */
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
            {sortedItems.map(item => {
              const isSelected = selectedFile?.name === item.name;
              const isDir = item.type === 'directory';

              return (
                <div
                  key={item.name}
                  onClick={() => isDir ? handleFolderClick(item.name) : onSelectFile(item)}
                  className={`group relative border rounded-xl overflow-hidden cursor-pointer transition-all duration-150 flex flex-col h-44 bg-white ${
                    isSelected 
                      ? 'border-[#0078d4] ring-2 ring-[#0078d4]/10 shadow-md' 
                      : 'border-slate-200 hover:border-slate-300 hover:shadow-xs'
                  }`}
                >
                  {/* Visual Preview / Thumbnail Area */}
                  <div className="flex-1 bg-slate-100 flex items-center justify-center relative overflow-hidden select-none border-b border-slate-100">
                    {isDir ? (
                      <div className="relative">
                        <Folder className="w-12 h-12 text-amber-400 group-hover:scale-105 transition-transform duration-150 fill-amber-100/30" />
                        <span className="absolute -bottom-1 -right-1 bg-amber-100 text-amber-800 text-[9px] font-bold px-1 py-0.5 rounded-md border border-amber-200 uppercase tracking-widest">
                          Dir
                        </span>
                      </div>
                    ) : item.type === 'image' && item.url !== '#' ? (
                      <img
                        src={item.url}
                        alt={item.displayName}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-200"
                        onError={(e) => {
                          // Fallback to Image icon if direct loading fails (e.g. CORS / Auth issue)
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                          const fallbackNode = target.nextSibling as HTMLDivElement;
                          if (fallbackNode) fallbackNode.style.display = 'flex';
                        }}
                      />
                    ) : null}

                    {/* Fallback & non-image icons */}
                    <div 
                      className="absolute inset-0 flex items-center justify-center bg-slate-50 text-slate-400"
                      style={{ display: isDir || (item.type === 'image' && item.url !== '#') ? 'none' : 'flex' }}
                    >
                      {item.type === 'image' && <ImageIcon className="w-8 h-8 text-indigo-400" />}
                      {item.type === 'text' && <FileText className="w-8 h-8 text-teal-400" />}
                      {item.type === 'binary' && <File className="w-8 h-8 text-slate-400" />}
                    </div>

                    {/* Hover floating quick label */}
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                      <span className="text-[9px] font-semibold bg-black/60 backdrop-blur-xs text-white px-1.5 py-0.5 rounded-md">
                        {isDir ? 'Open Folder' : 'Preview'}
                      </span>
                    </div>
                  </div>

                  {/* Metadata Text Box */}
                  <div className="p-3 bg-white">
                    <p className="text-xs font-semibold text-slate-700 truncate font-mono" title={item.displayName}>
                      {item.displayName}
                    </p>
                    <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400 font-medium">
                      <span>{isDir ? 'Folder' : formatBytes(item.size)}</span>
                      {item.lastModified && (
                        <span className="truncate max-w-[55%]">
                          {new Date(item.lastModified).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* LIST VIEW CONFIGURATION */
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-semibold text-[10px] uppercase tracking-wider border-b border-slate-200">
                  <th className="py-2.5 px-4">Name</th>
                  <th className="py-2.5 px-4 w-28">Type</th>
                  <th className="py-2.5 px-4 w-28 text-right">Size</th>
                  <th className="py-2.5 px-4 w-40">Modified</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700 font-mono">
                {sortedItems.map(item => {
                  const isSelected = selectedFile?.name === item.name;
                  const isDir = item.type === 'directory';

                  return (
                    <tr
                      key={item.name}
                      onClick={() => isDir ? handleFolderClick(item.name) : onSelectFile(item)}
                      className={`hover:bg-slate-50/75 cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#0078d4]/10 hover:bg-[#0078d4]/15 text-[#0078d4] font-semibold' : ''
                      }`}
                    >
                      <td className="py-2 px-4 flex items-center gap-2.5 truncate max-w-sm">
                        {isDir ? (
                          <Folder className="w-4.5 h-4.5 text-amber-400 flex-shrink-0" />
                        ) : item.type === 'image' ? (
                          <ImageIcon className="w-4.5 h-4.5 text-indigo-400 flex-shrink-0" />
                        ) : item.type === 'text' ? (
                          <FileText className="w-4.5 h-4.5 text-teal-400 flex-shrink-0" />
                        ) : (
                          <File className="w-4.5 h-4.5 text-slate-400 flex-shrink-0" />
                        )}
                        <span className="truncate" title={item.displayName}>
                          {item.displayName}
                        </span>
                      </td>
                      <td className="py-2 px-4 text-slate-500 capitalize font-sans">
                        {item.type}
                      </td>
                      <td className="py-2 px-4 text-right text-slate-500">
                        {isDir ? '—' : formatBytes(item.size)}
                      </td>
                      <td className="py-2 px-4 text-slate-400 text-[11px]">
                        {item.lastModified ? new Date(item.lastModified).toLocaleString() : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Explorer Footer Status line */}
      <div className="py-2.5 px-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500 font-medium">
        <div className="flex items-center gap-3">
          <span>Total: <strong>{stats.totalFiles}</strong> files, <strong>{stats.folders}</strong> folders</span>
        </div>
        <div className="flex items-center gap-1">
          <Info className="w-3.5 h-3.5 text-slate-400" />
          <span>SAS scope: read-only</span>
        </div>
      </div>
    </div>
  );
}
