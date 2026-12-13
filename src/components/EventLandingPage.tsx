import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Hotel,
  MapPin,
  Phone,
  ShieldAlert,
  Sparkles,
  Users,
  Utensils,
} from 'lucide-react';
import { DoctorProfile } from '../types';

interface EventLandingPageProps {
  doctors: DoctorProfile[];
  canAccessDirectory?: boolean;
  onGoDirectory: () => void;
  onGoProgress: () => void;
  onGoEdit: (doctorId?: string) => void;
}

// Wednesday, February 3, 2027 at 7:00 PM MST (Arizona Time, UTC-7 — Arizona does not observe DST)
const EVENT_START_MS = new Date('2027-02-03T19:00:00-07:00').getTime();

const HAMPTON_PHOTO =
  'https://cf.bstatic.com/xdata/images/hotel/max1024x768/511553736.jpg?k=3ede74bdde84fff27b491a11c6e6608ed954fa9ad22cf3d6a22cd875aec6f838&o=';

const CAREFREE_OFFICE_PHOTO =
  'https://nuccacare.com/wp-content/uploads/2022/08/healthsmart-homepage-module-nucca-adjustment.jpg';

function computeTimeLeft() {
  const diff = Math.max(0, EVENT_START_MS - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, started: diff === 0 };
}

const SCHEDULE_DAYS = [
  {
    day: 'Wednesday',
    date: 'Feb 3, 2027',
    time: '7:00 PM – 9:00 PM',
    title: 'Opening Event',
    preClass: null as string | null,
    xraySlots: ['5:00 PM – 6:00 PM (1-hr slot)'],
    meals: 'Evening Welcome · Optional Dinner (Not Included)',
    highlight: 'Course officially begins · All 4 days required · Optional Wed group dinner (not included)',
    accent: 'border-navy-200 bg-white',
    badge: 'bg-navy-900 text-white',
  },
  {
    day: 'Thursday',
    date: 'Feb 4, 2027',
    time: '9:00 AM – 9:00 PM',
    title: 'Full-Day Intensive & Practice',
    preClass: '8:30 AM – 9:00 AM · Adjustment Practice & Eval (w/ Group Leaders)',
    xraySlots: ['5:30 AM – 6:30 AM', '6:30 AM – 7:30 AM', '9:30 PM – 10:30 PM'],
    meals: 'Lunch & Dinner Included',
    highlight: 'Please RSVP for Thursday Dinner (+ any paid guests)',
    accent: 'border-gold-200 bg-white',
    badge: 'bg-gold-600 text-white',
  },
  {
    day: 'Friday',
    date: 'Feb 5, 2027',
    time: '8:00 AM – 5:00 PM',
    title: 'Course Sessions & Special Event',
    preClass: '7:30 AM – 8:00 AM · Adjustment Practice & Eval (w/ Group Leaders)',
    xraySlots: ['5:30 AM – 6:30 AM', '6:30 AM – 7:30 AM'],
    meals: 'Lunch & Dinner Included',
    highlight: 'Special Event from 6:00 PM – 9:00 PM · RSVP for Friday Dinner',
    accent: 'border-gold-300 bg-gold-50/30',
    badge: 'bg-gold-600 text-white',
  },
  {
    day: 'Saturday',
    date: 'Feb 6, 2027',
    time: '8:00 AM – 5:00 PM',
    title: 'Final Day & Official Group Photo',
    preClass: '7:30 AM – 8:00 AM · Adjustment Practice & Eval (w/ Group Leaders)',
    xraySlots: ['5:30 AM – 6:30 AM', '6:30 AM – 7:30 AM'],
    meals: 'Lunch Included · Optional Dinner (Not Included)',
    highlight: 'Closing mastery sessions, GSC 2027 Group Photo & optional Sat dinner (not included)',
    accent: 'border-navy-200 bg-white',
    badge: 'bg-navy-900 text-white',
  },
];

