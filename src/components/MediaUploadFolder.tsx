import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  CloudUpload,
  Download,
  Film,
  FolderOpen,
  FolderPlus,
  Image as ImageIcon,
  Loader2,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { DoctorMediaItem } from '../types';
import {
  deleteDoctorMediaFile,
  extractFilesFromDataTransfer,
  fetchDoctorMedia,
  formatFileSize,
  isPhotoOrVideo,
  uploadDoctorMediaFile,
} from '../utils/mediaApi';

interface MediaUploadFolderProps {
  doctorId: string;
  doctorName: string;
  onSetPortrait?: (url: string) => void;
  onSetOfficePhoto?: (url: string) => void;
  onCountChange?: (count: number) => void;
}

const FOLDERS = [
  'Doctor & Office Photos',
  'Clinical & Adjusting Videos',
  'Event & Social Media',
  'General',
] as const;

interface UploadJob {
  tempId: string;
  fileName: string;
  sizeBytes: number;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  error?: string;
}

export const MediaUploadFolder: React.FC<MediaUploadFolderProps> = ({
  doctorId,
  doctorName,
  onSetPortrait,
  onSetOfficePhoto,
  onCountChange,
}) => {
  const [items, setItems] = useState<DoctorMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFolder, setSelectedFolder] = useState<string>(FOLDERS[0]);
  const [filterFolder, setFilterFolder] = useState<string>('All');
  const [isDragging, setIsDragging] = useState(false);
  const [jobs, setJobs] = useState<UploadJob[]>([]);
  const [previewItem, setPreviewItem] = useState<DoctorMediaItem | null>(null);
  const [appliedMsg, setAppliedMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    const list = (await fetchDoctorMedia(doctorId)).filter(
      (item) => !item.folderName.startsWith('XRay:')
    );
    setItems(list);
    onCountChange?.(list.length);
    setLoading(false);
  }, [doctorId, onCountChange]);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  const enqueueUploads = useCallback(
    async (entries: { file: File; subfolder: string }[]) => {
      if (entries.length === 0) return;

      for (const { file, subfolder } of entries) {
        const tempId = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const targetFolder =
          subfolder ||
          (file.type.startsWith('video/')
            ? 'Clinical & Adjusting Videos'
            : selectedFolder);

        setJobs((prev) => [
          {
            tempId,
            fileName: file.name,
            sizeBytes: file.size,
            progress: 2,
            status: 'uploading',
          },
          ...prev,
        ]);

        try {
          const uploaded = await uploadDoctorMediaFile({
            doctorId,
            folderName: targetFolder,
            file,
            onProgress: (pct) => {
              setJobs((prev) =>
                prev.map((j) => (j.tempId === tempId ? { ...j, progress: pct } : j))
              );
            },
          });

          setItems((prev) => {
            const next = [uploaded, ...prev];
            onCountChange?.(next.length);
            return next;
          });
          setJobs((prev) =>
            prev.map((j) =>
              j.tempId === tempId ? { ...j, progress: 100, status: 'done' } : j
            )
          );
        } catch (err) {
          setJobs((prev) =>
            prev.map((j) =>
              j.tempId === tempId
                ? {
                    ...j,
                    status: 'error',
                    error: err instanceof Error ? err.message : 'Upload failed',
                  }
                : j
            )
          );
        }
      }
    },
    [doctorId, selectedFolder, onCountChange]
  );

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const extracted = await extractFilesFromDataTransfer(e.dataTransfer);
    if (extracted.length === 0) {
      setJobs((prev) => [
        {
          tempId: `warn-${Date.now()}`,
          fileName: 'Unsupported files skipped',
          sizeBytes: 0,
          progress: 0,
          status: 'error',
          error: 'Please drop photo (JPG, PNG, WEBP, HEIC) or video (MP4, MOV, WEBM) files or folders.',
        },
        ...prev,
      ]);
      return;
    }
    await enqueueUploads(extracted);
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter(
      (f) => !f.name.startsWith('.') && isPhotoOrVideo(f)
    );
    e.target.value = '';
    if (files.length === 0) return;
    await enqueueUploads(
      files.map((file) => {
        const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || '';
        const folderPart = relPath.includes('/') ? relPath.split('/')[0] : '';
        return { file, subfolder: folderPart };
      })
    );
  };

  const handleDelete = async (item: DoctorMediaItem) => {
    const ok = await deleteDoctorMediaFile(item.id);
    if (ok) {
      setItems((prev) => {
        const next = prev.filter((i) => i.id !== item.id);
        onCountChange?.(next.length);
        return next;
      });
      if (previewItem?.id === item.id) setPreviewItem(null);
    }
  };

  const allFolderNames = useMemo(() => {
    const set = new Set<string>(['All', ...FOLDERS]);
    items.forEach((i) => set.add(i.folderName));
    return Array.from(set);
  }, [items]);

  const visibleItems = useMemo(() => {
    if (filterFolder === 'All') return items;
    return items.filter((i) => i.folderName === filterFolder);
  }, [items, filterFolder]);

  const photoCount = items.filter((i) => i.contentType.startsWith('image/')).length;
  const videoCount = items.filter((i) => i.contentType.startsWith('video/')).length;

  return (
    <div className="space-y-5">
      {/* Target Folder Picker */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500 mr-1">Upload into folder:</span>
          {FOLDERS.map((folder) => (
            <button
              key={folder}
              type="button"
              onClick={() => setSelectedFolder(folder)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all inline-flex items-center gap-1.5 ${
                selectedFolder === folder
                  ? 'bg-navy-900 text-white border-navy-900 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-navy-300'
              }`}
            >
              <FolderOpen className="w-3 h-3" />
              {folder}
            </button>
          ))}
        </div>

        <div className="text-xs font-semibold text-slate-500">
          {photoCount} photo{photoCount !== 1 ? 's' : ''} · {videoCount} video
          {videoCount !== 1 ? 's' : ''} stored
        </div>
      </div>

      {/* Drag & Drop Folder Zone */}
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!isDragging) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (e.currentTarget === e.target) setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-7 text-center transition-all ${
          isDragging
            ? 'border-gold-500 bg-gold-50/70 scale-[1.01] shadow-md'
            : 'border-slate-300 bg-slate-50/70 hover:border-navy-400 hover:bg-slate-50'
        }`}
      >
        <div className="w-12 h-12 rounded-2xl bg-navy-900 text-gold-300 flex items-center justify-center mx-auto shadow-sm mb-3">
          <CloudUpload className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-navy-950">
          {isDragging
            ? 'Drop Photos, Videos, or Entire Folder Here!'
            : `Drag & Drop Photos, Videos, or a Folder for ${doctorName}`}
        </h3>
        <p className="text-xs text-slate-500 mt-1 max-w-lg mx-auto">
          Supports JPG, PNG, WEBP, HEIC photos and MP4, MOV, WEBM videos (up to 50 MB per file).
          You can drop individual files or drag an entire folder straight from your computer.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5 mt-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <ImageIcon className="w-3.5 h-3.5 text-gold-300" />
            Choose Photos / Videos
          </button>

          <button
            type="button"
            onClick={() => folderInputRef.current?.click()}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-gold-50 text-navy-900 border border-slate-300 hover:border-gold-400 text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <FolderPlus className="w-3.5 h-3.5 text-gold-600" />
            Upload Entire Folder
          </button>
        </div>

        {/* Hidden Inputs */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/*"
          onChange={handleFileInputChange}
          className="hidden"
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          // @ts-expect-error webkitdirectory is supported across Chrome, Safari, Edge, Firefox
          webkitdirectory=""
          directory=""
          onChange={handleFileInputChange}
          className="hidden"
        />
      </div>

      {/* Live Upload Queue */}
      {jobs.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Upload Activity
            </span>
            <button
              type="button"
              onClick={() => setJobs((prev) => prev.filter((j) => j.status === 'uploading'))}
              className="text-[11px] font-semibold text-slate-500 hover:text-navy-900"
            >
              Clear Finished
            </button>
          </div>
          {jobs.map((job) => (
            <div
              key={job.tempId}
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                job.status === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : job.status === 'done'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-white border-slate-200 text-navy-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold truncate flex items-center gap-1.5">
                  {job.status === 'uploading' && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-gold-600 shrink-0" />
                  )}
                  {job.status === 'done' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  )}
                  {job.fileName}
                  {job.sizeBytes > 0 && (
                    <span className="text-[10.5px] opacity-65 font-normal">
                      ({formatFileSize(job.sizeBytes)})
                    </span>
                  )}
                </span>
                <span className="font-bold shrink-0">
                  {job.status === 'error' ? 'Error' : `${job.progress}%`}
                </span>
              </div>
              {job.status === 'uploading' && (
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
                  <div
                    className="h-full bg-gold-500 rounded-full transition-all duration-200"
                    style={{ width: `${job.progress}%` }}
                  />
                </div>
              )}
              {job.error && <p className="text-[11px] text-rose-700 mt-1">{job.error}</p>}
            </div>
          ))}
        </div>
      )}

      {appliedMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900 font-semibold flex items-center justify-between">
          <span>✓ {appliedMsg} — click &ldquo;Save My GSC 2027 Profile&rdquo; below to keep it!</span>
          <button type="button" onClick={() => setAppliedMsg(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Uploaded Folder Filter & Gallery */}
      <div className="space-y-3 pt-2 border-t border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {allFolderNames.map((fn) => {
              const cnt =
                fn === 'All' ? items.length : items.filter((i) => i.folderName === fn).length;
              if (fn !== 'All' && cnt === 0) return null;
              return (
                <button
                  key={fn}
                  type="button"
                  onClick={() => setFilterFolder(fn)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    filterFolder === fn
                      ? 'bg-navy-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {fn} ({cnt})
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="py-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading uploaded folder...
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400 bg-slate-50/60 rounded-xl border border-slate-100">
            No photos or videos uploaded in this folder yet. Drag &amp; drop files above to start!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {visibleItems.map((item) => {
              const isImg = item.contentType.startsWith('image/');
              const isVid = item.contentType.startsWith('video/');
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm flex flex-col"
                >
                  <div className="h-40 bg-navy-950 relative overflow-hidden flex items-center justify-center">
                    {isImg ? (
                      <img
                        src={item.url}
                        alt={item.fileName}
                        onClick={() => setPreviewItem(item)}
                        className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform duration-300"
                      />
                    ) : isVid ? (
                      <video
                        src={item.url}
                        controls
                        preload="metadata"
                        className="w-full h-full object-contain bg-black"
                      />
                    ) : (
                      <Film className="w-8 h-8 text-slate-400" />
                    )}
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-navy-950/75 text-white text-[10px] font-bold backdrop-blur-sm">
                      {item.folderName}
                    </span>
                  </div>

                  <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold text-navy-900 truncate" title={item.fileName}>
                        {item.fileName}
                      </p>
                      <p className="text-[10.5px] text-slate-400 mt-0.5">
                        {formatFileSize(item.sizeBytes)} ·{' '}
                        {new Date(item.uploadedAt).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
                      {isImg && onSetPortrait && (
                        <button
                          type="button"
                          onClick={() => {
                            onSetPortrait(item.url);
                            setAppliedMsg(`Set "${item.fileName}" as Official Doctor Portrait`);
                          }}
                          className="px-2 py-1 rounded-md bg-gold-50 hover:bg-gold-100 text-gold-800 border border-gold-200 text-[10px] font-bold inline-flex items-center gap-1"
                        >
                          <User className="w-2.5 h-2.5" />
                          Use Portrait
                        </button>
                      )}
                      {isImg && onSetOfficePhoto && (
                        <button
                          type="button"
                          onClick={() => {
                            onSetOfficePhoto(item.url);
                            setAppliedMsg(`Set "${item.fileName}" as Clinic Office Photo`);
                          }}
                          className="px-2 py-1 rounded-md bg-navy-50 hover:bg-navy-100 text-navy-800 border border-navy-200 text-[10px] font-bold inline-flex items-center gap-1"
                        >
                          <Building2 className="w-2.5 h-2.5" />
                          Use Office
                        </button>
                      )}
                      <a
                        href={`${item.url}?download=1`}
                        className="ml-auto p-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-navy-800"
                        title="Download file"
                      >
                        <Download className="w-3 h-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="p-1.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700"
                        title="Delete file"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Photo Lightbox Modal */}
      {previewItem && previewItem.contentType.startsWith('image/') && (
        <div
          className="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="text-xs font-bold text-navy-900 truncate">
                {previewItem.fileName} ({previewItem.folderName})
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewItem.url}
              alt={previewItem.fileName}
              className="w-full max-h-[75vh] object-contain bg-slate-900"
            />
          </div>
        </div>
      )}
    </div>
  );
};
