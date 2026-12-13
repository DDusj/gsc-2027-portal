import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  ExternalLink,
  Eye,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { DoctorMediaItem } from '../types';
import {
  extractFilesFromDataTransfer,
  fetchDoctorMedia,
  formatFileSize,
  uploadDoctorMediaFile,
} from '../utils/mediaApi';
import { GSC_PHOTOS_DRIVE_URL } from '../utils/doctorHelpers';

export const SHARED_ALBUM_DOCTOR_ID = 'gsc-2027-shared';
const SHARED_ALBUM_FOLDER = 'GSC 2027 Photos and Videos';

interface UploadJob {
  tempId: string;
  fileName: string;
  sizeBytes: number;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  error?: string;
}

export const SharedMemoriesUploader: React.FC = () => {
  const [items, setItems] = useState<DoctorMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [jobs, setJobs] = useState<UploadJob[]>([]);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<DoctorMediaItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadShared = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchDoctorMedia(SHARED_ALBUM_DOCTOR_ID);
      setItems(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadShared();
  }, [loadShared]);

  const uploadEntries = useCallback(async (files: File[]) => {
    const valid = files.filter((f) => !f.name.startsWith('.') && f.size > 0);
    if (valid.length === 0) return;

    for (const file of valid) {
      const tempId = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setJobs((prev) => [
        {
          tempId,
          fileName: file.name,
          sizeBytes: file.size,
          progress: 3,
          status: 'uploading',
        },
        ...prev,
      ]);

      try {
        const uploaded = await uploadDoctorMediaFile({
          doctorId: SHARED_ALBUM_DOCTOR_ID,
          folderName: SHARED_ALBUM_FOLDER,
          file,
          onProgress: (pct) => {
            setJobs((prev) =>
              prev.map((j) => (j.tempId === tempId ? { ...j, progress: pct } : j))
            );
          },
        });
        setItems((prev) => [uploaded, ...prev]);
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
  }, []);

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    // Zero restrictions: accept any photo, video, or dropped folder files
    const extracted = await extractFilesFromDataTransfer(e.dataTransfer, true);
    if (extracted.length > 0) {
      await uploadEntries(extracted.map((x) => x.file));
      return;
    }
    const rawFiles = Array.from(e.dataTransfer.files || []);
    if (rawFiles.length > 0) {
      await uploadEntries(rawFiles);
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    await uploadEntries(files);
  };

  const photoCount = items.filter((i) => i.contentType.startsWith('image/')).length;
  const videoCount = items.filter((i) => i.contentType.startsWith('video/')).length;

  return (
    <div className="space-y-4">
      {/* Super-Simple Zero-Restriction Drag & Drop Upload Box */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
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
        className={`rounded-2xl border-2 border-dashed p-6 sm:p-7 text-center cursor-pointer transition-all select-none ${
          isDragging
            ? 'border-gold-400 bg-gold-500/20 scale-[1.01] shadow-lg'
            : 'border-white/30 bg-white/5 hover:border-gold-400 hover:bg-white/10'
        }`}
      >
        <div className="w-14 h-14 rounded-2xl bg-gold-500 text-navy-950 flex items-center justify-center mx-auto shadow-lg mb-3">
          <CloudUpload className="w-7 h-7" />
        </div>
        <p className="text-base sm:text-lg font-extrabold text-white leading-snug">
          {isDragging
            ? 'Drop Photos & Videos Right Here!'
            : 'Drag & Drop Photos or Videos Here'}
        </p>
        <p className="text-xs text-navy-200 mt-1.5 leading-relaxed">
          Or <strong className="text-gold-300 underline">tap anywhere in this box</strong> to choose
          files from your phone or computer — any photo or video format, no restrictions!
        </p>
        <div className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-navy-950 text-xs font-extrabold shadow-md transition-colors">
          <Upload className="w-4 h-4" />
          Choose Photos &amp; Videos
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFilePick}
          className="hidden"
        />
      </div>

      {/* Live Upload Activity */}
      {jobs.length > 0 && (
        <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
          {jobs.slice(0, 6).map((job) => (
            <div
              key={job.tempId}
              className={`rounded-xl px-3 py-2 text-xs border ${
                job.status === 'error'
                  ? 'bg-rose-950/70 border-rose-400/50 text-rose-200'
                  : job.status === 'done'
                    ? 'bg-emerald-950/70 border-emerald-400/50 text-emerald-200'
                    : 'bg-white/10 border-white/20 text-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate flex items-center gap-1.5 font-semibold" title={job.fileName}>
                  {job.status === 'uploading' && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-gold-300 shrink-0" />
                  )}
                  {job.status === 'done' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )}
                  <span className="truncate">{job.fileName}</span>
                </span>
                <span className="font-extrabold shrink-0">
                  {job.status === 'error' ? 'Error' : `${job.progress}%`}
                </span>
              </div>
              {job.status === 'uploading' && (
                <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden mt-1.5">
                  <div
                    className="h-full bg-gold-400 rounded-full transition-all duration-200"
                    style={{ width: `${job.progress}%` }}
                  />
                </div>
              )}
              {job.error && <p className="text-[10.5px] text-rose-200 mt-1">{job.error}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Action Row: "Click to See What's Been Shared" Icon + Direct Google Drive Folder */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            setGalleryOpen(true);
            void loadShared();
          }}
          className="w-full py-3 px-4 rounded-xl bg-white hover:bg-gold-50 text-navy-950 font-extrabold text-xs inline-flex items-center justify-center gap-2 shadow-md transition-colors"
        >
          <Eye className="w-4 h-4 text-gold-600 shrink-0" />
          <span>See What&apos;s Been Shared</span>
          <span className="px-2 py-0.5 rounded-full bg-navy-900 text-gold-300 text-[10px] font-extrabold">
            {loading ? '…' : items.length}
          </span>
        </button>

        <a
          href={GSC_PHOTOS_DRIVE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-3 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <FolderOpen className="w-4 h-4 text-gold-300 shrink-0" />
          <span>Open Google Drive Folder</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
        </a>
      </div>

      {/* Mini Thumbnail Strip Preview if items exist */}
      {items.length > 0 && (
        <button
          type="button"
          onClick={() => setGalleryOpen(true)}
          className="w-full rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 p-2.5 flex items-center justify-between gap-3 text-left transition-colors"
        >
          <div className="flex items-center gap-1.5 overflow-hidden">
            {items.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="w-10 h-10 rounded-lg bg-navy-900 border border-white/20 overflow-hidden shrink-0 flex items-center justify-center"
              >
                {item.contentType.startsWith('image/') ? (
                  <img
                    src={item.url}
                    alt={item.fileName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Film className="w-4 h-4 text-gold-300" />
                )}
              </div>
            ))}
            <div className="ml-1 min-w-0">
              <p className="text-[11.5px] font-bold text-white leading-tight">
                {items.length} Shared {items.length === 1 ? 'Memory' : 'Memories'}
              </p>
              <p className="text-[10px] text-navy-200">
                {photoCount} photo{photoCount !== 1 ? 's' : ''} · {videoCount} video
                {videoCount !== 1 ? 's' : ''} · Click to view gallery
              </p>
            </div>
          </div>
          <Eye className="w-4 h-4 text-gold-300 shrink-0" />
        </button>
      )}

      {/* Shared Photos & Videos Gallery Modal */}
      {galleryOpen && (
        <div
          className="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setGalleryOpen(false)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full max-h-[88vh] flex flex-col overflow-hidden text-navy-950"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-navy-950 text-white flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gold-500 text-navy-950 flex items-center justify-center shrink-0">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold leading-tight">
                    GSC 2027 Shared Photos &amp; Videos ({items.length})
                  </h3>
                  <p className="text-[11px] text-navy-200">
                    {photoCount} photo{photoCount !== 1 ? 's' : ''} · {videoCount} video
                    {videoCount !== 1 ? 's' : ''} shared by our GSC 2027 community
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={GSC_PHOTOS_DRIVE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-navy-950 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Google Drive Folder
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => void loadShared()}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
                  title="Refresh shared items"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setGalleryOpen(false)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
                  aria-label="Close gallery"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto flex-1 bg-slate-50/70">
              {loading ? (
                <div className="py-16 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-gold-600" />
                  Loading shared photos &amp; videos...
                </div>
              ) : items.length === 0 ? (
                <div className="py-14 text-center space-y-3 bg-white rounded-2xl border border-slate-200 p-6">
                  <CloudUpload className="w-10 h-10 text-gold-500 mx-auto" />
                  <p className="text-sm font-extrabold text-navy-950">
                    Be the first to share a GSC 2027 photo or video!
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Drag &amp; drop any photos or clips into the upload box, or browse the Google
                    Drive folder directly.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setGalleryOpen(false);
                        fileInputRef.current?.click();
                      }}
                      className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5 text-gold-300" />
                      Upload First Photo / Video
                    </button>
                    <a
                      href={GSC_PHOTOS_DRIVE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-xl bg-gold-100 hover:bg-gold-200 text-navy-950 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      Open Google Drive Folder
                    </a>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {items.map((item) => {
                    const isImg = item.contentType.startsWith('image/');
                    const isVid = item.contentType.startsWith('video/');
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs flex flex-col"
                      >
                        <div className="h-48 bg-navy-950 flex items-center justify-center overflow-hidden relative">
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
                            <div className="text-center text-navy-200 p-4 space-y-1">
                              <Film className="w-8 h-8 mx-auto text-gold-400" />
                              <p className="text-[11px] font-semibold">Shared Media File</p>
                            </div>
                          )}
                        </div>
                        <div className="p-3 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p
                              className="text-xs font-bold text-navy-950 truncate"
                              title={item.fileName}
                            >
                              {item.fileName}
                            </p>
                            <p className="text-[10.5px] text-slate-400">
                              {formatFileSize(item.sizeBytes)} ·{' '}
                              {new Date(item.uploadedAt).toLocaleDateString()}
                            </p>
                          </div>
                          <a
                            href={`${item.url}?download=1`}
                            className="p-2 rounded-lg bg-slate-100 hover:bg-navy-900 hover:text-white text-navy-800 transition-colors shrink-0"
                            title="Download original file"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Full-Size Photo Lightbox */}
      {previewItem && previewItem.contentType.startsWith('image/') && (
        <div
          className="fixed inset-0 z-[60] bg-navy-950/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="relative max-w-5xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl text-navy-950"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
              <span className="text-xs font-bold truncate" title={previewItem.fileName}>
                {previewItem.fileName}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`${previewItem.url}?download=1`}
                  className="px-3 py-1 rounded-lg bg-navy-900 text-white text-xs font-bold inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <img
              src={previewItem.url}
              alt={previewItem.fileName}
              className="w-full max-h-[78vh] object-contain bg-slate-950"
            />
          </div>
        </div>
      )}
    </div>
  );
};
