
import JSZip from 'jszip';
import { FileSystemItem } from '../types';

export const fileImportService = {
  /**
   * Generates a unique ID
   */
  generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  },

  /**
   * Determines language based on extension
   */
  getLanguage(filename: string): string {
    const ext = filename.split('.').pop()?.toLowerCase();
    const map: Record<string, string> = {
      ts: 'typescript',
      tsx: 'typescript',
      js: 'javascript',
      jsx: 'javascript',
      html: 'html',
      css: 'css',
      json: 'json',
      md: 'markdown',
      py: 'python',
      java: 'java',
      c: 'c',
      cpp: 'cpp',
    };
    return map[ext || ''] || 'plaintext';
  },

  /**
   * Helper to ensure a directory path exists in the generated item list
   * Returns the ID of the final folder in the path
   */
  ensurePath(
    pathParts: string[], 
    items: FileSystemItem[], 
    pathMap: Map<string, string>,
    rootParentId: string | null
  ): string | null {
    if (pathParts.length === 0) return rootParentId;

    let currentParentId = rootParentId;
    let currentPath = '';

    for (const part of pathParts) {
      const prevPath = currentPath;
      currentPath = currentPath ? `${currentPath}/${part}` : part;

      if (pathMap.has(currentPath)) {
        currentParentId = pathMap.get(currentPath)!;
      } else {
        // Create new folder
        const newFolderId = this.generateId();
        items.push({
          id: newFolderId,
          name: part,
          type: 'folder',
          parentId: currentParentId,
        });
        pathMap.set(currentPath, newFolderId);
        currentParentId = newFolderId;
      }
    }

    return currentParentId;
  },

  /**
   * Parse a FileList from <input type="file" webkitdirectory>
   */
  async parseFolderUpload(fileList: FileList): Promise<FileSystemItem[]> {
    const items: FileSystemItem[] = [];
    const pathMap = new Map<string, string>(); // Maps "folder/subfolder" -> ID

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      // webkitRelativePath example: "Project/src/index.ts"
      const pathParts = file.webkitRelativePath.split('/');
      const fileName = pathParts.pop(); // "index.ts"
      const folderParts = pathParts; // ["Project", "src"]

      // Skip hidden files/folders (starting with .)
      if (fileName?.startsWith('.') || folderParts.some(p => p.startsWith('.'))) continue;

      // Ensure directory structure exists
      const parentId = this.ensurePath(folderParts, items, pathMap, null);

      if (fileName) {
        const text = await file.text();
        items.push({
          id: this.generateId(),
          name: fileName,
          type: 'file',
          parentId: parentId,
          content: text,
          language: this.getLanguage(fileName)
        });
      }
    }

    return items;
  },

  /**
   * Parse a ZIP file
   */
  async parseZipFile(file: File): Promise<FileSystemItem[]> {
    const zip = new JSZip();
    const loadedZip = await zip.loadAsync(file);
    const items: FileSystemItem[] = [];
    const pathMap = new Map<string, string>();

    // JSZip doesn't always guarantee order, so we iterate keys
    for (const relativePath of Object.keys(loadedZip.files)) {
      const zipEntry = loadedZip.files[relativePath];

      // Skip hidden files or __MACOSX garbage
      if (relativePath.includes('__MACOSX') || relativePath.split('/').some(p => p.startsWith('.'))) continue;

      const pathParts = relativePath.split('/').filter(p => p.length > 0);
      
      if (zipEntry.dir) {
        // Explicit directory entry
        this.ensurePath(pathParts, items, pathMap, null);
      } else {
        // File entry
        const fileName = pathParts.pop();
        const folderParts = pathParts;
        
        const parentId = this.ensurePath(folderParts, items, pathMap, null);

        // Try to read as text. If it looks like a binary file based on ext, maybe skip content or base64
        // For simplicity in this AI Studio context, we assume text or skip common binary
        const ext = fileName?.split('.').pop()?.toLowerCase();
        const binaryExts = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'pdf', 'exe', 'bin', 'zip'];
        
        let content = '';
        if (binaryExts.includes(ext || '')) {
             // For images, we could load as base64, but for now let's just mark it
             content = "[Binary File]";
        } else {
             content = await zipEntry.async('string');
        }

        if (fileName) {
          items.push({
            id: this.generateId(),
            name: fileName,
            type: 'file',
            parentId: parentId,
            content: content,
            language: this.getLanguage(fileName)
          });
        }
      }
    }

    return items;
  }
};