export const EventLandingPage: React.FC<EventLandingPageProps> = ({
  doctors,
  canAccessDirectory = true,
  onGoDirectory,
  onGoProgress,
  onGoEdit,
}) => {
  const [countdown, setCountdown] = useState(computeTimeLeft);

  useEffect(() => {
    const timer = setInterval(() => setCountdown(computeTimeLeft()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Exact LP leadership & faculty display order: Michael > Jack > Marcella > Daiki > Lisa
  const LP_FACULTY_ORDER = [
    'michael-russamano',
    'jack-stockwell',
    'marcella-ziska',
    'daiki-ishiyama',
    'lisa-dickholtz',
  ];
  const instructors = doctors
    .filter((d) => d.isInstructor)
    .sort((a, b) => {
      const ia = LP_FACULTY_ORDER.indexOf(a.id);
      const ib = LP_FACULTY_ORDER.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  const countryCount = new Set(doctors.map((d) => d.country).filter(Boolean)).size;

  return (
    <div className="bg-white text-navy-900">
      {/* ================================================================= */}
      {/* 1. HERO SECTION + LIVE COUNTDOWN TO GSC 2027                      */}
      {/* ================================================================= */}
      <section className="relative bg-white border-b border-slate-200/80 overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-45"
          style={{
            backgroundImage:
              'radial-gradient(circle at 88% 12%, rgba(226, 169, 68, 0.16), transparent 36%), radial-gradient(circle at 8% 85%, rgba(16, 42, 67, 0.05), transparent 40%)',
          }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Editorial Headline */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-4">
                <img
                  src="/images/gsc-logo.png"
                  alt="The Gregory Standard — Next Level Performance · Pathway to Mastery"
                  className="w-24 h-24 sm:w-28 sm:h-28 object-contain shrink-0"
                />
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-navy-950 text-gold-300 text-[11px] font-extrabold tracking-widest uppercase">
                      <Sparkles className="w-3.5 h-3.5" />
                      The Gregory Standard · Pathway to Mastery
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gold-50 border border-gold-200 text-gold-800 text-[11px] font-bold">
                      <img
                        src="/images/dr-marshall-dickholtz-jr.jpg"
                        alt="Dr. Marshall Dickholtz Jr."
                        className="w-4 h-4 rounded-full object-cover object-top"
                      />
                      Honoring Dr. Marshall Dickholtz Jr.
                    </span>
                  </div>

                  <h1 className="font-display text-4xl sm:text-5xl xl:text-6xl font-semibold tracking-tight leading-[1.05] text-navy-950">
                    GSC 2027:{' '}
                    <span className="text-gold-600 italic">Next Level Performance</span>
                  </h1>
                </div>
              </div>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                We look forward to seeing you in{' '}
                <strong className="text-navy-900">Carefree, Arizona</strong> for four intensive days
                of precision NUCCA mastery, Dr. Marshall Dickholtz Jr.&apos;s original and new
                material, and exclusive hands-on clinical practice.
              </p>

              {/* Key Event Meta Pills */}
              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-semibold text-navy-900">
                <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200">
                  <Calendar className="w-4 h-4 text-gold-600" />
                  Wed, Feb 3 – Sat, Feb 6, 2027
                </span>
                <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200">
                  <MapPin className="w-4 h-4 text-gold-600" />
                  Hampton Inn Carefree, AZ
                </span>
                <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200">
                  <Users className="w-4 h-4 text-gold-600" />
                  {doctors.length} Doctors · {countryCount} Countries
                </span>
              </div>

              {/* Action CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={() => onGoEdit()}
                  className="px-5 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 shadow-sm transition-colors"
                >
                  <Edit3 className="w-4 h-4 text-gold-300" />
                  Complete My Info, Dinner RSVP &amp; Orders
                </button>
                {canAccessDirectory && (
                  <button
                    onClick={onGoDirectory}
                    className="px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-navy-900 font-bold text-xs sm:text-sm inline-flex items-center gap-2 border border-slate-300 shadow-sm transition-colors"
                  >
                    <Users className="w-4 h-4 text-gold-600" />
                    Member Directory &amp; Map
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={onGoProgress}
                  className="px-4 py-3 rounded-xl bg-gold-50 hover:bg-gold-100 text-gold-800 font-bold text-xs sm:text-sm inline-flex items-center gap-2 border border-gold-200 transition-colors"
                >
                  <BarChart3 className="w-4 h-4 text-gold-600" />
                  Certification Chart
                </button>
              </div>
            </div>

            {/* Right Column: Live Countdown Card + Pricing Highlight */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-3xl bg-white border-2 border-navy-900/10 shadow-card p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-gold-600">
                      Countdown to Opening Night
                    </p>
                    <p className="text-sm font-bold text-navy-950 mt-0.5">
                      Wednesday, Feb 3, 2027 · 7:00 PM MST
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-gold-50 border border-gold-200 text-gold-600 flex items-center justify-center">
                    <Clock className="w-5 h-5" />
                  </div>
                </div>

                {countdown.started ? (
                  <div className="py-4 text-center rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-sm">
                    GSC 2027 is Underway in Carefree, Arizona!
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-2.5">
                    {[
                      { label: 'Days', value: countdown.days },
                      { label: 'Hours', value: countdown.hours },
                      { label: 'Minutes', value: countdown.minutes },
                      { label: 'Seconds', value: countdown.seconds },
                    ].map((unit) => (
                      <div
                        key={unit.label}
                        className="rounded-2xl bg-slate-50 border border-slate-200/90 py-3.5 px-2 text-center"
                      >
                        <div className="text-2xl sm:text-3xl font-extrabold text-navy-950 tabular-nums leading-none">
                          {String(unit.value).padStart(2, '0')}
                        </div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mt-1.5">
                          {unit.label}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Tuition Strip */}
                <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-navy-950 text-white p-3.5">
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-gold-300">
                      GSC Alumni
                    </div>
                    <div className="text-2xl font-extrabold mt-0.5">$795</div>
                    <div className="text-[10.5px] text-navy-200 mt-0.5">Returning GSC Doctors</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                      Standard Pricing
                    </div>
                    <div className="text-2xl font-extrabold text-navy-950 mt-0.5">$995</div>
                    <div className="text-[10.5px] text-slate-500 mt-0.5">
                      Includes Mentoring (May 2026+)
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 2. COURSE SCHEDULE (4 DAYS + PRE-COURSE PROFESSIONAL SERVICE)     */}
      {/* ================================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-gold-600">
              Official Program Itinerary
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-navy-950 mt-1">
              GSC 2027 Course Schedule
            </h2>
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Class attendance is required all 4 days (Feb 3 – Feb 6, 2027)
          </div>
        </div>

        {/* Pre-Course Professional Service Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-amber-50 via-gold-50/70 to-white border-2 border-gold-300 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-gold-500 text-white flex items-center justify-center shrink-0 shadow-sm">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <span className="inline-block px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-extrabold uppercase tracking-wider mb-1">
                Pre-Course · Advance Reservation Required
              </span>
              <h3 className="text-base font-bold text-navy-950">
                Professional Service — Dr. Michael Russamano
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 mt-0.5">
                Offered <strong>ONLY</strong> on{' '}
                <strong className="text-navy-950">Tuesday Evening, Feb 2nd, 2027</strong> &amp;{' '}
                <strong className="text-navy-950">Wednesday, Feb 3rd, 2027</strong>. Unreserved
                requests will not be accepted.
              </p>
            </div>
          </div>
          <button
            onClick={() => onGoEdit()}
            className="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 shadow-sm"
          >
            Reserve My Slot
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 4-Day Schedule Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {SCHEDULE_DAYS.map((item) => (
            <div
              key={item.day}
              className={`rounded-2xl border p-5 shadow-sm flex flex-col justify-between gap-4 ${item.accent}`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${item.badge}`}>
                    {item.day}
                  </span>
                  <span className="text-xs font-bold text-slate-500">{item.date}</span>
                </div>
                <div className="text-lg font-extrabold text-navy-950 tracking-tight">
                  {item.time}
                </div>
                <h3 className="text-sm font-bold text-navy-900">{item.title}</h3>

                {/* Pre-Class Adjustment Practice & X-Ray Positioning Slots */}
                <div className="space-y-1.5 pt-1">
                  {item.preClass && (
                    <div className="rounded-lg bg-violet-50 border border-violet-200 px-2.5 py-1.5 text-[10.5px] font-semibold text-violet-950 leading-snug">
                      <span className="font-extrabold uppercase tracking-wider text-[9.5px] text-violet-700 block">
                        30 Min Before Class
                      </span>
                      {item.preClass}
                    </div>
                  )}
                  {item.xraySlots.length > 0 && (
                    <div className="rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1.5 text-[10.5px] text-sky-950 leading-snug">
                      <span className="font-extrabold uppercase tracking-wider text-[9.5px] text-sky-700 block">
                        X-Ray Positioning Practice / Practical
                      </span>
                      <div className="font-semibold mt-0.5 space-y-0.5">
                        {item.xraySlots.map((slot) => (
                          <div key={slot}>• {slot}</div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <Utensils className="w-3.5 h-3.5" />
                  {item.meals}
                </div>
                <p className="text-[11.5px] text-slate-500 leading-snug">{item.highlight}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Dedicated Practical & Pre-Class Practice Highlight Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-gradient-to-br from-sky-50 via-white to-slate-50 border-2 border-sky-200 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-sky-700 text-white text-[10px] font-extrabold uppercase tracking-wider">
                  1-Hour Slots · First Come, First Served
                </span>
                <span className="text-[11px] font-bold text-sky-900">Choose Top 3 Spots</span>
              </div>
              <h3 className="text-base font-extrabold text-navy-950">
                X-Ray Positioning Practice / Practical
              </h3>
              <p className="text-xs text-slate-700 leading-relaxed">
                Select your <strong>Top 3 preferred 1-hour slots</strong> on your Individual Page
                and you will be assigned on a <strong>first-come, first-served</strong> basis:
              </p>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] font-semibold text-navy-900 pt-1">
                <div className="rounded-lg bg-white border border-sky-200 px-2.5 py-1.5">
                  <strong>Wed Feb 3:</strong> 5:00 PM
                </div>
                <div className="rounded-lg bg-white border border-sky-200 px-2.5 py-1.5">
                  <strong>Thu Feb 4:</strong> 5:30 AM, 6:30 AM, 9:30 PM
                </div>
                <div className="rounded-lg bg-white border border-sky-200 px-2.5 py-1.5">
                  <strong>Fri Feb 5:</strong> 5:30 AM, 6:30 AM
                </div>
                <div className="rounded-lg bg-white border border-sky-200 px-2.5 py-1.5">
                  <strong>Sat Feb 6:</strong> 5:30 AM, 6:30 AM
                </div>
              </div>
            </div>
            <div>
              <button
                onClick={() => onGoEdit()}
                className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
              >
                Choose My Top 3 X-Ray Slots
                <ArrowRight className="w-3.5 h-3.5 text-gold-300" />
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-violet-50 via-white to-slate-50 border-2 border-violet-200 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-violet-700 text-white text-[10px] font-extrabold uppercase tracking-wider">
                  30 Min Before Regular Class
                </span>
                <span className="text-[11px] font-bold text-violet-900">2 Leaders per Group</span>
              </div>
              <h3 className="text-base font-extrabold text-navy-950">
                Adjustment Practice &amp; Evaluation with Group Leaders
              </h3>
              <p className="text-xs text-slate-700 leading-relaxed">
                Held daily <strong>30 minutes before regular class</strong> — each Peer Review
                Group picks <strong>two Group Leaders</strong> to lead hands-on adjustment practice
                and peer evaluation:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px] font-semibold text-navy-900 pt-1">
                <div className="rounded-lg bg-white border border-violet-200 px-2.5 py-1.5">
                  <strong>Thu Feb 4:</strong> 8:30 – 9:00 AM
                </div>
                <div className="rounded-lg bg-white border border-violet-200 px-2.5 py-1.5">
                  <strong>Fri Feb 5:</strong> 7:30 – 8:00 AM
                </div>
                <div className="rounded-lg bg-white border border-violet-200 px-2.5 py-1.5">
                  <strong>Sat Feb 6:</strong> 7:30 – 8:00 AM
                </div>
              </div>
            </div>
            <div>
              <button
                onClick={() => onGoEdit()}
                className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
              >
                Pick 2 Group Leaders
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 3. HOTEL & OFFICE LOCATIONS (WITH ADDRESSES & PHOTOS)             */}
      {/* ================================================================= */}
      <section className="border-y border-slate-200/80 bg-slate-50/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-gold-600">
              Carefree, Arizona Venues
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-navy-950 mt-1">
              Hotel &amp; Clinical Practice Locations
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Both venues are located minutes apart in Carefree, AZ for seamless travel between
              sessions and hands-on practice.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* HOTEL LOCATION CARD */}
            <article className="bg-white rounded-3xl border border-slate-200/90 shadow-card overflow-hidden flex flex-col">
              <div className="relative h-60 bg-navy-900 overflow-hidden">
                <img
                  src={HAMPTON_PHOTO}
                  alt="Hampton Inn Carefree, Arizona"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/75 via-transparent to-navy-950/20" />
                <div className="absolute top-4 left-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 text-navy-950 text-xs font-bold shadow-sm">
                    <Hotel className="w-3.5 h-3.5 text-gold-600" />
                    Official Hotel &amp; Course Location
                  </span>
                </div>
                <div className="absolute bottom-4 left-5 right-5 text-white">
                  <h3 className="text-2xl font-bold leading-tight">Hampton Inn Carefree</h3>
                  <p className="text-xs text-slate-200 mt-0.5">
                    Primary Course Venue · Opening Event &amp; Classroom Sessions
                  </p>
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-3 text-sm text-slate-700">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-navy-950">2 Easy St, Carefree, AZ 85377</p>
                      <p className="text-xs text-slate-500">
                        Heart of downtown Carefree · Steps from dining &amp; desert gardens
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-gold-600 shrink-0" />
                    <a
                      href="tel:+14804769200"
                      className="font-semibold text-navy-900 hover:text-gold-600"
                    >
                      (480) 476-9200
                    </a>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2 border-t border-slate-100">
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=Hampton+Inn+Carefree+2+Easy+St+Carefree+AZ+85377"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-gold-300" />
                    Open in Google Maps
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href="tel:+14804769200"
                    className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Call Hotel
                  </a>
                </div>
              </div>
            </article>

            {/* CAREFREE OFFICE LOCATION CARD */}
            <article className="bg-white rounded-3xl border border-slate-200/90 shadow-card overflow-hidden flex flex-col">
              <div className="relative h-60 bg-navy-900 overflow-hidden">
                <img
                  src={CAREFREE_OFFICE_PHOTO}
                  alt="Dr. Marshall Dickholtz Jr. Carefree Office Hands-On Practice"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/15 to-navy-950/20" />
                <div className="absolute top-4 left-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500 text-white text-xs font-bold shadow-sm">
                    <Building2 className="w-3.5 h-3.5" />
                    Hands-On Clinical Office Location
                  </span>
                </div>
                <div className="absolute bottom-4 left-5 right-5 text-white">
                  <h3 className="text-2xl font-bold leading-tight">
                    Dr. Marshall Dickholtz&apos;s Carefree Office
                  </h3>
                  <p className="text-xs text-slate-200 mt-0.5">
                    Sundance Gardens · Exclusive Hands-On Adjusting &amp; Practical Sessions
                  </p>
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-3 text-sm text-slate-700">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-navy-950">
                        7301 E. Sundance Trail, Suite B202, Carefree, AZ 85377
                      </p>
                      <p className="text-xs text-slate-500">
                        Located ~3 minutes from Hampton Inn Carefree · Dedicated NUCCA adjusting &amp;
                        imaging facility
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Award className="w-4 h-4 text-gold-600 shrink-0" />
                    <span className="text-xs font-semibold text-navy-800">
                      Exclusive Hands-On Practice for Registered GSC 2027 Doctors
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2 border-t border-slate-100">
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=7301+E+Sundance+Trail+Suite+B202+Carefree+AZ+85377"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-gold-300" />
                    Open in Google Maps
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href="https://www.google.com/maps/dir/?api=1&origin=Hampton+Inn+Carefree+2+Easy+St+Carefree+AZ+85377&destination=7301+E+Sundance+Trail+Carefree+AZ+85377"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    Directions from Hotel
                  </a>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 4. HONORING DR. MARSHALL DICKHOLTZ JR. & FACULTY DETAILS          */}
      {/* ================================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        {/* Honoring Dr. Marshall Dickholtz Jr. Legacy Tribute Banner */}
        <div className="rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-950 text-white p-6 sm:p-8 shadow-card border border-gold-500/25 overflow-hidden relative">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-3 flex justify-center">
              <div className="relative">
                <div className="w-40 h-48 sm:w-44 sm:h-52 rounded-2xl overflow-hidden border-2 border-gold-400/70 shadow-2xl">
                  <img
                    src="/images/dr-marshall-dickholtz-jr.jpg"
                    alt="Dr. Marshall Dickholtz Jr."
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 rounded-full bg-gold-500 text-navy-950 text-[10px] font-extrabold uppercase tracking-wider shadow-md">
                  In Loving Honor
                </div>
              </div>
            </div>
            <div className="md:col-span-6 space-y-3 text-center md:text-left">
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-gold-300">
                The Legacy of Precision NUCCA
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white leading-tight">
                Honoring Dr. Marshall Dickholtz Jr.
              </h2>
              <p className="text-sm text-navy-100/90 leading-relaxed">
                GSC 2027 continues the lifelong clinical mastery and teaching legacy of{' '}
                <strong className="text-white">Dr. Marshall Dickholtz Jr.</strong> — featuring his
                original and newly presented material alongside exclusive hands-on clinical practice
                at his Carefree, Arizona office.
              </p>
            </div>
            <div className="md:col-span-3 flex justify-center">
              <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-2xl bg-white p-3 shadow-xl flex items-center justify-center">
                <img
                  src="/images/gsc-logo.png"
                  alt="The Gregory Standard — Next Level Performance"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Course Details Column */}
          <div className="lg:col-span-5 space-y-5">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-gold-600">
                Program Curriculum
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-navy-950 mt-1">
                GSC Course Details
              </h2>
            </div>

            <ul className="space-y-3.5 text-sm text-slate-700">
              {[
                'Featuring Board Certified NUCCA Doctors & GSC Graduates: Dr. Michael Russamano, Dr. Jack Stockwell, Dr. Marcy Ziska, and Dr. Daiki Ishiyama (Director), chaired by Lisa Dickholtz (Chair of the GSC) — plus Guest Speakers TBD.',
                "Dr. Marshall Dickholtz Jr.'s Original and New Material.",
                "Exclusive Hands-On Practice at Dr. Marshall Dickholtz's Carefree Office.",
                'Course price includes Monthly Online Group Sessions and Individual Mentoring, beginning May 2026.',
              ].map((bullet) => (
                <li key={bullet} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{bullet}</span>
                </li>
              ))}
            </ul>

            {canAccessDirectory && (
              <button
                onClick={onGoDirectory}
                className="px-5 py-2.5 rounded-xl bg-navy-50 hover:bg-navy-100 text-navy-900 text-xs font-bold inline-flex items-center gap-2 transition-colors"
              >
                Meet All {doctors.length} Registered Doctors
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Featured Leadership & Faculty Cards (Chair + Director + Instructors) */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {instructors.map((inst) => (
              <div
                key={inst.id}
                className="rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden flex flex-col"
              >
                <div className="h-40 bg-navy-950 overflow-hidden relative">
                  {inst.doctorPhotoUrl ? (
                    <img
                      src={inst.doctorPhotoUrl}
                      alt={
                        inst.credential === 'GSC Chair'
                          ? `${inst.firstName} ${inst.lastName}`
                          : `Dr. ${inst.firstName} ${inst.lastName}`
                      }
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gold-300 font-bold text-xl">
                      {inst.firstName[0]}
                      {inst.lastName[0]}
                    </div>
                  )}
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-gold-500/95 text-white text-[9px] font-bold">
                    {inst.credential}
                  </span>
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-bold text-navy-950 leading-tight">
                    {inst.credential === 'GSC Chair'
                      ? `${inst.firstName} ${inst.lastName}`
                      : `Dr. ${inst.firstName === 'Marcella' ? 'Marcy' : inst.firstName} ${inst.lastName}`}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5 truncate">
                    {inst.credential === 'GSC Chair'
                      ? 'Carefree, AZ · Chair'
                      : `${inst.stateRegion} · Board Certified`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 5. QUALIFICATION, REQUIREMENTS & REFUND POLICY                    */}
      {/* ================================================================= */}
      <section className="border-t border-slate-200/80 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-gold-600">
              Standards &amp; Policies
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-navy-950 mt-1">
              Qualification, Requirements &amp; Policies
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2 shadow-sm">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-navy-900">
                Qualification
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                Active submission in your <strong>NUCCA Certification Program</strong>.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2 shadow-sm">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-navy-900">
                Participation Requirements
              </h3>
              <ul className="text-sm text-slate-700 space-y-1.5 leading-relaxed">
                <li>• Active participation in GSC Group Chat and Email.</li>
                <li>• Active participation in GSC Online and In-Person Sessions year-round.</li>
                <li className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-1">
                  <strong>Dietary Note:</strong> GSC cannot accommodate all dietary requests, but we
                  will do what we can.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-5 space-y-1.5 md:col-span-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-700">
                <ShieldAlert className="w-4 h-4" />
                Important Course Warning — Adjustments
              </div>
              <p className="text-sm font-bold text-rose-950 leading-relaxed">
                No adjustment will be made by GSC Instructors once the course has started.
                <span className="font-normal text-rose-900">
                  {' '}
                  Please reserve Professional Service with Dr. Michael Russamano in advance for
                  Tuesday, Feb 2nd or Wednesday, Feb 3rd if needed.
                </span>
              </p>
            </div>

            <div className="rounded-2xl border-2 border-rose-200 bg-rose-50/40 p-6 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-700">
                  <ShieldAlert className="w-4 h-4" />
                  GSC 2027 Participation Requirement
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10.5px] font-extrabold">
                  Deadline: Jan 15, 2027
                </span>
              </div>
              <ul className="text-xs sm:text-sm text-navy-950 space-y-1.5 leading-relaxed">
                <li>
                  • <strong>Candidates:</strong> Must pass at least{' '}
                  <strong>one NUCCA candidacy level</strong> for GSC 2027 by{' '}
                  <strong>January 15, 2027</strong>.
                </li>
                <li>
                  • <strong>Board Certification Candidates:</strong> Must pass at least{' '}
                  <strong>5 sets</strong> by January 15, 2027.
                </li>
                <li>
                  • <strong>Exceptions:</strong> Instructors must pass MCRP (<strong>all passed ✓</strong>);{' '}
                  <strong>Dr. John Dunn</strong> is exempted.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-navy-900">
                Refund Policy
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                <strong>No refunds.</strong> However, you can apply your full credit toward the next
                GSC within <strong>12 months</strong>.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
