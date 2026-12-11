import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Globe2, MapPin, Navigation } from 'lucide-react';
import { DoctorProfile } from '../types';
import { getTierMeta } from '../utils/doctorHelpers';

interface ParticipantMapProps {
  doctors: DoctorProfile[];
  focusedDoctorId: string | null;
  onSelectDoctor: (doctor: DoctorProfile) => void;
  onEditDoctor: (doctor: DoctorProfile) => void;
}

/**
 * Shift negative longitudes into [0, 360) so Asia-Pacific (Australia, Philippines, Japan)
 * and North America (USA, Canada) appear continuously side-by-side across the Pacific
 * with every single participating doctor visible at once.
 */
function toPacificLng(lng: number): number {
  return lng < 0 ? lng + 360 : lng;
}

const REGION_PRESETS: {
  id: string;
  label: string;
  bounds?: [[number, number], [number, number]];
  center?: [number, number];
  zoom?: number;
}[] = [
  { id: 'all', label: 'See Everybody' },
  { id: 'na', label: 'North America', center: [40.5, toPacificLng(-96)], zoom: 4 },
  { id: 'us-west', label: 'US West', center: [40.5, toPacificLng(-118.5)], zoom: 5 },
  { id: 'us-east', label: 'Midwest & East', center: [41.5, toPacificLng(-83)], zoom: 5 },
  { id: 'apac', label: 'Asia-Pacific', center: [6, 126], zoom: 3 },
];

