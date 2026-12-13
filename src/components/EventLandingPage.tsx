import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  Building2,
  Calendar,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Film,
  Heart,
  Hotel,
  MapPin,
  Phone,
  ShieldAlert,
  Sparkles,
  Upload,
  Users,
  Utensils,
} from 'lucide-react';
import { DoctorProfile } from '../types';
import { GSC_PHOTOS_DRIVE_URL } from '../utils/doctorHelpers';

interface EventLandingPageProps {
  doctors: DoctorProfile[];
  canAccessDirectory?: boolean;
  onGoDirectory: () => void;
  onGoProgress: () => void;
  onGoEdit: (doctorId?: string, focusSection?: string) => void;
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

interface CalendarEventBlock {
  id: string;
  startHour: number; // e.g., 5.5 for 5:30 AM, 17 for 5:00 PM
  endHour: number;   // e.g., 6.5 for 6:30 AM, 21 for 9:00 PM
  timeLabel: string;
  title: string;
  subtitle: string;
  kind: 'class' | 'xray' | 'practice' | 'service' | 'special';
  targetSection?: string; // Deep-link section ID on Individual Page
  ctaLabel?: string;
}

interface CalendarDayColumn {
  key: string;
  dayShort: string;
  dayFull: string;
  dateNum: string;
  monthLabel: string;
  tag: string;
  mealNote: string;
  events: CalendarEventBlock[];
}

// Calendar spans 5:00 AM (5) to 11:00 PM (23) = 18 hours
const CAL_START_HOUR = 5;
const CAL_END_HOUR = 23;
const CAL_PX_PER_HOUR = 58;
const CAL_TOTAL_HEIGHT = (CAL_END_HOUR - CAL_START_HOUR) * CAL_PX_PER_HOUR;

const CAL_HOUR_MARKS = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];

function formatHourAxis(h: number): string {
  if (h === 12) return '12 PM';
  if (h > 12) return `${h - 12} PM`;
  return `${h} AM`;
}

