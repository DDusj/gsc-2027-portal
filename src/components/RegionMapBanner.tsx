import React, { useMemo, useState } from 'react';
import { AlertCircle, Award, CheckCircle2, MapPin, Sparkles, User } from 'lucide-react';
import { DoctorProfile } from '../types';
import { formatMemberName, getCompletionReport, getTierMeta } from '../utils/doctorHelpers';
import { getLeaderPeerTeams, isPeerTeamLeader } from '../data/peerReviewTeams';

interface RegionMapBannerProps {
  doctor: DoctorProfile;
  heightClass?: string;
  showCompletion?: boolean;
  compact?: boolean;
}

interface RegionView {
  label: string;
  sublabel: string;
  centerLat: number;
  centerLng: number;
  zoom: number;
}

const STATE_VIEWS: Record<string, RegionView> = {
  IL: { label: 'ILLINOIS', sublabel: 'State Map', centerLat: 40.4, centerLng: -89.0, zoom: 6 },
  VA: { label: 'VIRGINIA', sublabel: 'State Map', centerLat: 37.6, centerLng: -78.8, zoom: 6 },
  UT: { label: 'UTAH', sublabel: 'State Map', centerLat: 39.5, centerLng: -111.7, zoom: 6 },
  NE: { label: 'NEBRASKA', sublabel: 'State Map', centerLat: 41.5, centerLng: -99.2, zoom: 6 },
  FL: { label: 'FLORIDA', sublabel: 'State Map', centerLat: 28.1, centerLng: -82.5, zoom: 6 },
  MI: { label: 'MICHIGAN', sublabel: 'State Map', centerLat: 43.8, centerLng: -85.0, zoom: 6 },
  WI: { label: 'WISCONSIN', sublabel: 'State Map', centerLat: 44.3, centerLng: -89.6, zoom: 6 },
  WA: { label: 'WASHINGTON', sublabel: 'State Map', centerLat: 47.2, centerLng: -120.7, zoom: 6 },
  CA: { label: 'CALIFORNIA', sublabel: 'State Map', centerLat: 36.8, centerLng: -119.5, zoom: 5 },
  MN: { label: 'MINNESOTA', sublabel: 'State Map', centerLat: 45.8, centerLng: -94.2, zoom: 6 },
  TX: { label: 'TEXAS', sublabel: 'State Map', centerLat: 31.3, centerLng: -99.2, zoom: 5 },
  IA: { label: 'IOWA', sublabel: 'State Map', centerLat: 42.0, centerLng: -93.4, zoom: 6 },
  AZ: { label: 'ARIZONA', sublabel: 'State Map', centerLat: 34.2, centerLng: -111.7, zoom: 6 },
  NH: { label: 'NEW HAMPSHIRE', sublabel: 'State Map', centerLat: 43.6, centerLng: -71.5, zoom: 7 },
  SC: { label: 'SOUTH CAROLINA', sublabel: 'State Map', centerLat: 33.7, centerLng: -80.8, zoom: 7 },
  ON: { label: 'ONTARIO', sublabel: 'Province Map', centerLat: 44.4, centerLng: -79.2, zoom: 6 },
};

function getRegionView(doc: DoctorProfile): RegionView {
  const country = (doc.country || '').toLowerCase();
  if (country.includes('japan')) {
    return {
      label: 'JAPAN',
      sublabel: 'Country Map',
      centerLat: 36.2,
      centerLng: 138.25,
      zoom: 5,
    };
  }
  if (country.includes('philippines')) {
    return {
      label: 'PHILIPPINES',
      sublabel: 'Country Map',
      centerLat: 12.88,
      centerLng: 121.77,
      zoom: 5,
    };
  }
  if (country.includes('australia')) {
    return {
      label: 'AUSTRALIA',
      sublabel: 'Country Map',
      centerLat: -26.5,
      centerLng: 126.0,
      zoom: 4,
    };
  }

  // Extract US/Canada 2-letter code (handles "IL · AZ · Tokyo" -> "IL")
  const firstToken = (doc.stateRegion || '').trim().split(/[\s·,/]+/)[0].toUpperCase();
  if (STATE_VIEWS[firstToken]) {
    return STATE_VIEWS[firstToken];
  }

  return {
    label: (doc.stateRegion || doc.country || 'GLOBAL').toUpperCase(),
    sublabel: 'Regional Map',
    centerLat: doc.lat,
    centerLng: doc.lng,
    zoom: 6,
  };
}

