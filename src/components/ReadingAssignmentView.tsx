import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Download,
  Headphones,
  Loader2,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Sparkles,
  Users,
  Volume2,
} from 'lucide-react';
import {
  DoctorOverride,
  DoctorProfile,
  DoctorReadingAssignment,
  ReadingSignOffEntry,
} from '../types';
import { READING_ASSIGNMENT_META, READING_CHAPTERS } from '../data/readingAssignment';
import { formatMemberName } from '../utils/doctorHelpers';

interface ReadingAssignmentViewProps {
  doctors: DoctorProfile[];
  currentUserEmail?: string;
  currentUserName?: string;
  singleDoctorId?: string;
  onSaveReading: (doctorId: string, patch: DoctorOverride) => Promise<void>;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function emptySignOff(defaultName = ''): ReadingSignOffEntry {
  return {
    discovered: '',
    signedName: defaultName,
    signedDate: new Date().toISOString().slice(0, 10),
    completed: false,
  };
}

function daysUntil(isoDate: string): number {
  const target = new Date(`${isoDate}T23:59:59-07:00`).getTime();
  return Math.max(0, Math.ceil((target - Date.now()) / (1000 * 60 * 60 * 24)));
}

export const ReadingAssignmentView: React.FC<ReadingAssignmentViewProps> = ({
  doctors,
  currentUserEmail,
  singleDoctorId,
  onSaveReading,
}) => {
  // Exclude GSC Chair from mandatory doctor reading tracker? Keep all 32 doctors (exclude Lisa Chair)
  const readingDoctors = useMemo(
    () => doctors.filter((d) => d.id !== 'lisa-dickholtz' && d.credential !== 'GSC Chair'),
    [doctors]
  );

  // Default selected doctor to singleDoctorId or signed-in doctor if email matches
  const defaultDoctorId = useMemo(() => {
    if (singleDoctorId) return singleDoctorId;
    const email = (currentUserEmail || '').trim().toLowerCase();
    if (email) {
      const match = readingDoctors.find((d) => d.email.trim().toLowerCase() === email);
      if (match) return match.id;
      if (email === 'nuccajp@gmail.com' || email === 'daiki.dc@gmail.com') {
        return 'daiki-ishiyama';
      }
    }
    return readingDoctors[0]?.id || '';
  }, [readingDoctors, currentUserEmail, singleDoctorId]);

  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(defaultDoctorId);
  useEffect(() => {
    if (singleDoctorId) setSelectedDoctorId(singleDoctorId);
    else if (!selectedDoctorId && defaultDoctorId) setSelectedDoctorId(defaultDoctorId);
  }, [defaultDoctorId, selectedDoctorId, singleDoctorId]);

  const selectedDoctor = useMemo(
    () => readingDoctors.find((d) => d.id === selectedDoctorId) || readingDoctors[0],
    [readingDoctors, selectedDoctorId]
  );

  // Audiobook Player State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(READING_CHAPTERS[0].durationSec);
  const [showAllChapters, setShowAllChapters] = useState(false);

  const currentChapter = READING_CHAPTERS[chapterIdx];

  // Reflection & Sign-off form state for selected doctor
  const [decEntry, setDecEntry] = useState<ReadingSignOffEntry>(() =>
    selectedDoctor?.readingAssignment?.december2026 ||
    emptySignOff(selectedDoctor ? formatMemberName(selectedDoctor) : '')
  );
  const [janEntry, setJanEntry] = useState<ReadingSignOffEntry>(() =>
    selectedDoctor?.readingAssignment?.january2027 ||
    emptySignOff(selectedDoctor ? formatMemberName(selectedDoctor) : '')
  );
  const [savingPeriod, setSavingPeriod] = useState<'dec' | 'jan' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [trackerFilter, setTrackerFilter] = useState<'all' | 'completed' | 'pending'>('all');

  useEffect(() => {
    if (!selectedDoctor) return;
    const ra = selectedDoctor.readingAssignment;
    const defName = formatMemberName(selectedDoctor);
    setDecEntry(
      ra?.december2026
        ? { ...emptySignOff(defName), ...ra.december2026 }
        : emptySignOff(defName)
    );
    setJanEntry(
      ra?.january2027
        ? { ...emptySignOff(defName), ...ra.january2027 }
        : emptySignOff(defName)
    );
  }, [selectedDoctor]);

  // Keep HTMLAudioElement playbackRate synced
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
    const a = audio as HTMLAudioElement & {
      preservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    if (typeof a.preservesPitch !== 'undefined') a.preservesPitch = true;
    if (typeof a.webkitPreservesPitch !== 'undefined') a.webkitPreservesPitch = true;
  }, [playbackRate, chapterIdx]);

