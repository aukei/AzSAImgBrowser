export type StorageType = 'blob' | 'file';

export interface ConnectionConfig {
  url: string;
  sas: string;
  type: StorageType;
}

export interface FileItem {
  name: string; // Full relative path from the root of container/share
  displayName: string; // The base name of the file or folder
  size: number; // Size in bytes
  lastModified: string; // Iso date string or readable date
  type: 'image' | 'text' | 'binary' | 'directory';
  url: string; // Full URL with SAS token for viewing/downloading
  contentType?: string;
}

export interface Breadcrumb {
  name: string;
  path: string; // Virtual folder path
}

export interface AzureError {
  message: string;
  code?: string;
  isCorsPossible?: boolean;
}
