import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  BedDouble,
  Car,
  CheckCircle2,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Package,
  Plane,
  Receipt,
  Trash2,
  Upload,
  Utensils,
} from 'lucide-react';
import {
  DoctorProfile,
  InstructorReimbursementReceipt,
  ReimbursementCategory,
  ReimbursementStatus,
} from '../types';
import {
  computeReimbursementTotals,
  REIMBURSEMENT_CATEGORIES,
} from '../utils/doctorHelpers';
import {
  deleteDoctorMediaFile,
  formatFileSize,
  uploadDoctorMediaFile,
} from '../utils/mediaApi';

interface InstructorReimbursementHubProps {
  doctor: DoctorProfile;
  receipts: InstructorReimbursementReceipt[];
  onSaveReceipts: (next: InstructorReimbursementReceipt[]) => Promise<void> | void;
}

const CATEGORY_ICON: Record<ReimbursementCategory, React.FC<{ className?: string }>> = {
  airfare: Plane,
  transportation: Car,
  course_supplies: Package,
};

const STATUS_BADGE: Record<ReimbursementStatus, { label: string; cls: string }> = {
  submitted: {
    label: 'Submitted',
    cls: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  approved: {
    label: 'Approved',
    cls: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  reimbursed: {
    label: 'Reimbursed ✓',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  needs_info: {
    label: 'Needs Info',
    cls: 'bg-amber-50 text-amber-900 border-amber-300',
  },
};

export const InstructorReimbursementHub: React.FC<InstructorReimbursementHubProps> = ({
  doctor,
  receipts,
  onSaveReceipts,
}) => {
  const [category, setCategory] = useState<ReimbursementCategory>('airfare');
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [vendor, setVendor] = useState('');
  const [description, setDescription] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totals = computeReimbursementTotals(receipts);
  const activeSpec =
    REIMBURSEMENT_CATEGORIES.find((c) => c.key === category) || REIMBURSEMENT_CATEGORIES[0];
  const activeCatTotals = totals.byCategory[category];
  const parsedAmount = Number(amountStr) || 0;
  const projectedCatTotal = Math.round((activeCatTotals.submitted + parsedAmount) * 100) / 100;
  const overCapBy =
    activeSpec.cap !== null && projectedCatTotal > activeSpec.cap
      ? Math.round((projectedCatTotal - activeSpec.cap) * 100) / 100
      : 0;

  const handleFilePick = (file: File | null) => {
    setErrorMsg(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const lower = file.name.toLowerCase();
    const ok =
      file.type.startsWith('image/') ||
      file.type === 'application/pdf' ||
      /\.(pdf|jpe?g|png|webp|heic|gif)$/i.test(lower);
    if (!ok) {
      setErrorMsg('Please upload a PDF or receipt image (JPG, PNG, HEIC, WEBP).');
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!vendor.trim()) {
      setErrorMsg('Please enter the vendor / airline / merchant name.');
      return;
    }
    if (!amountStr || isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg('Please enter a valid receipt amount greater than $0.00.');
      return;
    }
    if (!selectedFile) {
      setErrorMsg('Please attach a receipt photo or PDF file before submitting.');
      return;
    }

    setUploading(true);
    setUploadPct(5);
    try {
      const folderName = `Reimbursement - ${activeSpec.shortLabel}`;
      const uploaded = await uploadDoctorMediaFile({
        doctorId: doctor.id,
        folderName,
        file: selectedFile,
        onProgress: (p) => setUploadPct(p),
      });

      const newEntry: InstructorReimbursementReceipt = {
        id: `rcpt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        category,
        date: date || new Date().toISOString().slice(0, 10),
        vendor: vendor.trim(),
        description: description.trim(),
        amount: Math.round(parsedAmount * 100) / 100,
        mediaId: uploaded.id,
        fileName: uploaded.fileName,
        fileUrl: uploaded.url,
        contentType: uploaded.contentType,
        sizeBytes: uploaded.sizeBytes,
        status: 'submitted',
        uploadedAt: new Date().toISOString(),
      };

      const next = [newEntry, ...receipts];
      await onSaveReceipts(next);

      setVendor('');
      setDescription('');
      setAmountStr('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setSuccessMsg(
        `Uploaded ${activeSpec.shortLabel} receipt ($${newEntry.amount.toFixed(2)}) for Admin reimbursement review.`
      );
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Receipt upload failed.');
    } finally {
      setUploading(false);
      setUploadPct(0);
    }
  };

  const handleDeleteReceipt = async (entry: InstructorReimbursementReceipt) => {
    setDeletingId(entry.id);
    try {
      if (entry.mediaId) {
        await deleteDoctorMediaFile(entry.mediaId);
      }
      const next = receipts.filter((r) => r.id !== entry.id);
      await onSaveReceipts(next);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* GSC Instructor Agreement Covered Benefits Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-xl bg-emerald-50/90 border border-emerald-200 p-3.5 flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <BedDouble className="w-4.5 h-4.5" />
          </div>
          <div className="text-xs text-emerald-950">
            <p className="font-extrabold">
              Hotel Booked Directly by GSC (Tue Feb 2 – Sun Feb 7, 2027)
            </p>
            <p className="text-[11.5px] text-emerald-900/90 mt-0.5">
              Hampton Inn Carefree rooms for GSC Instructors are reserved &amp; paid by GSC from
              Tuesday to Sunday — <strong>no need to book or submit a hotel receipt</strong>.
            </p>
          </div>
        </div>
        <div className="rounded-xl bg-amber-50/90 border border-amber-200 p-3.5 flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-gold-600 text-white flex items-center justify-center shrink-0">
            <Utensils className="w-4.5 h-4.5" />
          </div>
          <div className="text-xs text-amber-950">
            <p className="font-extrabold">Meals &amp; Saturday Instructor Debrief Dinner Covered</p>
            <p className="text-[11.5px] text-amber-900/90 mt-0.5">
              Meals throughout GSC 2027 plus the Saturday evening Instructor Debrief Dinner
              (Dickholtz family) are provided directly by GSC.
            </p>
          </div>
        </div>
      </div>

      {/* Category Cap Tracker Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {REIMBURSEMENT_CATEGORIES.map((spec) => {
          const Icon = CATEGORY_ICON[spec.key];
          const catData = totals.byCategory[spec.key];
          const isSelected = category === spec.key;
          const pct =
            spec.cap !== null
              ? Math.min(100, Math.round((catData.submitted / spec.cap) * 100))
              : catData.submitted > 0
                ? 100
                : 0;
          const isOverCap = spec.cap !== null && catData.submitted > spec.cap;

          return (
            <button
              key={spec.key}
              type="button"
              onClick={() => setCategory(spec.key)}
              className={`text-left rounded-2xl border p-4 transition-all space-y-2.5 ${
                isSelected
                  ? 'bg-navy-900 text-white border-navy-900 shadow-md ring-2 ring-gold-400/70'
                  : 'bg-slate-50/80 hover:bg-white text-navy-950 border-slate-200 hover:border-navy-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-gold-500 text-navy-950' : 'bg-navy-100 text-navy-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold leading-tight">{spec.shortLabel}</p>
                    <p
                      className={`text-[10.5px] font-semibold ${
                        isSelected ? 'text-gold-300' : 'text-slate-500'
                      }`}
                    >
                      {spec.cap !== null ? `Agreed Cap: $${spec.cap.toFixed(0)}` : 'Pre-Approved Actual'}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    isSelected
                      ? 'bg-white/15 text-white'
                      : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  {catData.count} {catData.count === 1 ? 'receipt' : 'receipts'}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2 pt-1">
                <div>
                  <span className="text-lg font-extrabold tabular-nums">
                    ${catData.reimbursable.toFixed(2)}
                  </span>
                  <span
                    className={`text-[10.5px] ml-1 ${
                      isSelected ? 'text-navy-200' : 'text-slate-500'
                    }`}
                  >
                    reimbursable
                  </span>
                </div>
                {spec.cap !== null && (
                  <span
                    className={`text-[10.5px] font-bold ${
                      isOverCap
                        ? isSelected
                          ? 'text-amber-300'
                          : 'text-amber-700'
                        : isSelected
                          ? 'text-emerald-300'
                          : 'text-emerald-700'
                    }`}
                  >
                    {isOverCap
                      ? `Cap reached ($${catData.submitted.toFixed(2)} submitted)`
                      : `$${(catData.remaining ?? 0).toFixed(2)} left`}
                  </span>
                )}
              </div>

              {spec.cap !== null && (
                <div
                  className={`h-1.5 rounded-full overflow-hidden ${
                    isSelected ? 'bg-white/20' : 'bg-slate-200'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all ${
                      isOverCap ? 'bg-amber-400' : isSelected ? 'bg-gold-400' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Receipt Upload Form */}
      <form
        onSubmit={handleUploadReceipt}
        className="rounded-2xl bg-slate-50/90 border border-slate-200 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-navy-950 flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-gold-600" />
              Upload Receipt — {activeSpec.label}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">{activeSpec.description}</p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-extrabold text-navy-900">
            {activeSpec.cap !== null
              ? `Agreed Cap: $${activeSpec.cap.toFixed(2)}`
              : 'Admin Approval Required'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-navy-800 mb-1">Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ReimbursementCategory)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-500"
            >
              {REIMBURSEMENT_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.shortLabel} {c.cap !== null ? `(Cap $${c.cap})` : '(Pre-Approved)'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-navy-800 mb-1">
              Receipt Date *
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-navy-800 mb-1">
              Vendor / Airline / Merchant *
            </label>
            <input
              type="text"
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
              placeholder={activeSpec.examples}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-navy-800 mb-1">
              Receipt Amount ($ USD) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          <div className="lg:col-span-5">
            <label className="block text-[11px] font-bold text-navy-800 mb-1">
              Description / Notes (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Outbound + return flight PHX, checked bag, PHX airport Uber"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-500"
            />
          </div>

          <div className="lg:col-span-7">
            <label className="block text-[11px] font-bold text-navy-800 mb-1">
              Receipt File (PDF, JPG, PNG, HEIC) *
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const f = e.dataTransfer.files?.[0] || null;
                handleFilePick(f);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-xl border-2 border-dashed px-4 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                dragActive
                  ? 'border-gold-500 bg-gold-50'
                  : selectedFile
                    ? 'border-emerald-400 bg-emerald-50/70'
                    : 'border-slate-300 bg-white hover:border-navy-400'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Receipt
                  className={`w-4.5 h-4.5 shrink-0 ${
                    selectedFile ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                />
                {selectedFile ? (
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-emerald-950 truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-[10.5px] text-emerald-800">
                      {formatFileSize(selectedFile.size)} — click to change
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 truncate">
                    Drag &amp; drop receipt PDF/photo here, or{' '}
                    <span className="font-bold text-navy-800 underline">browse file</span>
                  </p>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf,.pdf,.heic"
                className="hidden"
                onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
              />
            </div>
          </div>
        </div>

        {overCapBy > 0 && (
          <div className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-950">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p>
              <strong>Cap Notice:</strong> With this receipt, your total submitted{' '}
              <strong>{activeSpec.shortLabel}</strong> will be{' '}
              <strong>${projectedCatTotal.toFixed(2)}</strong> (${overCapBy.toFixed(2)} over the
              agreed <strong>${activeSpec.cap?.toFixed(2)}</strong> cap). You may still upload the
              full receipt — GSC reimbursement for this category is capped at{' '}
              <strong>${activeSpec.cap?.toFixed(2)}</strong>.
            </p>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {successMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-slate-500">
            All uploaded receipts are stored securely and visible to GSC Admins (Lisa Dickholtz &amp;
            Dr. Daiki) for reimbursement processing.
          </p>
          <button
            type="submit"
            disabled={uploading}
            className="px-5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-sm disabled:opacity-60"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-gold-300" />
                Uploading ({uploadPct}%)...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 text-gold-300" />
                Upload Receipt for Reimbursement
              </>
            )}
          </button>
        </div>
      </form>

      {/* Uploaded Receipts List */}
      <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-navy-900">
            Uploaded Reimbursement Receipts ({receipts.length})
          </h3>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="text-slate-600">
              Submitted: <strong className="text-navy-950">${totals.totalSubmitted.toFixed(2)}</strong>
            </span>
            <span className="text-emerald-800 font-bold bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              Reimbursable (Capped): ${totals.totalReimbursable.toFixed(2)}
            </span>
          </div>
        </div>

        {receipts.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No receipts uploaded yet. Select a category above (Airfare up to $500, Transportation up
            to $300, or Approved Course Supplies) to upload your first receipt.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {receipts.map((r) => {
              const spec =
                REIMBURSEMENT_CATEGORIES.find((c) => c.key === r.category) ||
                REIMBURSEMENT_CATEGORIES[0];
              const badge = STATUS_BADGE[r.status] || STATUS_BADGE.submitted;
              const isImage = (r.contentType || '').startsWith('image/');
              return (
                <div
                  key={r.id}
                  className="p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {r.fileUrl && isImage ? (
                      <a
                        href={r.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-12 h-12 rounded-xl border border-slate-200 overflow-hidden bg-slate-100 shrink-0 block"
                        title="Open full receipt image"
                      >
                        <img
                          src={r.fileUrl}
                          alt={r.vendor}
                          className="w-full h-full object-cover"
                        />
                      </a>
                    ) : (
                      <a
                        href={r.fileUrl || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-12 h-12 rounded-xl border border-slate-200 bg-navy-50 text-navy-700 flex items-center justify-center shrink-0 hover:bg-navy-100"
                        title="Open receipt file"
                      >
                        {isImage ? (
                          <ImageIcon className="w-5 h-5" />
                        ) : (
                          <FileText className="w-5 h-5" />
                        )}
                      </a>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-navy-900 text-white text-[10px] font-bold">
                          {spec.shortLabel}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">{r.date}</span>
                      </div>
                      <p className="text-xs font-extrabold text-navy-950 mt-1 truncate">
                        {r.vendor}
                      </p>
                      {r.description && (
                        <p className="text-[11px] text-slate-600 truncate">{r.description}</p>
                      )}
                      {r.adminNote && (
                        <p className="text-[11px] text-amber-800 font-semibold mt-0.5">
                          Admin Note: {r.adminNote}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 ml-auto">
                    <div className="text-right">
                      <p className="text-sm font-extrabold text-navy-950 tabular-nums">
                        ${Number(r.amount || 0).toFixed(2)}
                      </p>
                      {r.fileUrl && (
                        <a
                          href={r.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10.5px] font-bold text-navy-700 hover:text-gold-600 inline-flex items-center gap-1"
                        >
                          View Receipt
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={deletingId === r.id}
                      onClick={() => handleDeleteReceipt(r)}
                      title="Delete receipt"
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50"
                    >
                      {deletingId === r.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
