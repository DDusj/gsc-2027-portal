import React from 'react';
import {
  CheckCircle2,
  MicOff,
  Printer,
  ShieldAlert,
  ShieldCheck,
  VideoOff,
} from 'lucide-react';
import { DoctorProfile, NoRecordingConsent } from '../types';
import { formatMemberName } from '../utils/doctorHelpers';

interface NoRecordingConsentCardProps {
  doctor: DoctorProfile;
  value?: NoRecordingConsent;
  onChange: (next: NoRecordingConsent) => void;
}

const CONSENT_CLAUSES = [
  {
    num: '1',
    title: 'Strict Prohibition on Audio, Video, Screen & AI Recording',
    body: 'I understand and agree that ALL audio recording, video recording, photography of instructional slides or clinical records, screen capturing, live streaming, and automated AI note-taking or transcription tools (including phones, smartwatches, smart glasses, laptops, or dedicated recorders) are strictly prohibited during all Gregory Standard Course (GSC) 2027 lectures, clinical demonstrations, hands-on office practice, patient/X-ray case discussions, and GSC remote online sessions.',
  },
  {
    num: '2',
    title: 'Protection of Copyrighted Course Materials & Intellectual Property',
    body: "All educational materials, lectures, slides, clinical protocols, written handouts, devices, digital content, and official GSC recordings — including Dr. Marshall Dickholtz Jr.'s original and newly presented material — are protected by copyright and owned exclusively by The Gregory Standard (GSC) Organization. No copies, reproductions, distributions, or derivative commercial uses may be made without prior explicit written permission from the GSC Organization.",
  },
  {
    num: '3',
    title: 'Confidentiality of Patient Cases & Participant Discussions',
    body: 'All clinical X-rays, patient histories, case reviews, and peer-review feedback shared within GSC 2027 sessions or WhatsApp groups are strictly confidential. I agree not to record, copy, redistribute, or disclose any patient or fellow participant information outside authorized GSC educational activities.',
  },
  {
    num: '4',
    title: 'Official GSC Recording & Community Memory Photos',
    body: 'Only official recordings authorized and captured by the GSC Organization are permitted, and no unauthorized copies may be made outside the GSC Organization. Casual non-instructional social photos and brief celebratory video clips taken outside lectures, slides, and clinical demonstrations (e.g., group photos, meals, and behind-the-scenes community moments) may be shared solely through the official GSC 2027 Photos & Videos album.',
  },
  {
    num: '5',
    title: 'Compliance & Enforcement',
    body: 'I acknowledge that violation of this No-Recording & Confidentiality Consent Agreement may result in immediate removal from GSC 2027 without refund, deletion of any unauthorized recordings, revocation of access to GSC materials and future programs, and further legal or professional remedies available to the GSC Organization. This confidentiality obligation remains in effect indefinitely.',
  },
];

