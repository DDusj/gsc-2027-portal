import React, { useState } from 'react';
import {
  Award,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  Coffee,
  Copy,
  Edit3,
  ExternalLink,
  Globe,
  Link2,
  Mail,
  MapPin,
  Phone,
  Shirt,
  Sparkles,
  Utensils,
  Wrench,
  X,
} from 'lucide-react';
import { DoctorProfile } from '../types';
import {
  SOCIAL_PLATFORMS,
  formatSocialUrl,
  formatWebsiteUrl,
  getCompletionReport,
  getTierMeta,
} from '../utils/doctorHelpers';
import { SocialIcon } from './SocialIcons';
import { RegionMapBanner } from './RegionMapBanner';

interface DoctorDetailModalProps {
  doctor: DoctorProfile | null;
  onClose: () => void;
  onEdit: (doctor: DoctorProfile) => void;
  onLocateOnMap: (doctor: DoctorProfile) => void;
}

export const DoctorDetailModal: React.FC<DoctorDetailModalProps> = ({
  doctor,
  onClose,
  onEdit,
  onLocateOnMap,
}) => {
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  if (!doctor) return null;

  const tier = getTierMeta(doctor);
  const completion = getCompletionReport(doctor);
  const ep = doctor.eventPreferences;
  const fullAddress = [
    doctor.clinicAddress,
    [doctor.city, doctor.stateRegion, doctor.postalCode].filter(Boolean).join(', '),
    doctor.country,
  ]
    .filter(Boolean)
    .join(' · ');

  const personalEditUrl = `${window.location.origin}${window.location.pathname}#/edit/${doctor.id}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(personalEditUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* State/Country Map + Doctor Official Photo Hero */}
        <div className="relative shrink-0">
          <RegionMapBanner doctor={doctor} heightClass="h-56" showCompletion={true} />
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-3.5 right-3.5 z-30 w-8 h-8 rounded-full bg-navy-950/75 hover:bg-navy-950 text-white flex items-center justify-center backdrop-blur-md transition-colors border border-white/20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Office Photo Preview if present */}
          {doctor.officePhotoUrl && !imgFailed && (
            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
              <div className="px-3.5 py-2 border-b border-slate-200/80 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <Building2 className="w-3.5 h-3.5 text-navy-500" />
                Clinic / Office Photo
              </div>
              <img
                src={doctor.officePhotoUrl}
                alt={`${doctor.clinicName} office`}
                className="w-full h-44 object-cover"
                onError={() => setImgFailed(true)}
              />
            </div>
          )}

          {/* Personal & Business Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Personal Information
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2.5 text-navy-900">
                  <Mail className="w-4 h-4 text-navy-500 shrink-0" />
                  <a href={`mailto:${doctor.email}`} className="truncate hover:underline">
                    {doctor.email}
                  </a>
                </div>
                <div className="flex items-center gap-2.5 text-navy-900">
                  <Phone className="w-4 h-4 text-navy-500 shrink-0" />
                  <span>{doctor.cellPhone || 'Not provided'}</span>
                  <span className="text-[11px] text-slate-400">(Cell)</span>
                </div>
                <div className="flex items-center gap-2.5 text-navy-900">
                  <Award className="w-4 h-4 text-gold-600 shrink-0" />
                  <span className="font-medium">{doctor.candidacyLevel}</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Business / Clinic Info
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-start gap-2.5 text-navy-900">
                  <MapPin className="w-4 h-4 text-navy-500 shrink-0 mt-0.5" />
                  <span className="leading-snug text-xs">{fullAddress || 'Address pending'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-navy-900">
                  <Phone className="w-4 h-4 text-navy-500 shrink-0" />
                  <span>{doctor.businessPhone || 'Business phone pending'}</span>
                </div>
                {doctor.website && (
                  <div className="flex items-center gap-2.5">
                    <Globe className="w-4 h-4 text-navy-500 shrink-0" />
                    <a
                      href={formatWebsiteUrl(doctor.website)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-navy-700 hover:text-gold-600 font-medium truncate inline-flex items-center gap-1"
                    >
                      {doctor.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Social Media Tagging */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Social Media Tagging Preferences
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {SOCIAL_PLATFORMS.map((platform) => {
                const entry = doctor.socialMedia[platform.key];
                return (
                  <div
                    key={platform.key}
                    className={`p-3 rounded-xl border text-xs flex items-center gap-2.5 ${
                      entry.optOut
                        ? 'bg-slate-50 border-slate-200/80 text-slate-400'
                        : entry.value
                          ? 'bg-white border-navy-200 text-navy-900'
                          : 'bg-amber-50/40 border-dashed border-amber-300/70 text-amber-800'
                    }`}
                  >
                    <SocialIcon platform={platform.key} className="w-4 h-4 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[11px] leading-tight">{platform.label}</p>
                      {entry.optOut ? (
                        <p className="text-[11px] italic">N/A (Opted Out)</p>
                      ) : entry.value ? (
                        <a
                          href={formatSocialUrl(platform.key, entry.value)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-navy-700 hover:underline truncate block"
                        >
                          {entry.value}
                        </a>
                      ) : (
                        <p className="text-[11px] opacity-80">Pending</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* GSC 2027 Event Preferences & Orders */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              GSC 2027 Preferences, Service Reservations & Equipment
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-2.5">
                <Coffee className="w-4 h-4 text-navy-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-navy-900">Preferred Drinks</p>
                  <p className="text-slate-600 mt-0.5">
                    {ep.preferredDrinks || <span className="italic text-amber-700">Not filled out yet</span>}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-2.5">
                <Utensils className="w-4 h-4 text-navy-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-navy-900">Dietary Restrictions</p>
                  <p className="text-slate-600 mt-0.5">
                    {ep.dietaryRestrictions || <span className="italic text-amber-700">Not filled out yet</span>}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-2.5 sm:col-span-2">
                <Utensils className="w-4 h-4 text-navy-600 shrink-0 mt-0.5" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                  <div>
                    <p className="font-semibold text-navy-900">Thursday Night Dinner RSVP</p>
                    <p className="text-slate-600 mt-0.5">
                      {ep.thursdayDinnerRsvp ? (
                        <>
                          <strong>{ep.thursdayDinnerRsvp}</strong>
                          {ep.thursdayDinnerRsvp === 'Yes' && ep.thursdayAdditionalGuests > 0
                            ? ` (+${ep.thursdayAdditionalGuests} paid guest${ep.thursdayAdditionalGuests > 1 ? 's' : ''})`
                            : ''}
                        </>
                      ) : (
                        <span className="italic text-amber-700">Pending</span>
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-navy-900">Friday Night Dinner RSVP</p>
                    <p className="text-slate-600 mt-0.5">
                      {ep.fridayDinnerRsvp ? (
                        <>
                          <strong>{ep.fridayDinnerRsvp}</strong>
                          {ep.fridayDinnerRsvp === 'Yes' && ep.fridayAdditionalGuests > 0
                            ? ` (+${ep.fridayAdditionalGuests} paid guest${ep.fridayAdditionalGuests > 1 ? 's' : ''})`
                            : ''}
                        </>
                      ) : (
                        <span className="italic text-amber-700">Pending</span>
                      )}
                    </p>
                  </div>
                  {ep.dinnerGuestNotes && (
                    <p className="text-[11px] text-slate-500 sm:col-span-2">
                      Guest notes: {ep.dinnerGuestNotes}
                    </p>
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-2.5">
                <Shirt className="w-4 h-4 text-navy-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-navy-900">Extra GSC T-Shirt</p>
                  <p className="text-slate-600 mt-0.5">
                    {ep.extraTShirtSize
                      ? ep.extraTShirtSize === 'None'
                        ? 'No extra shirt needed'
                        : `Size ${ep.extraTShirtSize}${ep.extraTShirtQty > 1 ? ` × ${ep.extraTShirtQty}` : ''}`
                      : <span className="italic text-amber-700">Not selected yet</span>}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-start gap-2.5">
                <CalendarClock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-navy-900">Dr. Michael Russamano Service</p>
                  <p className="text-slate-700 mt-0.5 font-medium">
                    {ep.russamanoService || <span className="italic text-amber-700 font-normal">Pending (Feb 2 or Feb 3 — Must Reserve)</span>}
                  </p>
                  {ep.russamanoNotes && (
                    <p className="text-[11px] text-slate-500 mt-0.5">{ep.russamanoNotes}</p>
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-2.5 sm:col-span-2">
                <Wrench className="w-4 h-4 text-navy-600 shrink-0 mt-0.5" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
                  <div>
                    <p className="font-semibold text-navy-900">GSC Coordinator</p>
                    <p className="text-slate-600 mt-0.5">
                      Have: <strong>{ep.hasGscCoordinator || '—'}</strong> · Extra:{' '}
                      <strong>
                        {ep.buyExtraCoordinator === 'Yes'
                          ? `Yes (${ep.extraCoordinatorQty || 1})`
                          : ep.buyExtraCoordinator || '—'}
                      </strong>
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-navy-900">Vertex Square</p>
                    <p className="text-slate-600 mt-0.5">
                      {ep.wantVertexSquare === 'Yes'
                        ? `Yes (Qty ${ep.vertexSquareQty || 1})`
                        : ep.wantVertexSquare || 'Pending'}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-navy-900">Stan&apos;s Hip Calipers</p>
                    <p className="text-slate-600 mt-0.5">
                      {ep.wantStansHipCalipers === 'Yes'
                        ? `Yes (Qty ${ep.stansHipCalipersQty || 1})`
                        : ep.wantStansHipCalipers || 'Pending'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Direct Edit Link Share Bar */}
          <div className="p-3.5 rounded-2xl bg-navy-50/70 border border-navy-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link2 className="w-4 h-4 text-navy-700 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-navy-900">Individual Doctor Edit Link</p>
                <p className="text-[11px] text-slate-500 truncate">{personalEditUrl}</p>
              </div>
            </div>
            <button
              onClick={handleCopyLink}
              className="px-3 py-1.5 rounded-xl bg-white border border-navy-200 text-xs font-semibold text-navy-800 hover:bg-navy-900 hover:text-white transition-colors inline-flex items-center gap-1.5 shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <button
            onClick={() => {
              onClose();
              onLocateOnMap(doctor);
            }}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-navy-800 bg-white border border-slate-200 hover:border-navy-300 inline-flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5" />
            Show on Map
          </button>
          <div className="flex items-center gap-2">
            {completion.isComplete && (
              <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 mr-2">
                <CheckCircle2 className="w-4 h-4" />
                All info complete
              </span>
            )}
            <button
              onClick={() => {
                onClose();
                onEdit(doctor);
              }}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-navy-900 hover:bg-navy-800 inline-flex items-center gap-2 shadow-sm"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Missing Information
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
