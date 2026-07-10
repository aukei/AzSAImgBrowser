import { ConnectionConfig, FileItem, AzureError } from '../types';

/**
 * Parses an input string (which may be a combined URL with SAS, or just a clean URL)
 * and returns a ConnectionConfig object.
 */
export function parseAzureInput(input: string, type: 'blob' | 'file'): ConnectionConfig {
  const trimmed = input.trim();
  if (!trimmed) {
    return { url: '', sas: '', type };
  }

  try {
    const urlObj = new URL(trimmed);
    const sas = urlObj.search ? urlObj.search.substring(1) : ''; // Remove leading '?' if present
    
    // Clear search and hash params from the base URL
    urlObj.search = '';
    urlObj.hash = '';
    
    let url = urlObj.toString();
    // Strip trailing slash for easier path combining
    if (url.endsWith('/')) {
      url = url.slice(0, -1);
    }

    return {
      url,
      sas,
      type
    };
  } catch {
    // If it's not a full valid URL, treat it as a path and let standard URL constructors fail later or handle it gracefully
    return {
      url: trimmed.split('?')[0].replace(/\/$/, ''),
      sas: trimmed.includes('?') ? trimmed.split('?')[1] : '',
      type
    };
  }
}

/**
 * Checks if a filename is a browser-displayable image.
 */
export function isDisplayableImage(filename: string): boolean {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const imageExtensions = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif', 'jfif'];
  return imageExtensions.includes(ext);
}

/**
 * Checks if a filename is a browser-viewable text file.
 */
export function isViewableText(filename: string): boolean {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const textExtensions = [
    'txt', 'json', 'xml', 'md', 'js', 'ts', 'jsx', 'tsx', 'html', 'css', 
    'yaml', 'yml', 'csv', 'log', 'ini', 'conf', 'env', 'sh', 'bat', 'py'
  ];
  return textExtensions.includes(ext);
}

/**
 * Helper to get the generalized file type.
 */
export function getFileType(filename: string): 'image' | 'text' | 'binary' {
  if (isDisplayableImage(filename)) return 'image';
  if (isViewableText(filename)) return 'text';
  return 'binary';
}

/**
 * Encodes a path safely for Azure URLs, keeping '/' as actual slashes but encoding segments
 */
export function encodeAzurePath(pathStr: string): string {
  if (!pathStr) return '';
  return pathStr
    .split('/')
    .map(segment => encodeURIComponent(segment))
    .join('/');
}

/**
 * Builds the fully qualified URL for a resource with SAS token attached properly
 */
export function buildResourceUrl(baseUrl: string, relativePath: string, sasToken: string): string {
  const encodedPath = encodeAzurePath(relativePath);
  const separator = sasToken.startsWith('?') ? '' : '?';
  const cleanSas = sasToken.trim();
  
  // Combine base URL and relative path
  const fullBase = relativePath ? `${baseUrl}/${encodedPath}` : baseUrl;
  
  if (!cleanSas) {
    return fullBase;
  }
  return `${fullBase}${separator}${cleanSas}`;
}

/**
 * Parses XML string from Azure Blob Storage list container response.
 */