  const selectChapter = (idx: number, autoPlay = false) => {
    setChapterIdx(idx);
    setCurrentTime(0);
    setDuration(READING_CHAPTERS[idx].durationSec);
    setTimeout(() => {
      const audio = audioRef.current;
      if (!audio) return;
      audio.playbackRate = playbackRate;
      if (autoPlay) {
        audio.play().catch(() => {});
        setIsPlaying(true);
      } else {
        audio.pause();
        setIsPlaying(false);
      }
    }, 40);
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
    if (audio.paused) {
      audio.play().catch(() => {});
      setIsPlaying(true);
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const skipSeconds = (delta: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, Math.min(audio.duration || duration, audio.currentTime + delta));
    setCurrentTime(audio.currentTime);
  };

  const markChapterListened = async (chapterId: string) => {
    if (!selectedDoctor) return;
    const existing = selectedDoctor.readingAssignment || {};
    const listened = new Set(existing.listenedChapters || []);
    if (listened.has(chapterId)) return;
    listened.add(chapterId);
    const next: DoctorReadingAssignment = {
      ...existing,
      listenedChapters: Array.from(listened),
    };
    await onSaveReading(selectedDoctor.id, { readingAssignment: next });
  };

  const handleAudioEnded = () => {
    markChapterListened(currentChapter.id);
    if (chapterIdx < READING_CHAPTERS.length - 1) {
      selectChapter(chapterIdx + 1, true);
    } else {
      setIsPlaying(false);
    }
  };

  const handleSaveSignOff = async (period: 'dec' | 'jan', markCompleted: boolean) => {
    if (!selectedDoctor) return;
    const entry = period === 'dec' ? decEntry : janEntry;
    if (markCompleted && !entry.discovered.trim()) {
      alert('Please write what you discovered from the assignment before signing off.');
      return;
    }
    if (markCompleted && !entry.signedName.trim()) {
      alert('Please enter your name to sign off.');
      return;
    }

    const updatedEntry: ReadingSignOffEntry = {
      ...entry,
      signedDate: entry.signedDate || new Date().toISOString().slice(0, 10),
      completed: markCompleted,
      updatedAt: new Date().toISOString(),
    };

    const existing = selectedDoctor.readingAssignment || {};
    const next: DoctorReadingAssignment = {
      ...existing,
      december2026: period === 'dec' ? updatedEntry : existing.december2026,
      january2027: period === 'jan' ? updatedEntry : existing.january2027,
    };

    setSavingPeriod(period);
    try {
      await onSaveReading(selectedDoctor.id, { readingAssignment: next });
      if (period === 'dec') setDecEntry(updatedEntry);
      else setJanEntry(updatedEntry);
      setToast(
        period === 'dec'
          ? markCompleted
            ? 'December 2026 Reading Assignment Signed Off ✓'
            : 'Saved December 2026 draft'
          : markCompleted
            ? 'January 15, 2027 Reading Assignment Signed Off ✓'
            : 'Saved January 15, 2027 draft'
      );
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSavingPeriod(null);
    }
  };

  const totalAudiobookSec = useMemo(
    () => READING_CHAPTERS.reduce((sum, ch) => sum + ch.durationSec, 0),
    []
  );

  const cohortStats = useMemo(() => {
    const decDone = readingDoctors.filter((d) => d.readingAssignment?.december2026?.completed).length;
    const janDone = readingDoctors.filter((d) => d.readingAssignment?.january2027?.completed).length;
    const bothDone = readingDoctors.filter(
      (d) =>
        d.readingAssignment?.december2026?.completed &&
        d.readingAssignment?.january2027?.completed
    ).length;
    return { decDone, janDone, bothDone, total: readingDoctors.length };
  }, [readingDoctors]);

  const filteredTrackerDoctors = useMemo(() => {
    return readingDoctors.filter((d) => {
      const done =
        Boolean(d.readingAssignment?.december2026?.completed) ||
        Boolean(d.readingAssignment?.january2027?.completed);
      if (trackerFilter === 'completed') return done;
      if (trackerFilter === 'pending') return !done;
      return true;
    });
  }, [readingDoctors, trackerFilter]);

  const listenedSet = new Set(selectedDoctor?.readingAssignment?.listenedChapters || []);
  const decDaysLeft = daysUntil(READING_ASSIGNMENT_META.decemberDeadline);
  const janDaysLeft = daysUntil(READING_ASSIGNMENT_META.januaryDeadline);

  return (
    <div className="space-y-6 pb-12">
      {/* ================================================================= */}
      {/* HEADER & ASSIGNMENT DEADLINES                                     */}
      {/* ================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold-50 border border-gold-200 text-gold-700 text-[11px] font-bold uppercase tracking-wider">
              <BookOpen className="w-3.5 h-3.5" />
              GSC 2027 Required Reading &amp; Audiobook Assignment
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-navy-950 leading-tight">
              {READING_ASSIGNMENT_META.title}
            </h1>
            <p className="text-sm text-slate-600">
              <strong>{READING_ASSIGNMENT_META.subtitle}</strong> — {READING_ASSIGNMENT_META.author}
              <span className="block text-xs text-slate-500 mt-0.5">
                {READING_ASSIGNMENT_META.publication}
              </span>
            </p>
          </div>

          <div className="flex flex-col gap-2 shrink-0">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900">
              <CalendarClock className="w-4 h-4 text-amber-600" />
              Round 1: December 2026 ({decDaysLeft}d left)
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-900">
              <CalendarClock className="w-4 h-4 text-rose-600" />
              Round 2: Due Jan 15, 2027 ({janDaysLeft}d left)
            </div>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          <div className="rounded-xl border border-navy-200 bg-navy-50/50 px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-navy-800">
                Full Audiobook
              </div>
              <div className="text-[11px] text-slate-600">
                {READING_CHAPTERS.length} Chapters · up to 2.0x
              </div>
            </div>
            <span className="text-lg font-extrabold text-navy-950">
              {Math.round(totalAudiobookSec / 60)}m
            </span>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-900">
                Dec 2026 Sign-Offs
              </div>
              <div className="text-[11px] text-amber-800/80">Must complete in Dec</div>
            </div>
            <span className="text-lg font-extrabold text-amber-950">
              {cohortStats.decDone}
              <span className="text-xs font-semibold text-slate-500">/{cohortStats.total}</span>
            </span>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-900">
                Jan 15 Sign-Offs
              </div>
              <div className="text-[11px] text-emerald-800/80">Final review by 1/15/2027</div>
            </div>
            <span className="text-lg font-extrabold text-emerald-950">
              {cohortStats.janDone}
              <span className="text-xs font-semibold text-slate-500">/{cohortStats.total}</span>
            </span>
          </div>

          <div className="rounded-xl border border-purple-200 bg-purple-50/60 px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-purple-900">
                Both Rounds Done
              </div>
              <div className="text-[11px] text-purple-800/80">Dec + Jan 15 signed</div>
            </div>
            <span className="text-lg font-extrabold text-purple-950">
              {cohortStats.bothDone}
              <span className="text-xs font-semibold text-slate-500">/{cohortStats.total}</span>
            </span>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* AUDIOBOOK PLAYER (0.75x to 2.0x Speed + Chapter Controls)         */}
      {/* ================================================================= */}
      <div className="rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-950 text-white shadow-xl border border-gold-500/25 overflow-hidden">
        <audio
          ref={audioRef}
          src={currentChapter.audioUrl}
          preload="metadata"
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            if (e.currentTarget.duration) setDuration(e.currentTarget.duration);
            e.currentTarget.playbackRate = playbackRate;
          }}
          onEnded={handleAudioEnded}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />

        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gold-500 text-navy-950 flex items-center justify-center shrink-0 shadow-lg">
                <Headphones className="w-6 h-6" />
              </div>
              <div>
                <div className="text-[10.5px] font-extrabold uppercase tracking-[0.2em] text-gold-300">
                  Audiobook · Chapter {currentChapter.number} of {READING_CHAPTERS.length} ·{' '}
                  {currentChapter.pageRef}
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-white mt-0.5">
                  {currentChapter.title}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">{currentChapter.subtitle}</p>
              </div>
            </div>