const CALENDAR_DAYS: CalendarDayColumn[] = [
  {
    key: 'tue',
    dayShort: 'Tue',
    dayFull: 'Tuesday',
    dateNum: '2',
    monthLabel: 'Feb 2027',
    tag: 'Pre-Course',
    mealNote: 'RSVP Only',
    events: [
      {
        id: 'tue-service',
        startHour: 10,
        endHour: 20,
        timeLabel: 'From 10:00 AM',
        title: 'Dr. Michael Russamano Service',
        subtitle: 'RSVP Only · Request Required · @ Office',
        kind: 'service',
        targetSection: 'sec-russamano',
        ctaLabel: 'Request →',
      },
    ],
  },
  {
    key: 'wed',
    dayShort: 'Wed',
    dayFull: 'Wednesday',
    dateNum: '3',
    monthLabel: 'Feb 2027',
    tag: 'Day 1 · Required',
    mealNote: 'Optional Dinner (Not Included)',
    events: [
      {
        id: 'wed-service',
        startHour: 9,
        endHour: 16.5,
        timeLabel: 'Daytime',
        title: 'Dr. Michael Russamano Service',
        subtitle: 'RSVP Only · Request Required · @ Office',
        kind: 'service',
        targetSection: 'sec-russamano',
        ctaLabel: 'Request →',
      },
      {
        id: 'wed-xray-1700',
        startHour: 17,
        endHour: 18,
        timeLabel: '5:00 – 6:00 PM',
        title: 'X-Ray Practical · @ Office',
        subtitle: '',
        kind: 'xray',
        targetSection: 'sec-practical-slots',
        ctaLabel: 'Sign Up →',
      },
      {
        id: 'wed-opening',
        startHour: 19,
        endHour: 21,
        timeLabel: '7:00 – 9:00 PM',
        title: 'Opening Event',
        subtitle: 'Hampton Inn Carefree',
        kind: 'class',
      },
      {
        id: 'wed-xray-2130',
        startHour: 21.5,
        endHour: 22.5,
        timeLabel: '9:30 – 10:30 PM',
        title: 'X-Ray Practical · @ Office',
        subtitle: '',
        kind: 'xray',
        targetSection: 'sec-practical-slots',
        ctaLabel: 'Sign Up →',
      },
    ],
  },
  {
    key: 'thu',
    dayShort: 'Thu',
    dayFull: 'Thursday',
    dateNum: '4',
    monthLabel: 'Feb 2027',
    tag: 'Day 2 · Required',
    mealNote: 'Lunch & Dinner Included',
    events: [
      {
        id: 'thu-xray-0530',
        startHour: 5.5,
        endHour: 6.5,
        timeLabel: '5:30 – 6:30 AM',
        title: 'X-Ray Practical · @ Office',
        subtitle: '',
        kind: 'xray',
        targetSection: 'sec-practical-slots',
        ctaLabel: 'Sign Up →',
      },
      {
        id: 'thu-xray-0630',
        startHour: 6.5,
        endHour: 7.5,
        timeLabel: '6:30 – 7:30 AM',
        title: 'X-Ray Practical · @ Office',
        subtitle: '',
        kind: 'xray',
        targetSection: 'sec-practical-slots',
        ctaLabel: 'Sign Up →',
      },
      {
        id: 'thu-adj-0830',
        startHour: 8.5,
        endHour: 9.0,
        timeLabel: '8:30 – 9:00 AM',
        title: 'Adjustment Practice & Eval',
        subtitle: '',
        kind: 'practice',
        targetSection: 'sec-practical-slots',
      },
      {
        id: 'thu-class-am',
        startHour: 9,
        endHour: 12.25,
        timeLabel: '9:00 AM – 12:15 PM',
        title: 'Morning Class',
        subtitle: '',
        kind: 'class',
      },
      {
        id: 'thu-lunch',
        startHour: 12.25,
        endHour: 13.5,
        timeLabel: '12:15 – 1:30 PM',
        title: 'Lunch at Restaurant',
        subtitle: 'Included',
        kind: 'special',
      },
      {
        id: 'thu-class-pm',
        startHour: 13.5,
        endHour: 18,
        timeLabel: '1:30 – 6:00 PM',
        title: 'Afternoon Class & Office Practice',
        subtitle: '',
        kind: 'class',
      },
      {
        id: 'thu-dinner',
        startHour: 18,
        endHour: 19.5,
        timeLabel: '6:00 – 7:30 PM',
        title: 'Dinner',
        subtitle: 'Included',
        kind: 'special',
        targetSection: 'sec-dinner',
        ctaLabel: 'RSVP →',
      },
      {
        id: 'thu-class-eve',
        startHour: 19.5,
        endHour: 21,
        timeLabel: '7:30 – 9:00 PM',
        title: 'Evening Class',
        subtitle: '',
        kind: 'class',
      },
      {
        id: 'thu-xray-2130',
        startHour: 21.5,
        endHour: 22.5,
        timeLabel: '9:30 – 10:30 PM',
        title: 'X-Ray Practical · @ Office',
        subtitle: '',
        kind: 'xray',
        targetSection: 'sec-practical-slots',
        ctaLabel: 'Sign Up →',
      },
    ],
  },
  {
    key: 'fri',
    dayShort: 'Fri',
    dayFull: 'Friday',
    dateNum: '5',
    monthLabel: 'Feb 2027',
    tag: 'Day 3 · Required',
    mealNote: 'Lunch & Dinner Included',
    events: [
      {
        id: 'fri-xray-0530',
        startHour: 5.5,
        endHour: 6.5,
        timeLabel: '5:30 – 6:30 AM',
        title: 'X-Ray Practical · @ Office',
        subtitle: '',
        kind: 'xray',
        targetSection: 'sec-practical-slots',
        ctaLabel: 'Sign Up →',
      },
      {
        id: 'fri-xray-0630',
        startHour: 6.5,
        endHour: 7.5,
        timeLabel: '6:30 – 7:30 AM',
        title: 'X-Ray Practical · @ Office',
        subtitle: '',
        kind: 'xray',
        targetSection: 'sec-practical-slots',
        ctaLabel: 'Sign Up →',
      },
      {
        id: 'fri-adj-0730',
        startHour: 7.5,
        endHour: 8.0,
        timeLabel: '7:30 – 8:00 AM',
        title: 'Adjustment Practice & Eval',
        subtitle: '',
        kind: 'practice',
        targetSection: 'sec-practical-slots',
      },
      {
        id: 'fri-class-am',
        startHour: 8.0,
        endHour: 12.25,
        timeLabel: '8:00 AM – 12:15 PM',
        title: 'Morning Class',
        subtitle: '',
        kind: 'class',
      },
      {
        id: 'fri-luncheon',
        startHour: 12.25,
        endHour: 13.5,
        timeLabel: '12:15 – 1:30 PM',
        title: 'Luncheon Seminar',
        subtitle: 'Included',
        kind: 'special',
      },
      {
        id: 'fri-class-pm',
        startHour: 13.5,
        endHour: 17,
        timeLabel: '1:30 – 5:00 PM',
        title: 'Afternoon Class',
        subtitle: '',
        kind: 'class',
      },
      {
        id: 'fri-special',
        startHour: 18,
        endHour: 21,
        timeLabel: '6:00 – 9:00 PM',
        title: 'Special Event & Dinner',
        subtitle: 'Included',
        kind: 'special',
        targetSection: 'sec-dinner',
        ctaLabel: 'RSVP →',
      },
      {
        id: 'fri-xray-2130',
        startHour: 21.5,
        endHour: 22.5,
        timeLabel: '9:30 – 10:30 PM',
        title: 'X-Ray Practical · @ Office',
        subtitle: '',
        kind: 'xray',
        targetSection: 'sec-practical-slots',
        ctaLabel: 'Sign Up →',
      },
    ],
  },
  {
    key: 'sat',
    dayShort: 'Sat',
    dayFull: 'Saturday',
    dateNum: '6',
    monthLabel: 'Feb 2027',
    tag: 'Day 4 · Required',
    mealNote: 'Lunch Included · Opt. Dinner',
    events: [
      {
        id: 'sat-xray-0530',
        startHour: 5.5,
        endHour: 6.5,
        timeLabel: '5:30 – 6:30 AM',
        title: 'X-Ray Practical · @ Office',
        subtitle: '',
        kind: 'xray',
        targetSection: 'sec-practical-slots',
        ctaLabel: 'Sign Up →',
      },
      {
        id: 'sat-xray-0630',
        startHour: 6.5,
        endHour: 7.5,
        timeLabel: '6:30 – 7:30 AM',
        title: 'X-Ray Practical · @ Office',
        subtitle: '',
        kind: 'xray',
        targetSection: 'sec-practical-slots',
        ctaLabel: 'Sign Up →',
      },
      {
        id: 'sat-adj-0730',
        startHour: 7.5,
        endHour: 8.0,
        timeLabel: '7:30 – 8:00 AM',
        title: 'Adjustment Practice & Eval',
        subtitle: '',
        kind: 'practice',
        targetSection: 'sec-practical-slots',
      },
      {
        id: 'sat-class-am',
        startHour: 8.0,
        endHour: 12.0,
        timeLabel: '8:00 AM – 12:00 PM',
        title: 'Morning Class',
        subtitle: '',
        kind: 'class',
      },
      {
        id: 'sat-luncheon',
        startHour: 12.0,
        endHour: 13.0,
        timeLabel: '12:00 – 1:00 PM',
        title: 'Luncheon Seminar',
        subtitle: 'Included',
        kind: 'special',
      },
      {
        id: 'sat-class-pm',
        startHour: 13.0,
        endHour: 17,
        timeLabel: '1:00 – 5:00 PM',
        title: 'Afternoon Class & Group Photo',
        subtitle: '',
        kind: 'class',
      },
      {
        id: 'sat-dinner',
        startHour: 18.5,
        endHour: 21,
        timeLabel: 'Evening',
        title: 'Optional Dinner / Instructor Debrief',
        subtitle: 'Not Included (Participants)',
        kind: 'special',
        targetSection: 'sec-dinner',
        ctaLabel: 'RSVP →',
      },
    ],
  },
];