export const NoRecordingConsentCard: React.FC<NoRecordingConsentCardProps> = ({
  doctor,
  value,
  onChange,
}) => {
  const todayIso = new Date().toISOString().slice(0, 10);
  const agreed = Boolean(value?.agreed);
  const signedName = value?.signedName ?? '';
  const signedDate = value?.signedDate || todayIso;
  const isSigned = agreed && Boolean(signedName.trim());

  const handleToggleAgree = (checked: boolean) => {
    const defaultName =
      signedName.trim() || doctor.certificateName?.trim() || formatMemberName(doctor);
    onChange({
      agreed: checked,
      signedName: checked ? defaultName : signedName,
      signedDate: signedDate || todayIso,
      signedAt: checked ? new Date().toISOString() : value?.signedAt,
    });
  };

  const handleNameChange = (nextName: string) => {
    onChange({
      agreed,
      signedName: nextName,
      signedDate: signedDate || todayIso,
      signedAt: agreed && nextName.trim() ? new Date().toISOString() : value?.signedAt,
    });
  };

  const handleDateChange = (nextDate: string) => {
    onChange({
      agreed,
      signedName,
      signedDate: nextDate,
      signedAt: agreed && signedName.trim() ? new Date().toISOString() : value?.signedAt,
    });
  };

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=820,height=920');
    if (!win) return;
    const participantName = signedName.trim() || formatMemberName(doctor);
    const clausesHtml = CONSENT_CLAUSES.map(
      (c) =>
        `<div style="margin-bottom:14px;"><strong>${c.num}. ${c.title}:</strong><p style="margin:4px 0 0 0;line-height:1.55;">${c.body}</p></div>`
    ).join('');
    win.document.write(`<!doctype html>
<html>
<head>
  <title>GSC 2027 No-Recording &amp; Confidentiality Consent Form</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; padding: 36px; max-width: 760px; margin: 0 auto; }
    h1 { font-size: 20px; margin: 0 0 4px 0; color: #102a43; }
    .sub { font-size: 13px; color: #475569; margin-bottom: 20px; }
    .box { border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 18px 20px; margin: 18px 0; font-size: 13px; }
    .sig { margin-top: 26px; border-top: 1.5px solid #102a43; padding-top: 16px; display: grid; grid-template-columns: 1fr 1fr; gap: 16px; font-size: 13px; }
    .sig-line { border-bottom: 1px solid #64748b; padding: 6px 0; font-weight: 700; font-size: 15px; }
    @media print { button { display: none; } }
  </style>
</head>
<body>
  <h1>The Gregory Standard Course (GSC 2027)</h1>
  <div class="sub">Participant Non-Recording, Confidentiality &amp; Intellectual Property Consent Form · Carefree, AZ (Feb 3–6, 2027)</div>
  <div class="box">${clausesHtml}</div>
  <p style="font-size:13px;"><strong>Participant Acknowledgment:</strong> By signing below, I confirm that I have read, understood, and voluntarily agree to strictly abide by this No-Recording &amp; Confidentiality Consent Agreement for GSC 2027 and all related sessions.</p>
  <div class="sig">
    <div><div style="color:#64748b;font-size:11px;text-transform:uppercase;">Participant Signature (Typed / Legal Name)</div><div class="sig-line">${participantName}</div></div>
    <div><div style="color:#64748b;font-size:11px;text-transform:uppercase;">Date Signed</div><div class="sig-line">${isSigned ? signedDate : 'Pending Signature'}</div></div>
    <div><div style="color:#64748b;font-size:11px;text-transform:uppercase;">Registered Participant</div><div class="sig-line">${formatMemberName(doctor)} (${doctor.email})</div></div>
    <div><div style="color:#64748b;font-size:11px;text-transform:uppercase;">Electronic Record Status</div><div class="sig-line">${isSigned ? 'Electronically Signed ✓' : 'Not Yet Signed'}</div></div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`);
    win.document.close();
  };

  return (
    <div className="space-y-4">
      {/* Prohibition Summary Banner */}
      <div className="rounded-xl bg-rose-50 border-2 border-rose-300 p-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <VideoOff className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
                <MicOff className="w-3 h-3" />
                No Audio or Video Recording Permitted
              </span>
              <span className="text-[11px] font-bold text-rose-800">
                Required Before Attending GSC 2027
              </span>
            </div>
            <p className="text-xs text-rose-950 leading-relaxed max-w-2xl">
              To protect Dr.&nbsp;Marshall Dickholtz&nbsp;Jr.&apos;s copyrighted GSC course materials
              and patient clinical confidentiality,{' '}
              <strong>
                any unauthorized audio recording, video recording, screen capture, or AI
                transcription of course sessions is strictly prohibited
              </strong>
              .
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handlePrint}
          className="px-3 py-2 rounded-xl bg-white hover:bg-rose-100 text-rose-900 border border-rose-300 text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors shrink-0 whitespace-nowrap"
        >
          <Printer className="w-3.5 h-3.5" />
          Print / Save PDF Copy
        </button>
      </div>

      {/* Scrollable Legal Consent Agreement Text */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 max-h-80 overflow-y-auto space-y-3.5 text-xs text-slate-700 leading-relaxed">
        <div className="border-b border-slate-200 pb-2.5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-navy-900">
            The Gregory Standard Course (GSC 2027) — Participant Agreement
          </p>
          <h3 className="text-sm font-extrabold text-navy-950 mt-0.5">
            Consent Form Prohibiting Audio, Video &amp; Digital Recording
          </h3>
        </div>
        {CONSENT_CLAUSES.map((clause) => (
          <div key={clause.num} className="space-y-1">
            <p className="font-extrabold text-navy-950">
              {clause.num}. {clause.title}
            </p>
            <p className="text-slate-700">{clause.body}</p>
          </div>
        ))}
      </div>

      {/* Electronic Signature & Sign-Off Box */}
      <div
        className={`rounded-2xl border-2 p-4 sm:p-5 space-y-4 transition-colors ${
          isSigned
            ? 'bg-emerald-50/70 border-emerald-300'
            : 'bg-amber-50/50 border-amber-300'
        }`}
      >
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => handleToggleAgree(e.target.checked)}
            className="mt-0.5 w-5 h-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 shrink-0 cursor-pointer"
          />
          <span className="text-xs sm:text-sm font-bold text-navy-950 leading-snug">
            I have read and agree to the GSC 2027 No-Recording, Confidentiality &amp; Intellectual
            Property Consent Form. I will not make any unauthorized audio, video, screen, or AI
            recordings of any GSC 2027 lectures, clinical demonstrations, hands-on practice, or
            remote sessions.
          </span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Electronic Signature (Type Full Legal Name) *
            </label>
            <input
              type="text"
              value={signedName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder={doctor.certificateName || formatMemberName(doctor)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-950 focus:outline-none focus:ring-2 focus:ring-navy-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Date Signed *
            </label>
            <input
              type="date"
              value={signedDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-950 focus:outline-none focus:ring-2 focus:ring-navy-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          {isSigned ? (
            <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              Consent Signed by {signedName} on {signedDate} — Auto-saved ✓
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-bold text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
              Please check the box and enter your full name above to sign off.
            </span>
          )}
          {value?.signedAt && isSigned && (
            <span className="text-[10.5px] text-emerald-700 inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Recorded {new Date(value.signedAt).toLocaleString()}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