function latLngToWorldPx(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const scale = 256 * Math.pow(2, zoom);
  const clampedLat = Math.max(-85, Math.min(85, lat));
  const sinLat = Math.sin((clampedLat * Math.PI) / 180);
  const x = ((lng + 180) / 360) * scale;
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

export const RegionMapBanner: React.FC<RegionMapBannerProps> = ({
  doctor,
  heightClass = 'h-48',
  showCompletion = true,
  compact = false,
}) => {
  const [portraitFailed, setPortraitFailed] = useState(false);
  const tier = getTierMeta(doctor);
  const completion = getCompletionReport(doctor);
  const isTeamLeader = !doctor.isInstructor && isPeerTeamLeader(doctor.id);
  const leaderTeam = isTeamLeader ? getLeaderPeerTeams(doctor.id)[0] : null;
  const region = useMemo(() => getRegionView(doctor), [doctor]);

  const activePhotoUrl = doctor.doctorPhotoUrl;
  const hasPhoto = Boolean(activePhotoUrl) && !portraitFailed;

  const locationLabel = [doctor.city, doctor.stateRegion, doctor.country]
    .filter(Boolean)
    .join(', ');

  // Build a crisp 3x2 OpenStreetMap tile mosaic centered slightly left so the state/country map
  // is clearly visible alongside the doctor's official photo on the right.
  const mapMosaic = useMemo(() => {
    const z = region.zoom;
    const maxTile = Math.pow(2, z);
    const centerPx = latLngToWorldPx(region.centerLat, region.centerLng, z);
    const pinPx = latLngToWorldPx(doctor.lat, doctor.lng, z);

    const centerTileX = Math.floor(centerPx.x / 256);
    const centerTileY = Math.floor(centerPx.y / 256);

    const tiles: { x: number; y: number; dx: number; dy: number; url: string }[] = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const ty = centerTileY + dy;
        if (ty < 0 || ty >= maxTile) continue;
        const tx = ((centerTileX + dx) % maxTile + maxTile) % maxTile;
        tiles.push({
          x: tx,
          y: ty,
          dx,
          dy,
          url: `https://tile.openstreetmap.org/${z}/${tx}/${ty}.png`,
        });
      }
    }

    // Offset inside the 768x768 grid so the state center sits at (34%, 52%) of the banner
    const offsetInTileX = centerPx.x - centerTileX * 256;
    const offsetInTileY = centerPx.y - centerTileY * 256;

    // Pin delta in px relative to state/country center
    const pinDeltaX = pinPx.x - centerPx.x;
    const pinDeltaY = pinPx.y - centerPx.y;

    return { tiles, offsetInTileX, offsetInTileY, pinDeltaX, pinDeltaY };
  }, [region, doctor.lat, doctor.lng]);

  const initials = `${doctor.firstName.charAt(0)}${doctor.lastName.charAt(0)}`.toUpperCase();

  return (
    <div className={`relative ${heightClass} bg-navy-950 overflow-hidden select-none`}>
      {/* Background: Real State / Province / Country Map Tile Mosaic */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          left: '34%',
          top: '52%',
          width: 0,
          height: 0,
        }}
      >
        {mapMosaic.tiles.map((t) => (
          <img
            key={`${t.x}-${t.y}`}
            src={t.url}
            alt=""
            loading="lazy"
            className="absolute max-w-none pointer-events-none"
            style={{
              width: 256,
              height: 256,
              left: t.dx * 256 - mapMosaic.offsetInTileX,
              top: t.dy * 256 - mapMosaic.offsetInTileY,
              filter: 'saturate(0.95) contrast(1.06) brightness(0.92)',
            }}
          />
        ))}

        {/* Glowing Clinic Location Pin on the State/Country Map */}
        <div
          className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
          style={{
            left: Math.max(-140, Math.min(140, mapMosaic.pinDeltaX)),
            top: Math.max(-72, Math.min(72, mapMosaic.pinDeltaY)),
          }}
        >
          <span className="relative flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-gold-400 border-2 border-white shadow-md" />
          </span>
        </div>
      </div>

      {/* Editorial Navy-Blue Tinted Gradient Overlay (like Dr. Hutan's card) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(105deg, rgba(10, 25, 41, 0.84) 0%, rgba(16, 42, 67, 0.56) 46%, rgba(16, 42, 67, 0.82) 100%)',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-transparent to-navy-950/35 pointer-events-none" />

      {/* Subtle State / Country Typography Watermark over Map */}
      <div className="absolute left-3.5 top-1/2 -translate-y-1/2 max-w-[58%] pointer-events-none">
        <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-gold-300/90 drop-shadow-sm">
          {region.sublabel}
        </div>
        <div className="text-xl sm:text-2xl font-extrabold tracking-wide text-white/35 leading-none uppercase truncate drop-shadow-sm">
          {region.label}
        </div>
      </div>

      {/* RIGHT FOREGROUND: Doctor's Official Portrait Photo over the Map */}
      <div
        className={`absolute right-2 bottom-2 top-2 z-10 flex items-end justify-end pointer-events-none ${
          compact ? 'w-[84px] xl:w-[92px]' : 'right-2.5 bottom-2.5 top-2.5 w-[102px] xl:w-[112px]'
        }`}
      >
        {hasPhoto ? (
          <div
            className={`w-full h-full rounded-2xl overflow-hidden shadow-xl bg-navy-900/80 border-2 ${
              doctor.isInstructor
                ? 'border-gold-400 ring-2 ring-gold-300/40'
                : 'border-white/85 ring-1 ring-navy-900/20'
            }`}
          >
            <img
              src={activePhotoUrl}
              alt={`Dr. ${doctor.firstName} ${doctor.lastName}`}
              className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
              onError={() => setPortraitFailed(true)}
            />
          </div>
        ) : (
          <div
            className={`w-full h-full rounded-2xl bg-gradient-to-br from-navy-800/95 to-navy-950/95 backdrop-blur-sm border-2 flex flex-col items-center justify-center text-center px-2 shadow-xl ${
              doctor.isInstructor ? 'border-gold-400/80' : 'border-white/35'
            }`}
          >
            <div className="w-12 h-12 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-gold-300 font-bold text-base mb-1.5">
              {initials}
            </div>
            <span className="text-[9.5px] font-semibold text-navy-200 leading-tight flex items-center gap-0.5">
              <User className="w-2.5 h-2.5" />
              Add Photo
            </span>
          </div>
        )}
      </div>

      {/* TOP LEFT: Role / Candidacy Badge + Completion Pill (kept clear of Doctor Photo on right) */}
      <div
        className={`absolute top-2.5 left-2.5 z-20 flex flex-wrap items-center gap-1 ${
          compact ? 'right-[92px] xl:right-[100px]' : 'right-[114px] xl:right-[124px]'
        }`}
      >
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold tracking-wide shadow-sm backdrop-blur-md border ${
            doctor.isInstructor
              ? 'bg-gold-500/95 text-white border-gold-300'
              : doctor.candidacyLevel === 'Board Certified'
                ? 'bg-navy-900/95 text-white border-navy-600'
                : 'bg-white/95 text-navy-900 border-white/80'
          }`}
        >
          {doctor.isInstructor ? (
            <Sparkles className="w-3 h-3 shrink-0" />
          ) : (
            <Award className="w-3 h-3 text-gold-600 shrink-0" />
          )}
          <span className="truncate">{tier.shortLabel}</span>
        </span>

        {isTeamLeader && (
          <span
            title={
              leaderTeam
                ? `Assigned Team Leader for ${leaderTeam.name}`
                : 'Assigned Peer Review Team Leader'
            }
            className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-extrabold shadow-sm backdrop-blur-md bg-rose-600/95 text-white border border-rose-300/80 whitespace-nowrap"
          >
            ★ Team Leader{leaderTeam ? ` · G${leaderTeam.teamNumber}` : ''}
          </span>
        )}

        {showCompletion && (
          <span
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold shadow-sm backdrop-blur-md ${
              completion.isComplete
                ? 'bg-emerald-500/95 text-white'
                : 'bg-navy-950/80 text-amber-200 border border-amber-300/40'
            }`}
          >
            {completion.isComplete ? (
              <>
                <CheckCircle2 className="w-2.5 h-2.5" />
                100%
              </>
            ) : (
              <>
                <AlertCircle className="w-2.5 h-2.5" />
                {completion.percentage}%
              </>
            )}
          </span>
        )}
      </div>

      {/* BOTTOM LEFT: Doctor Name, Location & Years */}
      <div
        className={`absolute bottom-2.5 left-2.5 z-20 ${
          compact ? 'right-[92px] xl:right-[100px]' : 'right-[114px] xl:right-[124px]'
        }`}
      >
        <h3
          className={`${
            compact ? 'text-[13.5px]' : 'text-[15.5px]'
          } font-bold text-white leading-tight drop-shadow-sm`}
        >
          {formatMemberName(doctor)}
        </h3>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
          <p className="text-[11.5px] text-slate-200 flex items-center gap-1 min-w-0">
            <MapPin className="w-3 h-3 text-gold-300 shrink-0" />
            <span className="truncate">{locationLabel || doctor.stateRegion}</span>
          </p>
          {doctor.yearsPracticing && (
            <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/15 text-white backdrop-blur-sm border border-white/20">
              {doctor.yearsPracticing} yrs
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