export function parseBlobListXml(xmlText: string, config: ConnectionConfig, currentPrefix: string): FileItem[] {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
  
  // Check for parse error
  const parserError = xmlDoc.querySelector('parsererror');
  if (parserError) {
    throw new Error(`XML Parse Error: ${parserError.textContent}`);
  }

  const items: FileItem[] = [];

  // Parse BlobPrefixes (virtual directories)
  const prefixes = xmlDoc.querySelectorAll('BlobPrefix');
  prefixes.forEach(prefix => {
    const nameNode = prefix.querySelector('Name');
    if (nameNode && nameNode.textContent) {
      const fullName = nameNode.textContent;
      // Get only the current subfolder's name (relative to prefix)
      let relativeSub = fullName;
      if (currentPrefix && fullName.startsWith(currentPrefix)) {
        relativeSub = fullName.substring(currentPrefix.length);
      }
      // Remove trailing slash for the display name
      const displayName = relativeSub.endsWith('/') ? relativeSub.slice(0, -1) : relativeSub;
      
      if (displayName) {
        items.push({
          name: fullName,
          displayName,
          size: 0,
          lastModified: '',
          type: 'directory',
          url: ''
        });
      }
    }
  });

  // Parse Blobs (files)
  const blobs = xmlDoc.querySelectorAll('Blob');
  blobs.forEach(blob => {
    const nameNode = blob.querySelector('Name');
    if (nameNode && nameNode.textContent) {
      const fullName = nameNode.textContent;
      
      // Get file size
      const sizeNode = blob.querySelector('Properties > Content-Length');
      const size = sizeNode && sizeNode.textContent ? parseInt(sizeNode.textContent, 10) : 0;
      
      // Get last modified
      const lmNode = blob.querySelector('Properties > Last-Modified');
      const lastModified = lmNode && lmNode.textContent ? lmNode.textContent : '';

      // Get Content Type
      const ctNode = blob.querySelector('Properties > Content-Type');
      const contentType = ctNode && ctNode.textContent ? ctNode.textContent : undefined;

      // Extract filename from full path
      let displayName = fullName;
      if (currentPrefix && fullName.startsWith(currentPrefix)) {
        displayName = fullName.substring(currentPrefix.length);
      }
      
      // Skip if this is a directory marker (sometimes Azure lists directories as 0-byte blobs with trailing slashes)
      if (displayName === '' || displayName.endsWith('/')) {
        return;
      }

      const type = getFileType(displayName);
      const url = buildResourceUrl(config.url, fullName, config.sas);

      items.push({
        name: fullName,
        displayName,
        size,
        lastModified,
        type,
        url,
        contentType
      });
    }
  });

  return items;
}

/**
 * Parses XML string from Azure File Share list directory response.
 */
export function parseFileListXml(xmlText: string, config: ConnectionConfig, currentDirectory: string): FileItem[] {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
  
  // Check for parse error
  const parserError = xmlDoc.querySelector('parsererror');
  if (parserError) {
    throw new Error(`XML Parse Error: ${parserError.textContent}`);
  }

  const items: FileItem[] = [];

  // Directory entries
  const directories = xmlDoc.querySelectorAll('Entries > Directory');
  directories.forEach(dir => {
    const nameNode = dir.querySelector('Name');
    if (nameNode && nameNode.textContent) {
      const name = nameNode.textContent;
      const fullPath = currentDirectory ? `${currentDirectory}/${name}` : name;
      
      items.push({
        name: fullPath,
        displayName: name,
        size: 0,
        lastModified: '',
        type: 'directory',
        url: ''
      });
    }
  });

  // File entries
  const files = xmlDoc.querySelectorAll('Entries > File');
  files.forEach(file => {
    const nameNode = file.querySelector('Name');
    if (nameNode && nameNode.textContent) {
      const name = nameNode.textContent;
      const fullPath = currentDirectory ? `${currentDirectory}/${name}` : name;
      
      // Properties sizing and modification date
      const sizeNode = file.querySelector('Properties > Content-Length');
      const size = sizeNode && sizeNode.textContent ? parseInt(sizeNode.textContent, 10) : 0;
      
      const lmNode = file.querySelector('Properties > Last-Modified') || file.querySelector('Last-Modified');
      const lastModified = lmNode && lmNode.textContent ? lmNode.textContent : '';

      const type = getFileType(name);
      const url = buildResourceUrl(config.url, fullPath, config.sas);

      items.push({
        name: fullPath,
        displayName: name,
        size,
        lastModified,
        type,
        url
      });
    }
  });

  return items;
}

/**
 * Fetch directory contents from the real Azure Storage REST API.
 */