export const ParticipantMap: React.FC<ParticipantMapProps> = ({
  doctors,
  focusedDoctorId,
  onSelectDoctor,
  onEditDoctor,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const [activeRegion, setActiveRegion] = useState<string>('all');

  // Spread identical/overlapping coordinates gently so every pin is clickable
  const doctorsWithCoords = useMemo(() => {
    const coordCount = new Map<string, number>();
    return doctors.map((doc) => {
      const pLng = toPacificLng(doc.lng);
      const key = `${doc.lat.toFixed(2)},${pLng.toFixed(2)}`;
      const idx = coordCount.get(key) ?? 0;
      coordCount.set(key, idx + 1);
      if (idx === 0) return { doc, lat: doc.lat, lng: pLng };
      const angle = (idx * 137.5 * Math.PI) / 180;
      const offset = 0.08 * Math.ceil(idx / 6);
      return {
        doc,
        lat: doc.lat + Math.cos(angle) * offset,
        lng: pLng + Math.sin(angle) * offset,
      };
    });
  }, [doctors]);

  const fitAllDoctors = useCallback(
    (animate: boolean) => {
      const map = mapRef.current;
      if (!map || doctorsWithCoords.length === 0) return;
      const bounds = L.latLngBounds(
        doctorsWithCoords.map(({ lat, lng }) => [lat, lng] as [number, number])
      );
      map.fitBounds(bounds, {
        padding: [42, 42],
        maxZoom: 5,
        animate,
      });
    },
    [doctorsWithCoords]
  );

  // Initialize map once — defaults to showing ALL participating doctors
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [14, 204],
      zoom: 2,
      minZoom: 2,
      maxZoom: 16,
      scrollWheelZoom: false,
      worldCopyJump: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
      noWrap: false,
      className: 'gsc-map-tiles',
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update markers whenever doctors list changes & fit all pins when in "See Everybody" mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    doctorsWithCoords.forEach(({ doc, lat, lng }) => {
      const tier = getTierMeta(doc);
      const initials = `${doc.firstName.charAt(0)}${doc.lastName.charAt(0)}`.toUpperCase();
      const isInst = doc.isInstructor;

      const iconHtml = `
        <div class="gsc-map-pin" style="position:relative;width:${isInst ? 36 : 30}px;height:${isInst ? 36 : 30}px;display:flex;align-items:center;justify-content:center;">
          <div style="
            width:${isInst ? 34 : 28}px;
            height:${isInst ? 34 : 28}px;
            border-radius:9999px;
            background:${tier.pinColor};
            border:2.5px solid #ffffff;
            box-shadow:0 4px 12px rgba(10,25,41,0.32);
            color:#ffffff;
            font-weight:700;
            font-size:${isInst ? 12 : 10}px;
            display:flex;
            align-items:center;
            justify-content:center;
            letter-spacing:0.02em;
          ">${isInst ? '★' : initials}</div>
          <div style="
            position:absolute;
            bottom:-5px;
            left:50%;
            transform:translateX(-50%);
            width:0;
            height:0;
            border-left:5px solid transparent;
            border-right:5px solid transparent;
            border-top:7px solid ${tier.pinColor};
          "></div>
        </div>
      `;

      const icon = L.divIcon({
        html: iconHtml,
        className: '',
        iconSize: [isInst ? 36 : 30, isInst ? 42 : 36],
        iconAnchor: [isInst ? 18 : 15, isInst ? 40 : 34],
        popupAnchor: [0, -34],
      });

      const marker = L.marker([lat, lng], {
        icon,
        zIndexOffset: isInst ? 500 : 100,
      }).addTo(map);

      const popupImg = doc.doctorPhotoUrl || doc.officePhotoUrl;
      const safePhoto = popupImg
        ? `<img src="${popupImg}" alt="Dr. ${doc.firstName} ${doc.lastName}" style="width:100%;height:120px;object-fit:cover;object-position:top;display:block;" onerror="this.style.display='none'" />`
        : `<div style="width:100%;height:76px;background:linear-gradient(135deg,#102a43,#243b53);display:flex;align-items:center;justify-content:center;color:#e2a944;font-weight:700;font-size:12px;letter-spacing:0.08em;">GSC 2027 · ${doc.stateRegion || doc.country}</div>`;

      const locationStr = [doc.city, doc.stateRegion, doc.country].filter(Boolean).join(', ');

      const popupEl = document.createElement('div');
      popupEl.innerHTML = `
        <div style="font-family:'Plus Jakarta Sans',sans-serif;overflow:hidden;background:#fff;">
          ${safePhoto}
          <div style="padding:12px 14px 14px;">
            <div style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;background:${tier.pinColor}18;color:${tier.pinColor};border:1px solid ${tier.pinColor}40;margin-bottom:6px;">
              ${tier.label}
            </div>
            <div style="font-weight:700;font-size:15px;color:#102a43;line-height:1.25;">
              Dr. ${doc.firstName} ${doc.lastName}
            </div>
            <div style="font-size:12px;color:#486581;margin-top:3px;font-weight:500;">
              ${doc.clinicName || 'Clinic info pending'}
            </div>
            <div style="font-size:11.5px;color:#627d98;margin-top:2px;">
              ${locationStr}
            </div>
            <div style="display:flex;gap:8px;margin-top:11px;">
              <button data-action="view" style="flex:1;padding:6px 10px;border-radius:8px;background:#102a43;color:#fff;font-size:11.5px;font-weight:600;border:none;cursor:pointer;">View Profile</button>
              <button data-action="edit" style="flex:1;padding:6px 10px;border-radius:8px;background:#f0f4f8;color:#102a43;font-size:11.5px;font-weight:600;border:1px solid #d9e2ec;cursor:pointer;">Edit Info</button>
            </div>
          </div>
        </div>
      `;

      popupEl.querySelector('[data-action="view"]')?.addEventListener('click', () => {
        onSelectDoctor(doc);
      });
      popupEl.querySelector('[data-action="edit"]')?.addEventListener('click', () => {
        onEditDoctor(doc);
      });

      marker.bindPopup(popupEl, { maxWidth: 280 });
      markersRef.current.set(doc.id, marker);
    });

    if (activeRegion === 'all') {
      fitAllDoctors(false);
    }
  }, [doctorsWithCoords, onSelectDoctor, onEditDoctor, activeRegion, fitAllDoctors]);

  // Fly to focused doctor pin when triggered from directory
  useEffect(() => {
    if (!focusedDoctorId || !mapRef.current) return;
    const marker = markersRef.current.get(focusedDoctorId);
    if (!marker) return;
    const pos = marker.getLatLng();
    setActiveRegion('');
    mapRef.current.flyTo(pos, 8, { duration: 0.9 });
    setTimeout(() => marker.openPopup(), 450);
  }, [focusedDoctorId]);

  const handleRegion = (preset: (typeof REGION_PRESETS)[number]) => {
    setActiveRegion(preset.id);
    if (preset.id === 'all') {
      fitAllDoctors(true);
      return;
    }
    if (preset.center && preset.zoom !== undefined) {
      mapRef.current?.flyTo(preset.center, preset.zoom, { duration: 0.8 });
    }
  };

  const countryCount = useMemo(() => {
    const set = new Set(doctors.map((d) => d.country).filter(Boolean));
    return set.size;
  }, [doctors]);

  return (
    <section className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-white via-slate-50/60 to-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-navy-900 text-gold-300 flex items-center justify-center shadow-sm">
            <Globe2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy-900 tracking-tight">
              Global Participation Map
            </h2>
            <p className="text-xs text-slate-500">
              Showing all {doctors.length} doctors across {countryCount} countries (USA, Canada, Japan, Philippines &amp; Australia) · Click any pin to inspect or edit
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {REGION_PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => handleRegion(preset)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                activeRegion === preset.id
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-navy-900'
              }`}
            >
              <Navigation className="w-3 h-3" />
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <div ref={mapContainerRef} className="w-full h-[460px] sm:h-[520px] z-0" />
      </div>

      {/* Legend Footer */}
      <div className="px-5 py-3 bg-slate-50/90 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5 font-semibold text-navy-800">
            <span className="w-3.5 h-3.5 rounded-full bg-[#c98e2a] text-white text-[9px] flex items-center justify-center">
              ★
            </span>
            Instructors &amp; Director
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#102a43]" />
            Board Certified
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#7c3aed]" />
            Board Candidate
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#ea580c]" />
            Level 3
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#0284c7]" />
            Level 2
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
            <span className="w-3 h-3 rounded-full bg-[#059669]" />
            Level 1
          </span>
        </div>
        <span className="text-[11px] text-slate-400 flex items-center gap-1">
          <MapPin className="w-3 h-3" />
          Pacific-centered global view frames all 32 doctors at once
        </span>
      </div>
    </section>
  );
};