            <a
              href={currentChapter.audioUrl}
              download={`GSC2027-Integrity-Ch${currentChapter.number}.m4a`}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-gold-300" />
              Download Ch. {currentChapter.number} Audio
            </a>
          </div>

          {/* Scrubber Timeline */}
          <div className="space-y-1.5">
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.5}
              value={Math.min(currentTime, duration || 1)}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (audioRef.current) audioRef.current.currentTime = v;
                setCurrentTime(v);
              }}
              className="w-full accent-gold-400 cursor-pointer h-2 rounded-lg"
            />
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-300">
              <span>{formatTime(currentTime)}</span>
              <span className="text-gold-300 font-sans font-semibold">
                At {playbackRate}x: ~{formatTime(Math.max(0, (duration - currentTime) / playbackRate))}{' '}
                remaining in chapter
              </span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Transport Controls + Speed Selector (0.75x – 2.0x) */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={chapterIdx === 0}
                onClick={() => selectChapter(chapterIdx - 1, isPlaying)}
                title="Previous Chapter"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 transition-colors"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => skipSeconds(-15)}
                title="Back 15 seconds"
                className="px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                15s
              </button>
              <button
                type="button"
                onClick={togglePlay}
                className="px-6 py-2.5 rounded-2xl bg-gold-500 hover:bg-gold-400 text-navy-950 font-extrabold text-sm inline-flex items-center gap-2 shadow-lg transition-all"
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                {isPlaying ? 'Pause' : 'Listen'}
              </button>
              <button
                type="button"
                onClick={() => skipSeconds(30)}
                title="Forward 30 seconds"
                className="px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1 transition-colors"
              >
                30s
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={chapterIdx === READING_CHAPTERS.length - 1}
                onClick={() => selectChapter(chapterIdx + 1, isPlaying)}
                title="Next Chapter"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 transition-colors"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            {/* Playback Speed Picker (Up to 2x) */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-300 inline-flex items-center gap-1 mr-1">
                <Volume2 className="w-3.5 h-3.5 text-gold-400" />
                Speed:
              </span>
              {SPEED_OPTIONS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setPlaybackRate(spd)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all ${
                    playbackRate === spd
                      ? 'bg-gold-500 text-navy-950 shadow-sm'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          {/* Chapter Playlist Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-3 border-t border-white/10">
            {READING_CHAPTERS.map((ch, idx) => {
              const active = idx === chapterIdx;
              const done = listenedSet.has(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => selectChapter(idx, true)}
                  className={`text-left px-3 py-2 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-gold-500/20 border-gold-400 text-white'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-gold-300 flex items-center gap-1">
                      Ch. {ch.number} · {formatTime(ch.durationSec)}
                      {done && <Check className="w-3 h-3 text-emerald-400" />}
                    </div>
                    <div className="text-xs font-semibold truncate">{ch.title}</div>
                  </div>
                  {active && isPlaying && (
                    <span className="w-2 h-2 rounded-full bg-gold-400 animate-pulse shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* FULL ARTICLE READER + WHAT I DISCOVERED & SIGN-OFF (2-COLUMN)     */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT (7 cols): Full Readable Article */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/80 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-gold-600" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-navy-900">
                {showAllChapters
                  ? 'Full Article (All 7 Chapters)'
                  : `Reading Chapter ${currentChapter.number}: ${currentChapter.pageRef}`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowAllChapters((v) => !v)}
              className="px-3 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-navy-800"
            >
              {showAllChapters ? 'Show Active Chapter Only' : 'Read Full Article (All Pages)'}
            </button>
          </div>

          <div className="p-6 space-y-6 max-h-[820px] overflow-y-auto">
            {(showAllChapters ? READING_CHAPTERS : [currentChapter]).map((ch) => (
              <article key={ch.id} className="space-y-4">
                <div className="border-b border-slate-100 pb-2">
                  <div className="text-[10.5px] font-extrabold uppercase tracking-widest text-gold-600">
                    Chapter {ch.number} · {ch.pageRef}
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-navy-950 mt-0.5">
                    {ch.title}
                  </h3>
                </div>

                {ch.blocks.map((blk, bIdx) => {
                  if (blk.kind === 'question') {
                    return (
                      <h4
                        key={bIdx}
                        className="text-sm sm:text-[15px] font-extrabold text-rose-700 leading-snug pt-2"
                      >
                        {blk.text}
                      </h4>
                    );
                  }
                  if (blk.kind === 'paragraph') {
                    return (
                      <p key={bIdx} className="text-sm text-slate-700 leading-relaxed">
                        {blk.text}
                      </p>
                    );
                  }
                  if (blk.kind === 'callout') {
                    return (
                      <div
                        key={bIdx}
                        className="rounded-2xl bg-slate-50 border border-slate-200/90 border-t-4 border-t-navy-900 p-4 space-y-3"
                      >
                        {blk.heading && (
                          <h4 className="text-sm font-extrabold text-rose-700">{blk.heading}</h4>
                        )}
                        <div className="space-y-2.5">
                          {(blk.items || []).map((item, iIdx) => (
                            <div key={iIdx} className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                              {item.title && (
                                <strong className="text-navy-950 block mb-0.5">{item.title}</strong>
                              )}
                              <span>{item.body}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }
                  return null;
                })}
              </article>
            ))}

            <div className="pt-4 border-t border-slate-200 text-[11px] text-slate-500 leading-relaxed">
              {READING_ASSIGNMENT_META.authorBio}
            </div>
          </div>
        </div>

        {/* RIGHT (5 cols): What You Discovered & Sign-Off (Dec 2026 & Jan 15, 2027) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <div className="text-[10.5px] font-extrabold uppercase tracking-widest text-gold-600 flex items-center gap-1">
                  <PenTool className="w-3.5 h-3.5" />
                  Doctor Discovery &amp; Sign-Off
                </div>
                <h2 className="font-display text-2xl font-semibold text-navy-950 mt-0.5">
                  Your Insights &amp; Completion
                </h2>
              </div>
              {toast && (
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  Saved
                </span>
              )}
            </div>

            {toast && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-900">
                {toast}
              </div>
            )}

            {/* Doctor Selector (hidden when embedded on an individual doctor's page) */}
            {!singleDoctorId && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-navy-900">Select Your Name</label>
                <select
                  value={selectedDoctor?.id || ''}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold text-navy-950 focus:outline-none focus:ring-2 focus:ring-gold-400"
                >
                  {readingDoctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {formatMemberName(d)} — {d.isInstructor ? d.credential : d.candidacyLevel}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* SIGN-OFF 1: DECEMBER 2026 */}
            <div
              className={`rounded-2xl border-2 p-4 space-y-3 ${
                decEntry.completed
                  ? 'border-emerald-300 bg-emerald-50/40'
                  : 'border-amber-200 bg-amber-50/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-navy-950">
                    1. December 2026 Reading
                  </span>
                  <p className="text-[11px] text-slate-600">Must be completed in December 2026</p>
                </div>
                {decEntry.completed ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Signed Off
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold">
                    Pending
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-navy-900">
                  What have you discovered from this assignment? (Dec 2026)
                </label>
                <textarea
                  rows={4}
                  value={decEntry.discovered}
                  onChange={(e) => setDecEntry({ ...decEntry, discovered: e.target.value })}
                  placeholder="Share your biggest discovery about integrity, honouring your word, workability, or the Veil of Invisibility..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Sign-Off Name</label>
                  <input
                    type="text"
                    value={decEntry.signedName}
                    onChange={(e) => setDecEntry({ ...decEntry, signedName: e.target.value })}
                    className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-navy-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Sign-Off Date</label>
                  <input
                    type="date"
                    value={decEntry.signedDate}
                    onChange={(e) => setDecEntry({ ...decEntry, signedDate: e.target.value })}
                    className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-navy-900"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={savingPeriod === 'dec'}
                onClick={() => handleSaveSignOff('dec', true)}
                className="w-full py-2.5 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors"
              >
                {savingPeriod === 'dec' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-gold-300" />
                )}
                {decEntry.completed ? 'Update December Sign-Off' : 'Sign Off December 2026 ✓'}
              </button>
            </div>

            {/* SIGN-OFF 2: JANUARY 15, 2027 */}
            <div
              className={`rounded-2xl border-2 p-4 space-y-3 ${
                janEntry.completed
                  ? 'border-emerald-300 bg-emerald-50/40'
                  : 'border-rose-200 bg-rose-50/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-navy-950">
                    2. January 15, 2027 Reading
                  </span>
                  <p className="text-[11px] text-slate-600">
                    Must be completed by January 15, 2027
                  </p>
                </div>
                {janEntry.completed ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Signed Off
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-extrabold">
                    Due 1/15/2027
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-navy-900">
                  What have you discovered / put into action? (Jan 15, 2027)
                </label>
                <textarea
                  rows={4}
                  value={janEntry.discovered}
                  onChange={(e) => setJanEntry({ ...janEntry, discovered: e.target.value })}
                  placeholder="Share what shifted after re-reading/listening and how you are honouring your word heading into GSC 2027..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Sign-Off Name</label>
                  <input
                    type="text"
                    value={janEntry.signedName}
                    onChange={(e) => setJanEntry({ ...janEntry, signedName: e.target.value })}
                    className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-navy-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Sign-Off Date</label>
                  <input
                    type="date"
                    value={janEntry.signedDate}
                    onChange={(e) => setJanEntry({ ...janEntry, signedDate: e.target.value })}
                    className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-navy-900"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={savingPeriod === 'jan'}
                onClick={() => handleSaveSignOff('jan', true)}
                className="w-full py-2.5 px-4 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors"
              >
                {savingPeriod === 'jan' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {janEntry.completed ? 'Update January Sign-Off' : 'Sign Off January 15, 2027 ✓'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* COHORT SIGN-OFF & DISCOVERIES TRACKER TABLE                       */}
      {/* ================================================================= */}
      {!singleDoctorId && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-navy-950 flex items-center gap-2">
              <Users className="w-5 h-5 text-gold-600" />
              GSC 2027 Reading Sign-Off &amp; Discoveries Tracker
            </h2>
            <p className="text-xs text-slate-500">
              Live sign-off records for December 2026 &amp; January 15, 2027 across all{' '}
              {readingDoctors.length} doctors.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${readingDoctors.length})` },
                {
                  id: 'completed',
                  label: `Signed (${readingDoctors.filter((d) => d.readingAssignment?.december2026?.completed || d.readingAssignment?.january2027?.completed).length})`,
                },
                {
                  id: 'pending',
                  label: `Pending (${readingDoctors.filter((d) => !d.readingAssignment?.december2026?.completed && !d.readingAssignment?.january2027?.completed).length})`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTrackerFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  trackerFilter === f.id
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-navy-950 text-white text-[10.5px] font-extrabold uppercase tracking-wider">
                <th className="px-4 py-2.5 min-w-[190px]">Doctor</th>
                <th className="px-3 py-2.5 text-center min-w-[130px]">Dec 2026 Sign-Off</th>
                <th className="px-3 py-2.5 text-center min-w-[135px]">Jan 15, 2027 Sign-Off</th>
                <th className="px-4 py-2.5">What Was Discovered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredTrackerDoctors.map((doc) => {
                const dec = doc.readingAssignment?.december2026;
                const jan = doc.readingAssignment?.january2027;
                return (
                  <tr
                    key={doc.id}
                    onClick={() => setSelectedDoctorId(doc.id)}
                    className={`cursor-pointer transition-colors ${
                      doc.id === selectedDoctor?.id
                        ? 'bg-gold-50/50'
                        : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="px-4 py-2.5 font-bold text-navy-950">
                      <div>{formatMemberName(doc)}</div>
                      <div className="text-[10px] font-medium text-slate-500">
                        {doc.isInstructor ? doc.credential : doc.candidacyLevel}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {dec?.completed ? (
                        <span className="inline-flex flex-col items-center">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-extrabold text-[10px]">
                            Signed ✓
                          </span>
                          <span className="text-[10px] text-slate-500 mt-0.5">
                            {dec.signedDate}
                          </span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-400 font-semibold text-[10px]">
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {jan?.completed ? (
                        <span className="inline-flex flex-col items-center">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-extrabold text-[10px]">
                            Signed ✓
                          </span>
                          <span className="text-[10px] text-slate-500 mt-0.5">
                            {jan.signedDate}
                          </span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-400 font-semibold text-[10px]">
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700 max-w-md">
                      {dec?.discovered || jan?.discovered ? (
                        <div className="space-y-1">
                          {dec?.discovered && (
                            <p className="line-clamp-2">
                              <strong className="text-amber-800">Dec:</strong> {dec.discovered}
                            </p>
                          )}
                          {jan?.discovered && (
                            <p className="line-clamp-2">
                              <strong className="text-emerald-800">Jan:</strong> {jan.discovered}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">No discovery entered yet</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </div>
  );
};