export async function listAzureStorage(config: ConnectionConfig, currentPath: string): Promise<FileItem[]> {
  const { url, sas, type } = config;
  
  if (!url) {
    throw new Error('Storage Account URL is empty');
  }

  let requestUrl = '';
  
  if (type === 'blob') {
    // Blob list: append query parameters
    const params = new URLSearchParams();
    params.append('restype', 'container');
    params.append('comp', 'list');
    params.append('delimiter', '/');
    if (currentPath) {
      params.append('prefix', currentPath);
    }
    
    const sasQS = sas ? (sas.startsWith('?') ? sas.substring(1) : sas) : '';
    const queryStr = `${params.toString()}${sasQS ? `&${sasQS}` : ''}`;
    requestUrl = `${url}?${queryStr}`;
  } else {
    // File list: currentPath is part of the directory path
    const encodedPath = encodeAzurePath(currentPath);
    const basePath = encodedPath ? `${url}/${encodedPath}` : url;
    
    const params = new URLSearchParams();
    params.append('restype', 'directory');
    params.append('comp', 'list');
    
    const sasQS = sas ? (sas.startsWith('?') ? sas.substring(1) : sas) : '';
    const queryStr = `${params.toString()}${sasQS ? `&${sasQS}` : ''}`;
    requestUrl = `${basePath}?${queryStr}`;
  }

  try {
    const response = await fetch(requestUrl, {
      method: 'GET',
      headers: {
        // Prevent caching for real-time storage sync
        'Cache-Control': 'no-cache',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorCode = '';
      try {
        const errorDoc = new DOMParser().parseFromString(errorText, 'text/xml');
        errorCode = errorDoc.querySelector('Code')?.textContent || '';
      } catch {
        // ignore
      }
      
      throw {
        message: `HTTP Error ${response.status}: ${response.statusText || 'Azure returned an error.'}. ${errorCode ? `(${errorCode})` : ''}`,
        code: errorCode,
        isCorsPossible: response.status === 0 || errorText === ''
      } as AzureError;
    }

    const xmlText = await response.text();
    
    if (type === 'blob') {
      return parseBlobListXml(xmlText, config, currentPath);
    } else {
      return parseFileListXml(xmlText, config, currentPath);
    }
  } catch (err: any) {
    if (err.message && err.message.includes('Failed to fetch')) {
      throw {
        message: 'Failed to connect. This is typically a CORS configuration issue on your Azure Storage Account.',
        code: 'CorsError',
        isCorsPossible: true
      } as AzureError;
    }
    throw err;
  }
}

/**
 * Fetch Text file content from Azure Storage
 */
export async function fetchTextContent(fileUrl: string): Promise<string> {
  const response = await fetch(fileUrl);
  if (!response.ok) {
    throw new Error(`Failed to read text content: ${response.statusText}`);
  }
  return await response.text();
}

/**
 * Format bytes to readable string (e.g. 1.2 MB)
 */
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/**
 * Generates highly realistic mock storage data for Demo Mode.
 * This ensures the application is highly interactive and complete even
 * when the user is test-driving it.
 */
export function getMockStorageData(type: 'blob' | 'file', currentPath: string): FileItem[] {
  // Let's create a realistic mock structure with images, text, and binaries organized in virtual directories
  const mockBlobs: FileItem[] = [
    // Root items
    {
      name: 'README.md',
      displayName: 'README.md',
      size: 1542,
      lastModified: 'Thu, 09 Jul 2026 14:22:15 GMT',
      type: 'text',
      url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=800' // Using real unsplash for markdown/placeholder links
    },
    {
      name: 'project-proposal.pdf',
      displayName: 'project-proposal.pdf',
      size: 4210400,
      lastModified: 'Wed, 08 Jul 2026 09:12:00 GMT',
      type: 'binary',
      url: '#'
    },
    {
      name: 'logo.svg',
      displayName: 'logo.svg',
      size: 12400,
      lastModified: 'Mon, 06 Jul 2026 11:45:30 GMT',
      type: 'image',
      url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=300&auto=format&fit=crop'
    },
    // Virtual directories
    {
      name: 'assets/',
      displayName: 'assets',
      size: 0,
      lastModified: '',
      type: 'directory',
      url: ''
    },
    {
      name: 'documents/',
      displayName: 'documents',
      size: 0,
      lastModified: '',
      type: 'directory',
      url: ''
    },
    {
      name: 'backup_logs/',
      displayName: 'backup_logs',
      size: 0,
      lastModified: '',
      type: 'directory',
      url: ''
    },
  ];

  const assetsFolder: FileItem[] = [
    {
      name: 'assets/hero-banner.jpg',
      displayName: 'hero-banner.jpg',
      size: 845200,
      lastModified: 'Thu, 09 Jul 2026 15:30:00 GMT',
      type: 'image',
      url: 'https://images.unsplash.com/photo-1472214222555-d404758b1c42?q=80&w=800'
    },
    {
      name: 'assets/team-photo.png',
      displayName: 'team-photo.png',
      size: 2150000,
      lastModified: 'Wed, 08 Jul 2026 16:45:00 GMT',
      type: 'image',
      url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=800'
    },
    {
      name: 'assets/workspace.jpg',
      displayName: 'workspace.jpg',
      size: 1450120,
      lastModified: 'Tue, 07 Jul 2026 10:15:00 GMT',
      type: 'image',
      url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=800'
    },
    {
      name: 'assets/ui_components/',
      displayName: 'ui_components',
      size: 0,
      lastModified: '',
      type: 'directory',
      url: ''
    }
  ];

  const uiComponentsFolder: FileItem[] = [
    {
      name: 'assets/ui_components/button-active.png',
      displayName: 'button-active.png',
      size: 15400,
      lastModified: 'Tue, 07 Jul 2026 10:20:00 GMT',
      type: 'image',
      url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=400'
    },
    {
      name: 'assets/ui_components/sidebar-dark.png',
      displayName: 'sidebar-dark.png',
      size: 45200,
      lastModified: 'Tue, 07 Jul 2026 10:22:00 GMT',
      type: 'image',
      url: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?q=80&w=400'
    }
  ];

  const documentsFolder: FileItem[] = [
    {
      name: 'documents/annual-report.txt',
      displayName: 'annual-report.txt',
      size: 2450,
      lastModified: 'Mon, 06 Jul 2026 09:00:00 GMT',
      type: 'text',
      url: 'annual-report-mock-text'
    },
    {
      name: 'documents/config-prod.json',
      displayName: 'config-prod.json',
      size: 890,
      lastModified: 'Tue, 07 Jul 2026 14:10:00 GMT',
      type: 'text',
      url: 'config-json-mock-text'
    },
    {
      name: 'documents/notes.md',
      displayName: 'notes.md',
      size: 1205,
      lastModified: 'Wed, 08 Jul 2026 17:33:00 GMT',
      type: 'text',
      url: 'notes-md-mock-text'
    }
  ];

  const backupLogsFolder: FileItem[] = [
    {
      name: 'backup_logs/syslog_20260709.log',
      displayName: 'syslog_20260709.log',
      size: 14500,
      lastModified: 'Thu, 09 Jul 2026 00:05:00 GMT',
      type: 'text',
      url: 'syslog-mock-text'
    },
    {
      name: 'backup_logs/database_backup.sql',
      displayName: 'database_backup.sql',
      size: 45012000,
      lastModified: 'Thu, 09 Jul 2026 04:00:00 GMT',
      type: 'binary',
      url: '#'
    }
  ];

  // Return items matching the current path prefix
  if (currentPath === '') {
    return mockBlobs;
  } else if (currentPath === 'assets/') {
    return assetsFolder;
  } else if (currentPath === 'assets/ui_components/') {
    return uiComponentsFolder;
  } else if (currentPath === 'documents/') {
    return documentsFolder;
  } else if (currentPath === 'backup_logs/') {
    return backupLogsFolder;
  }

  return [];
}

/**
 * Returns mock text content for text viewer in Demo Mode.
 */
export function getMockTextContent(mockUrl: string): string {
  if (mockUrl === 'annual-report-mock-text') {
    return `=========================================
      ACME CORPORATION - ANNUAL REPORT 2026
=========================================

Date: July 2026
Author: Finance & Strategy Operations
Classification: Internal Only

EXECUTIVE SUMMARY:
Acme Corporation has observed extraordinary expansion in Q1-Q2 of fiscal year 2026. This was primarily driven by:
1. Scaling of our secure multi-cloud storage pipelines.
2. Introduction of serverless high-throughput processing queues.
3. Expanded partnership with regional digital service providers.

KEY METRICS (compared to FY2025):
- Gross Revenue: $14.2M (+24% YoY)
- Active Subscriptions: 154,200 (+18% YoY)
- Average Server Ingress: 4.2 PB/day
- Cloud Infrastructure ROI: 182%

STRATEGIC INITIATIVES FOR H2:
- Fully migrate legacy cold archiving schemes to zero-tier blob vaults.
- Expand client-side WebAssembly encryption suites for healthcare accounts.
- Reduce indexing latency for standard file share queries.

-----------------------------------------
End of Document. Confidential.
-----------------------------------------`;
  }

  if (mockUrl === 'config-json-mock-text') {
    return `{
  "environment": "production",
  "version": "4.12.3",
  "storage": {
    "provider": "azure",
    "account": "acmeprodstorage",
    "retentionDays": 90,
    "redundancy": "RA-GRS",
    "features": {
      "blobVersioning": true,
      "softDelete": true,
      "secureTransferRequired": true
    }
  },
  "api": {
    "timeoutMs": 5000,
    "maxPayloadBytes": 52428800,
    "rateLimits": {
      "authenticated": 5000,
      "anonymous": 60
    }
  },
  "monitoring": {
    "enabled": true,
    "logLevel": "info",
    "telemetryIntervalMs": 30000
  }
}`;
  }

  if (mockUrl === 'notes-md-mock-text') {
    return `# Storage Browser Project Notes

This scratchpad contains current tasks and operational notes for the deployment of our new Azure Storage browser app.

## Completed Tasks
- [x] Create project skeleton with Vite, React, Tailwind, and Motion.
- [x] Establish standard Azure connection model with URL + SAS pairing.
- [x] Configure responsive bento grid for workspace listing.
- [x] Implement robust XML parser matching REST API structures.

## Active Backlog
- [ ] Implement virtualization for deep-nested folders.
- [ ] Connect multi-file selector download ZIP builder.
- [ ] Refine scroll animations and transition delays.

## Useful Links
- [Azure Blob Service REST Documentation](https://learn.microsoft.com/en-us/rest/api/storageservices/blob-service-rest-api)
- [Azure File Service REST Documentation](https://learn.microsoft.com/en-us/rest/api/storageservices/file-service-rest-api)
- [Tailwind CSS Reference](https://tailwindcss.com/)`;
  }

  if (mockUrl === 'syslog-mock-text') {
    return `2026-07-09T00:00:01.412Z [INFO] syslog rotation complete.
2026-07-09T00:00:05.110Z [INFO] Connecting to database cluster 'acme-db-primary' (host: 10.0.4.15)...
2026-07-09T00:00:06.824Z [INFO] Successfully established 48 persistent worker threads.
2026-07-09T00:01:12.339Z [WARN] Ingress queue length exceeded soft warning limit (current: 412).
2026-07-09T00:01:15.912Z [INFO] Auto-scale group 'prod-compute-asg' spawned 2 new instances.
2026-07-09T00:05:00.002Z [INFO] Starting scheduled backup script 'daily_snapshot.sh'...
2026-07-09T00:05:10.518Z [INFO] Created cloud snapshot index ID: 'snap-9182390'. Size: 42.9 GB.
2026-07-09T00:05:11.200Z [INFO] Backup sync with Azure Storage Account complete. Status: SUCCESS.
2026-07-09T01:30:22.189Z [ERROR] Authentication failure on Gateway /api/v2/auth from IP: 198.51.100.41 (Code: TokenExpired).
2026-07-09T02:45:51.101Z [INFO] Memory compaction complete. Freed 412MB heap space.`;
  }

  return `File Content for ${mockUrl}. Since this is a demo, direct file viewing has fetched this content placeholder.`;
}