const EVENT_KIND_STYLE: Record<
  CalendarEventBlock['kind'],
  { bg: string; border: string; title: string; time: string; hover: string }
> = {
  class: {
    bg: 'bg-navy-900 text-white',
    border: 'border-navy-950',
    title: 'text-white',
    time: 'text-gold-300',
    hover: 'hover:bg-navy-800',
  },
  xray: {
    bg: 'bg-sky-50 text-sky-950',
    border: 'border-sky-300 border-l-4 border-l-sky-600',
    title: 'text-sky-950',
    time: 'text-sky-700',
    hover: 'hover:bg-sky-100 hover:border-sky-500',
  },
  practice: {
    bg: 'bg-violet-50 text-violet-950',
    border: 'border-violet-300 border-l-4 border-l-violet-600',
    title: 'text-violet-950',
    time: 'text-violet-700',
    hover: 'hover:bg-violet-100 hover:border-violet-500',
  },
  service: {
    bg: 'bg-amber-50 text-amber-950',
    border: 'border-amber-300 border-l-4 border-l-gold-600',
    title: 'text-amber-950',
    time: 'text-amber-800',
    hover: 'hover:bg-amber-100 hover:border-amber-500',
  },
  special: {
    bg: 'bg-emerald-50 text-emerald-950',
    border: 'border-emerald-300 border-l-4 border-l-emerald-600',
    title: 'text-emerald-950',
    time: 'text-emerald-800',
    hover: 'hover:bg-emerald-100 hover:border-emerald-500',
  },
};

