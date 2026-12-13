import React from 'react';
import {
  Building2,
  Edit3,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { DoctorProfile } from '../types';
import {
  SOCIAL_PLATFORMS,
  formatSocialUrl,
  formatWebsiteUrl,
  getCompletionReport,
} from '../utils/doctorHelpers';
import { SocialIcon } from './SocialIcons';
import { RegionMapBanner } from './RegionMapBanner';

interface DoctorCardProps {
  doctor: DoctorProfile;
  compact?: boolean;
  onViewProfile: (doctor: DoctorProfile) => void;
  onEditDoctor: (doctor: DoctorProfile) => void;
  onLocateOnMap: (doctor: DoctorProfile) => void;
}

export const DoctorCard: React.FC<DoctorCardProps> = ({
  doctor,
  compact = false,
  onViewProfile,
  onEditDoctor,
  onLocateOnMap,
}) => {
  const completion = getCompletionReport(doctor);

  return (
    <article
      className={`group bg-white rounded-2xl border transition-all duration-200 flex flex-col overflow-hidden shadow-card hover:shadow-card-hover ${
        doctor.isInstructor
          ? 'border-gold-300/90 ring-1 ring-gold-200/60'
          : 'border-slate-200/80 hover:border-navy-200'
      }`}
    >
      {/* State / Country Map Banner with Doctor Official Photo Overlay */}
      <RegionMapBanner doctor={doctor} compact={compact} />

      {/* Card Body */}
      <div className={`${compact ? 'p-3 gap-2' : 'p-3.5 gap-2.5'} flex-1 flex flex-col`}>
        {/* Business / Clinic Info */}
        <div className="space-y-1.5">
          <div className="flex items-start gap-2">
            <Building2 className="w-4 h-4 text-navy-500 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-navy-900 leading-snug truncate">
                {doctor.clinicName || (
                  <span className="text-amber-700 italic font-normal">
                    Clinic name needed
                  </span>
                )}
              </p>
              <p className="text-xs text-slate-500 leading-snug line-clamp-2">
                {doctor.clinicAddress || (
                  <span className="text-slate-400 italic">Clinic street address pending</span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Contact Details (Personal & Business) */}
        <div className="grid grid-cols-1 gap-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 min-w-0">
            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <a
              href={`mailto:${doctor.email}`}
              className="truncate hover:text-navy-900 hover:underline"
            >
              {doctor.email}
            </a>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 truncate">
              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">
                {doctor.businessPhone || doctor.cellPhone || 'Phone pending'}
              </span>
            </span>
            {doctor.website && (
              <a
                href={formatWebsiteUrl(doctor.website)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy-700 hover:text-gold-600 shrink-0"
              >
                <Globe className="w-3 h-3" />
                Website
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>
        </div>

        {/* Social Media Tagging Row */}
        <div className="pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
              Social Tagging
            </span>
            <span className="text-[10.5px] text-slate-400">
              {
                SOCIAL_PLATFORMS.filter(
                  (p) =>
                    doctor.socialMedia[p.key].optOut ||
                    Boolean(doctor.socialMedia[p.key].value.trim())
                ).length
              }
              /{SOCIAL_PLATFORMS.length} set
            </span>
          </div>
          <div className={`flex items-center ${compact ? 'gap-1' : 'gap-1.5'} flex-wrap`}>
            {SOCIAL_PLATFORMS.map((platform) => {
              const entry = doctor.socialMedia[platform.key];
              if (entry.optOut) {
                return (
                  <span
                    key={platform.key}
                    title={`${platform.label}: N/A (Opted Out)`}
                    className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-md bg-slate-100 text-slate-400 text-[9.5px] font-medium line-through"
                  >
                    <SocialIcon platform={platform.key} className="w-2.5 h-2.5 opacity-60" />
                    N/A
                  </span>
                );
              }
              if (entry.value.trim()) {
                return (
                  <a
                    key={platform.key}
                    href={formatSocialUrl(platform.key, entry.value)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`${platform.label}: ${entry.value}`}
                    className={`inline-flex items-center justify-center ${compact ? 'w-6 h-6' : 'w-7 h-7'} rounded-lg bg-navy-50 text-navy-800 hover:bg-navy-900 hover:text-white transition-colors`}
                  >
                    <SocialIcon platform={platform.key} className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                  </a>
                );
              }
              return (
                <span
                  key={platform.key}
                  title={`${platform.label}: Missing — click Edit Info to add or mark N/A`}
                  className={`inline-flex items-center justify-center ${compact ? 'w-6 h-6' : 'w-7 h-7'} rounded-lg border border-dashed border-slate-200 text-slate-300`}
                >
                  <SocialIcon platform={platform.key} className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                </span>
              );
            })}
          </div>
        </div>

        {/* Profile Completion Progress Bar & Incomplete Work Strip */}
        <div className="mt-auto pt-2 space-y-1.5">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="font-bold text-navy-800">
              {completion.isComplete
                ? 'Profile Complete ✓'
                : `${completion.missingFields.length} incomplete item${
                    completion.missingFields.length > 1 ? 's' : ''
                  }`}
            </span>
            <span
              className={`font-extrabold ${
                completion.isComplete
                  ? 'text-emerald-600'
                  : completion.percentage >= 60
                    ? 'text-amber-700'
                    : 'text-rose-700'
              }`}
            >
              {completion.percentage}%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                completion.isComplete
                  ? 'bg-emerald-500'
                  : completion.percentage >= 60
                    ? 'bg-gold-500'
                    : 'bg-rose-400'
              }`}
              style={{ width: `${completion.percentage}%` }}
            />
          </div>
          {!completion.isComplete && (
            <p className="text-[10.5px] text-amber-800 truncate">
              Missing: {completion.missingFields.slice(0, 3).join(', ')}
              {completion.missingFields.length > 3
                ? ` +${completion.missingFields.length - 3}`
                : ''}
            </p>
          )}
        </div>
      </div>

      {/* Footer Action Bar */}
      <div className={`${compact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'} bg-slate-50/80 border-t border-slate-100 flex items-center gap-1.5`}>
        <button
          onClick={() => onViewProfile(doctor)}
          className={`flex-1 py-2 ${compact ? 'px-2 text-[11px]' : 'px-3 text-xs'} rounded-xl font-semibold text-navy-800 bg-white border border-slate-200 hover:border-navy-300 hover:bg-navy-50/50 transition-colors whitespace-nowrap`}
        >
          Details
        </button>
        <button
          onClick={() => onLocateOnMap(doctor)}
          title="Locate clinic pin on map"
          className={`py-2 ${compact ? 'px-2' : 'px-2.5'} rounded-xl text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:text-navy-900 hover:border-navy-300 transition-colors shrink-0`}
        >
          <MapPin className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onEditDoctor(doctor)}
          className={`flex-1 py-2 ${compact ? 'px-2 text-[11px]' : 'px-3 text-xs'} rounded-xl font-semibold text-white bg-navy-900 hover:bg-navy-800 transition-colors inline-flex items-center justify-center gap-1 shadow-sm whitespace-nowrap`}
        >
          <Edit3 className="w-3.5 h-3.5 shrink-0" />
          Edit Info
        </button>
      </div>
    </article>
  );
};
