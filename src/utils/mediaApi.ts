import { DoctorMediaItem } from '../types';

export const MEDIA_CHUNK_SIZE = 196608; // 192 KB per chunk (matches Worker)
export const MAX_MEDIA_FILE_BYTES = 150 * 1024 * 1024; // 150 MB per file for phone videos & full-res photos

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

export async function fetchDoctorMedia(doctorId?: string): Promise<DoctorMediaItem[]> {
  try {
    const query = doctorId ? `?doctorId=${encodeURIComponent(doctorId)}` : '';
    const res = await fetch(`/api/media${query}`);
    if (!res.ok) return [];
    const data = (await res.json()) as { ok?: boolean; items?: DoctorMediaItem[] };
    return data.items ?? [];
  } catch {
    return [];
  }
}

export async function uploadDoctorMediaFile(params: {
  doctorId: string;
  folderName: string;
  file: File;
  onProgress?: (percent: number) => void;
}): Promise<DoctorMediaItem> {
  const { doctorId, folderName, file, onProgress } = params;
  if (file.size > MAX_MEDIA_FILE_BYTES) {
    throw new Error(
      `"${file.name}" is larger than 150 MB — please drop huge videos directly into the Google Drive folder link below.`
    );
  }
  if (file.size === 0) {
    throw new Error(`"${file.name}" is empty.`);
  }

  const chunkCount = Math.ceil(file.size / MEDIA_CHUNK_SIZE);
  const initRes = await fetch('/api/media/init', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      doctorId,
      folderName,
      fileName: file.name,
      contentType: file.type || guessContentType(file.name),
      sizeBytes: file.size,
      chunkCount,
    }),
  });
  if (!initRes.ok) {
    throw new Error(`Could not initialize upload for "${file.name}"`);
  }
  const initData = (await initRes.json()) as { ok: boolean; item: DoctorMediaItem; error?: string };
  if (!initData.ok || !initData.item) {
    throw new Error(initData.error || 'Upload initialization failed');
  }

  const mediaId = initData.item.id;
  onProgress?.(5);

  for (let i = 0; i < chunkCount; i++) {
    const start = i * MEDIA_CHUNK_SIZE;
    const end = Math.min(file.size, start + MEDIA_CHUNK_SIZE);
    const slice = file.slice(start, end);
    const buf = await slice.arrayBuffer();
    const dataB64 = arrayBufferToBase64(buf);

    const chunkRes = await fetch('/api/media/chunk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mediaId,
        chunkIndex: i,
        dataB64,
      }),
    });
    if (!chunkRes.ok) {
      throw new Error(`Failed uploading chunk ${i + 1}/${chunkCount} of "${file.name}"`);
    }
    const pct = Math.min(100, Math.round(((i + 1) / chunkCount) * 95) + 5);
    onProgress?.(pct);
  }

  return initData.item;
}

export async function deleteDoctorMediaFile(mediaId: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/media/file/${encodeURIComponent(mediaId)}`, {
      method: 'DELETE',
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function guessContentType(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  const map: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    heic: 'image/heic',
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    webm: 'video/webm',
    m4v: 'video/mp4',
    avi: 'video/x-msvideo',
    dcm: 'application/dicom',
    dicom: 'application/dicom',
    pdf: 'application/pdf',
  };
  return map[ext] || 'application/octet-stream';
}

export function isPhotoOrVideo(file: File): boolean {
  const type = file.type || guessContentType(file.name);
  return type.startsWith('image/') || type.startsWith('video/');
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Recursively extracts all photo/video Files from a drag-and-drop event,
 * supporting both individual files and entire dropped folders.
 */
export async function extractFilesFromDataTransfer(
  dataTransfer: DataTransfer,
  allowAnyFile = false
): Promise<{ file: File; subfolder: string }[]> {
  const results: { file: File; subfolder: string }[] = [];

  const readEntry = async (entry: FileSystemEntry, parentFolder: string): Promise<void> => {
    if (entry.isFile) {
      const fileEntry = entry as FileSystemFileEntry;
      await new Promise<void>((resolve) => {
        fileEntry.file(
          (f) => {
            if (!f.name.startsWith('.') && (allowAnyFile || isPhotoOrVideo(f))) {
              results.push({ file: f, subfolder: parentFolder });
            }
            resolve();
          },
          () => resolve()
        );
      });
    } else if (entry.isDirectory) {
      const dirEntry = entry as FileSystemDirectoryEntry;
      const reader = dirEntry.createReader();
      const readAll = async (): Promise<FileSystemEntry[]> => {
        const all: FileSystemEntry[] = [];
        while (true) {
          const batch = await new Promise<FileSystemEntry[]>((resolve) => {
            reader.readEntries(
              (entries) => resolve(entries),
              () => resolve([])
            );
          });
          if (batch.length === 0) break;
          all.push(...batch);
        }
        return all;
      };
      const children = await readAll();
      for (const child of children) {
        await readEntry(child, entry.name || parentFolder);
      }
    }
  };

  const items = Array.from(dataTransfer.items || []);
  const hasWebkitEntries = items.some(
    (it) => typeof (it as DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null }).webkitGetAsEntry === 'function'
  );

  if (hasWebkitEntries) {
    for (const item of items) {
      const entry = (
        item as DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null }
      ).webkitGetAsEntry?.();
      if (entry) {
        await readEntry(entry, '');
      }
    }
  }

  if (results.length === 0 && dataTransfer.files.length > 0) {
    for (const file of Array.from(dataTransfer.files)) {
      if (!file.name.startsWith('.') && (allowAnyFile || isPhotoOrVideo(file))) {
        results.push({ file, subfolder: '' });
      }
    }
  }

  return results;
}