export const EventLandingPage: React.FC<EventLandingPageProps> = ({
  doctors,
  canAccessDirectory = true,
  onGoDirectory,
  onGoProgress,
  onGoEdit,
}) => {
  const [countdown, setCountdown] = useState(computeTimeLeft);
  const [copiedPhotosLink, setCopiedPhotosLink] = useState(false);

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
                <a
                  href="#lp-photos-videos"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById('lp-photos-videos')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-4 py-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold text-xs sm:text-sm inline-flex items-center gap-2 border border-emerald-200 transition-colors"
                >
                  <Camera className="w-4 h-4 text-emerald-700" />
                  Upload Photos &amp; Videos
                </a>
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
                RSVP Only · Advance Request Required
              </span>
              <h3 className="text-base font-bold text-navy-950">
                Professional Service — Dr. Michael Russamano
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 mt-0.5">
                RSVP only for <strong className="text-navy-950">Tue Feb 2 (from 10:00 AM)</strong>{' '}
                &amp; <strong className="text-navy-950">Wed Feb 3</strong>. View details and submit
                your request on your Individual Page.
              </p>
            </div>
          </div>
          <button
            onClick={() => onGoEdit(undefined, 'sec-russamano')}
            className="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 shadow-sm"
          >
            Reserve My Slot
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Interactive Calendar Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 border border-slate-200/90 px-4 py-3 text-[11px]">
          <div className="flex flex-wrap items-center gap-3 font-semibold text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-navy-900" />
              Required Class / Opening
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-sky-500" />
              X-Ray Positioning Practical @ Carefree Office (1-hr · Top 3 FCFS)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-violet-600" />
              Adjustment Practice &amp; Eval (Everyone · 2 Group Leaders)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-gold-500" />
              Dr. Russamano Service
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-600" />
              Meals / Luncheon Seminars / Special Event
            </span>
          </div>
          <span className="text-[11px] font-bold text-navy-800">
            Click any highlighted slot to jump to Sign-Up on your Individual Page →
          </span>
        </div>

        {/* Desktop Time-Grid Calendar (Tue Feb 2 – Sat Feb 6, 2027) */}
        <div className="hidden lg:block rounded-3xl border border-slate-200 bg-white shadow-card overflow-hidden">
          {/* Day Column Headers */}
          <div className="grid grid-cols-[68px_repeat(5,minmax(0,1fr))] border-b border-slate-200 bg-slate-50/90">
            <div className="p-3 border-r border-slate-200 flex items-end justify-center text-[10px] font-bold uppercase tracking-wider text-slate-400">
              MST
            </div>
            {CALENDAR_DAYS.map((col, idx) => (
              <div
                key={col.key}
                className={`p-3.5 ${idx < CALENDAR_DAYS.length - 1 ? 'border-r border-slate-200' : ''} ${
                  col.key === 'tue' ? 'bg-amber-50/40' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500">
                    {col.dayShort} · {col.monthLabel}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                      col.key === 'tue'
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-navy-900 text-gold-300'
                    }`}
                  >
                    {col.tag}
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-extrabold text-navy-950 leading-none">
                    Feb {col.dateNum}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">{col.dayFull}</span>
                </div>
                <div className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700">
                  <Utensils className="w-3 h-3 shrink-0" />
                  <span className="truncate">{col.mealNote}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Hourly Time Grid + Positioned Event Blocks */}
          <div
            className="grid grid-cols-[68px_repeat(5,minmax(0,1fr))] relative"
            style={{ height: `${CAL_TOTAL_HEIGHT}px` }}
          >
            {/* Left Time Axis */}
            <div className="relative border-r border-slate-200 bg-slate-50/50">
              {CAL_HOUR_MARKS.map((h) => (
                <div
                  key={h}
                  style={{ top: `${(h - CAL_START_HOUR) * CAL_PX_PER_HOUR}px` }}
                  className="absolute left-0 right-0 -translate-y-2 text-right pr-2.5 text-[10px] font-bold text-slate-400 tabular-nums select-none"
                >
                  {formatHourAxis(h)}
                </div>
              ))}
            </div>

            {/* 5 Day Columns */}
            {CALENDAR_DAYS.map((col, idx) => (
              <div
                key={col.key}
                className={`relative ${
                  idx < CALENDAR_DAYS.length - 1 ? 'border-r border-slate-200/80' : ''
                } ${col.key === 'tue' ? 'bg-amber-50/15' : 'bg-white'}`}
              >
                {/* Horizontal Hour Guide Lines */}
                {CAL_HOUR_MARKS.map((h) => (
                  <div
                    key={h}
                    style={{ top: `${(h - CAL_START_HOUR) * CAL_PX_PER_HOUR}px` }}
                    className="absolute left-0 right-0 border-t border-slate-100 pointer-events-none"
                  />
                ))}

                {/* Event Blocks */}
                {col.events.map((ev) => {
                  const top = (ev.startHour - CAL_START_HOUR) * CAL_PX_PER_HOUR + 1;
                  const rawHeight = (ev.endHour - ev.startHour) * CAL_PX_PER_HOUR - 2;
                  const height = Math.max(rawHeight, 26);
                  const style = EVENT_KIND_STYLE[ev.kind];
                  const isHalfHour = height < 44;
                  const isCompact = height < 68;
                  const clickable = Boolean(ev.targetSection);

                  const inner = (
                    <div className="h-full flex flex-col justify-center overflow-hidden">
                      {isHalfHour ? (
                        <div className="flex items-center justify-between gap-1 min-w-0">
                          <span className={`text-[10px] font-extrabold truncate ${style.title}`}>
                            {ev.timeLabel.split('–')[0].trim()} · {ev.title}
                          </span>
                          {ev.ctaLabel && (
                            <span className="text-[9px] font-extrabold text-violet-800 shrink-0 underline">
                              {ev.ctaLabel}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`text-[9.5px] font-extrabold uppercase tracking-tight leading-none truncate ${style.time}`}
                            >
                              {ev.timeLabel}
                            </span>
                            {ev.ctaLabel && (
                              <span
                                className={`text-[9px] font-extrabold shrink-0 underline ${
                                  ev.kind === 'class' ? 'text-gold-300' : 'text-navy-800'
                                }`}
                              >
                                {ev.ctaLabel}
                              </span>
                            )}
                          </div>
                          <p
                            className={`font-extrabold leading-tight truncate ${
                              isCompact ? 'text-[10.5px] mt-0.5' : 'text-xs mt-1'
                            } ${style.title}`}
                          >
                            {ev.title}
                          </p>
                          {!isCompact && ev.subtitle && (
                            <p
                              className={`text-[10px] leading-snug mt-0.5 line-clamp-3 ${
                                ev.kind === 'class' ? 'text-navy-100' : 'text-slate-600'
                              }`}
                            >
                              {ev.subtitle}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );

                  if (clickable) {
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => onGoEdit(undefined, ev.targetSection)}
                        style={{ top: `${top}px`, height: `${height}px` }}
                        title={`${ev.title} (${ev.timeLabel}) — Click to open sign-up on Individual Page`}
                        className={`absolute left-1 right-1 rounded-xl border px-2 py-1 text-left transition-all shadow-xs cursor-pointer ${style.bg} ${style.border} ${style.hover}`}
                      >
                        {inner}
                      </button>
                    );
                  }

                  return (
                    <div
                      key={ev.id}
                      style={{ top: `${top}px`, height: `${height}px` }}
                      className={`absolute left-1 right-1 rounded-xl border px-2.5 py-1.5 shadow-xs ${style.bg} ${style.border}`}
                    >
                      {inner}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Mobile / Tablet Chronological Calendar Agenda */}
        <div className="lg:hidden space-y-4">
          {CALENDAR_DAYS.map((col) => (
            <div
              key={col.key}
              className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
            >
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <span className="text-sm font-extrabold text-navy-950">
                    {col.dayFull}, Feb {col.dateNum}, 2027
                  </span>
                  <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">{col.mealNote}</p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                    col.key === 'tue'
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-navy-900 text-gold-300'
                  }`}
                >
                  {col.tag}
                </span>
              </div>
              <div className="p-3 space-y-2">
                {col.events.map((ev) => {
                  const style = EVENT_KIND_STYLE[ev.kind];
                  const clickable = Boolean(ev.targetSection);
                  const content = (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[10.5px] font-extrabold ${style.time}`}>
                          {ev.timeLabel}
                        </span>
                        {ev.ctaLabel && (
                          <span
                            className={`text-[10.5px] font-extrabold underline ${
                              ev.kind === 'class' ? 'text-gold-300' : 'text-navy-800'
                            }`}
                          >
                            {ev.ctaLabel}
                          </span>
                        )}
                      </div>
                      <p className={`text-xs font-extrabold mt-0.5 ${style.title}`}>{ev.title}</p>
                      {ev.subtitle && (
                        <p
                          className={`text-[11px] mt-0.5 ${
                            ev.kind === 'class' ? 'text-navy-100' : 'text-slate-600'
                          }`}
                        >
                          {ev.subtitle}
                        </p>
                      )}
                    </>
                  );
                  return clickable ? (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => onGoEdit(undefined, ev.targetSection)}
                      className={`w-full text-left rounded-xl border p-3 transition-all ${style.bg} ${style.border} ${style.hover}`}
                    >
                      {content}
                    </button>
                  ) : (
                    <div
                      key={ev.id}
                      className={`rounded-xl border p-3 ${style.bg} ${style.border}`}
                    >
                      {content}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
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
      {/* 4B. GSC 2027 PHOTOS & VIDEOS — CAPTURE GREAT MEMORIES             */}
      {/* ================================================================= */}
      <section
        id="lp-photos-videos"
        className="border-t border-slate-200/80 bg-gradient-to-br from-amber-50/60 via-white to-sky-50/50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="rounded-3xl bg-white border-2 border-gold-300/90 shadow-card overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left: Heartfelt Message & Photo/Video Callout */}
              <div className="lg:col-span-7 p-7 sm:p-10 space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-100 border border-gold-300 text-gold-900 text-xs font-extrabold uppercase tracking-wider">
                  <Camera className="w-3.5 h-3.5 text-gold-700" />
                  GSC 2027 Shared Album · Open to Everyone
                </div>

                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-navy-950 leading-tight">
                  Photos &amp; Videos —{' '}
                  <span className="text-gold-600 italic">Make Great Memories!</span>
                </h2>

                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                  Let&apos;s capture a lot of wonderful memories together! We are planning to put
                  together an official <strong className="text-navy-950">GSC 2027 highlight video</strong>{' '}
                  after the course. Please snap and upload photos and video clips throughout the
                  week — especially candid moments of our{' '}
                  <strong className="text-navy-950">
                    Instructors and volunteers working hard
                  </strong>{' '}
                  behind the scenes, hands-on clinical practice, dinners, and group celebrations!
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-navy-900">
                      <Heart className="w-4 h-4 text-rose-500 shrink-0" />
                      Instructors &amp; Volunteers
                    </div>
                    <p className="text-[11.5px] text-slate-600 leading-snug">
                      Help capture our instructors and volunteers teaching, setting up, and working
                      hard!
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-navy-900">
                      <Film className="w-4 h-4 text-gold-600 shrink-0" />
                      Highlight Video Clips
                    </div>
                    <p className="text-[11.5px] text-slate-600 leading-snug">
                      Short phone videos, hands-on moments, smiles, and evening celebrations all
                      welcome.
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-navy-900">
                      <Upload className="w-4 h-4 text-emerald-600 shrink-0" />
                      No Restrictions
                    </div>
                    <p className="text-[11.5px] text-slate-600 leading-snug">
                      Any phone or camera file — no size limits, no special permissions needed.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: Big, Super-Simple 1-Tap Upload Box */}
              <div className="lg:col-span-5 bg-navy-950 text-white p-7 sm:p-10 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-extrabold uppercase tracking-wider">
                    ✓ Unrestricted Upload · Easy 1-Tap
                  </span>
                  <h3 className="text-xl font-bold leading-snug">
                    Upload Directly to the GSC 2027 Folder
                  </h3>
                  <p className="text-xs sm:text-sm text-navy-200 leading-relaxed">
                    Every upload goes straight into the official{' '}
                    <strong className="text-white">GSC 2027 / Photos and Videos</strong> Google
                    Drive folder.
                  </p>
                </div>

                <ol className="space-y-2.5 text-xs text-navy-100">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-gold-500 text-navy-950 text-[11px] font-extrabold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span>
                      Tap <strong className="text-white">Open Upload Folder</strong> below from your
                      phone or computer.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-gold-500 text-navy-950 text-[11px] font-extrabold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span>
                      Tap <strong className="text-white">+ New → File Upload</strong> (or just drag
                      &amp; drop from your photos).
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-gold-500 text-navy-950 text-[11px] font-extrabold flex items-center justify-center shrink-0">
                      3
                    </span>
                    <span>
                      Drop as many photos &amp; videos as you like — full quality, no limits!
                    </span>
                  </li>
                </ol>

                <div className="space-y-2.5 pt-1">
                  <a
                    href={GSC_PHOTOS_DRIVE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 px-5 rounded-2xl bg-gold-500 hover:bg-gold-400 text-navy-950 font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg transition-colors"
                  >
                    <Upload className="w-4.5 h-4.5" />
                    Open Photos &amp; Videos Upload Folder
                    <ExternalLink className="w-4 h-4" />
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(GSC_PHOTOS_DRIVE_URL).then(() => {
                        setCopiedPhotosLink(true);
                        setTimeout(() => setCopiedPhotosLink(false), 2500);
                      });
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 border border-white/15 transition-colors"
                  >
                    {copiedPhotosLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Upload Folder Link Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-gold-300" />
                        Copy Upload Link to Share
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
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
